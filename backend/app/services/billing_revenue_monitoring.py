"""Read-only operational receipts, not the owner's statutory tax calculation."""
import os
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from zoneinfo import ZoneInfo

from app.models.billing_review_model import BillingReviewEvent
from app.models.billing_transaction_model import BillingTransaction
from app.models.user_models import User


def warning_thresholds(raw=None):
    raw = os.getenv("PRO_REVENUE_WARNING_CAD", "20000,25000,28000") if raw is None else raw
    try:
        amounts = [Decimal(v.strip()) for v in raw.split(",")]
        if not amounts or any(not v.is_finite() or v <= 0 or v != v.quantize(Decimal("0.01")) for v in amounts):
            raise ValueError
        return sorted({int(v * 100) for v in amounts})
    except (InvalidOperation, ValueError):
        raise ValueError("Invalid revenue warning thresholds") from None


def quarter_index(value):
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    local = value.astimezone(ZoneInfo("America/Toronto"))
    return local.year * 4 + (local.month - 1) // 3


def revenue_summary(db, *, now=None, thresholds=None):
    """Never net refunds against gross warnings or infer registration eligibility.

    Ledger amounts are cash collected, potentially including tax. They cannot
    replace consideration-due, worldwide supplies/associates, timing and exclusions
    in the legal small-supplier calculation. No network calls or writes occur.
    """
    if db.new or db.dirty or db.deleted:
        raise ValueError("Revenue monitoring requires a clean read-only session")
    now = now or datetime.now(timezone.utc)
    limits = warning_thresholds() if thresholds is None else warning_thresholds(thresholds)
    current = quarter_index(now)
    rows = db.query(BillingTransaction).order_by(BillingTransaction.id).all()
    seen = set()
    paid = []
    duplicates = invalid = unsupported = undated = 0
    for row in rows:
        if row.status not in {"paid", "succeeded"}:
            continue
        if str(row.currency).lower() != "cad":
            unsupported += 1
            continue
        if type(row.amount) is not int or row.amount < 0:
            invalid += 1
            continue
        keys = {(kind, value) for kind, value in (
            ("invoice", row.stripe_invoice_id), ("payment", row.stripe_payment_intent_id),
            ("session", row.stripe_session_id)) if value}
        if keys & seen:
            duplicates += 1
            seen.update(keys)
            continue
        seen.update(keys)
        if not row.paid_at:
            undated += 1
            continue
        paid_at = row.paid_at.replace(tzinfo=timezone.utc) if row.paid_at.tzinfo is None else row.paid_at
        if paid_at > now:
            invalid += 1
            continue
        paid.append(row)
    quarterly = {}
    for row in paid:
        index = quarter_index(row.paid_at)
        quarterly[index] = quarterly.get(index, 0) + row.amount
    gross = sum(r.amount for r in paid)
    this_quarter = quarterly.get(current, 0)
    rolling = sum(quarterly.get(i, 0) for i in range(current - 3, current + 1))
    preceding = sum(quarterly.get(i, 0) for i in range(current - 4, current))
    reviews = db.query(BillingReviewEvent).all()
    cumulative_refunds = {}
    for review in reviews:
        if (review.transaction_id is not None and review.currency == "cad"
                and not review.event_type.startswith("charge.dispute.")
                and review.status != "unmatched_human_review"):
            # Multiple refund and charge events carry a cumulative charge total.
            cumulative_refunds[review.transaction_id] = max(
                cumulative_refunds.get(review.transaction_id, 0), review.refunded_amount)
    users = db.query(User).all()
    metrics = {"current_quarter": this_quarter, "rolling_four_quarters_including_current": rolling,
               "four_completed_quarters": preceding}
    return {
        "writes": False, "currency": "cad", "timezone": "America/Toronto",
        "as_of": now.isoformat(), "gross_collected_cents": gross,
        "gross_definition": "Recorded paid cash receipts, before Stripe fees and refunds; may include collected tax.",
        "quarterly_gross_collected_cents": {f"{i // 4}-Q{i % 4 + 1}": v for i, v in sorted(quarterly.items())},
        "window_gross_collected_cents": metrics,
        "warning_thresholds_cents": limits,
        "warnings": [{"window": name, "threshold_cents": limit} for name, value in metrics.items()
                     for limit in limits if value >= limit],
        "refunds_cumulative_observed_cents": sum(cumulative_refunds.values()),
        "refund_coverage": "Matched charge cumulative totals, deduplicated per transaction; not a period refund ledger or guaranteed complete provider balance.",
        "unmatched_financial_review_count": sum(r.status == "unmatched_human_review" for r in reviews),
        "current_payment_failure_account_count": sum(u.subscription_status in {"past_due", "unpaid", "incomplete"} for u in users),
        "failed_ledger_row_count": sum(r.status in {"failed", "payment_failed"} for r in rows),
        "paid_agreement_email_not_confirmed_count": sum(r.status in {"paid", "succeeded"}
            and not r.confirmation_email_sent_at for r in rows),
        "failure_coverage": "Current subscription state and available ledger rows only; historical failed attempts require read-only provider reconciliation.",
        "data_quality": {"duplicate_payment_rows_excluded": duplicates, "invalid_rows": invalid,
                         "unsupported_currency_rows": unsupported, "undated_paid_rows": undated},
        "statutory_small_supplier_calculation": False,
        "notice": "NorthBridgeAI records only. Owner must separately include all relevant worldwide taxable supplies, associates, consideration due, timing and exclusions. No automatic registration, tax collection or entitlement changes.",
    }
