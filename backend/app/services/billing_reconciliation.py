"""Refund notification handling without inventing a refund/access policy.

Signed events are reconciled with current Stripe charge state. A refund is an
operator review item, not permission to silently change subscription policy.
Existing entitlement and transaction writers remain authoritative and unchanged.
"""
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from app.models.billing_review_model import BillingReviewEvent
from app.models.billing_transaction_model import BillingTransaction
from app.models.user_models import User
from app.core.access_control import has_active_paid_access


def record_financial_review(db, event, *, retrieve_charge, retrieve_refund=None, retrieve_dispute=None):
    """Current financial state only. An audit event is never an access decision."""
    data = event["data"]["object"]
    event_id, kind = event.get("id"), event.get("type")
    from app.services.pro_billing_contract import WEBHOOK_EVENTS, reference
    if (not isinstance(event_id, str) or not event_id.startswith("evt_") or len(event_id) > 255
            or kind not in WEBHOOK_EVENTS):
        raise HTTPException(400, "Invalid financial event identity")
    current = data
    dispute = kind.startswith("charge.dispute.")
    if dispute or kind.startswith("refund."):
        getter = retrieve_dispute if dispute else retrieve_refund
        identifier = data.get("id")
        if not isinstance(identifier, str) or getter is None:
            raise HTTPException(400, "Invalid financial object identity")
        current = getter(identifier)
        if current.get("id") != identifier or current.get("charge") != data.get("charge"):
            raise HTTPException(400, "Financial object identity mismatch")
    charge_id = current.get("charge") if dispute or kind.startswith("refund.") else current.get("id")
    if not isinstance(charge_id, str):
        raise HTTPException(400, "Invalid charge identity")
    charge = retrieve_charge(charge_id)
    amount, currency = charge.get("amount_refunded"), charge.get("currency")
    if charge.get("id") != charge_id or type(amount) is not int or amount < 0 or currency != "cad":
        raise HTTPException(400, "Unverified financial state")
    state = current.get("status")
    if dispute:
        if state not in {"warning_needs_response", "warning_under_review", "warning_closed", "needs_response", "under_review", "won", "lost", "prevented"}:
            raise HTTPException(400, "Unknown dispute state")
        status = "dispute_" + state + ":" + reference(current["id"])
    elif kind.startswith("refund."):
        if state not in {"pending", "requires_action", "succeeded", "failed", "canceled"}:
            raise HTTPException(400, "Unknown refund state")
        status = "refund_" + state + ":" + reference(current["id"])
    else:
        if amount == 0:
            return
        status = "pending_human_review"
    existing = db.query(BillingReviewEvent).filter_by(provider_event_id=event_id).first()
    if existing:
        if existing.event_type != kind or (":" in existing.status and existing.status.rsplit(":",1)[-1] != reference(current["id"])):
            raise HTTPException(400, "Conflicting provider event identity")
        return
    payment = charge.get("payment_intent")
    rows = db.query(BillingTransaction).filter_by(stripe_payment_intent_id=payment).all() if isinstance(payment, str) else []
    owners = db.query(User).filter_by(stripe_customer_id=charge.get("customer")).all() if charge.get("customer") else []
    matched = [r for r in rows if len(owners) == 1 and r.user_id == owners[0].id
               and r.stripe_customer_id == charge.get("customer") and str(r.currency or "").lower() == currency]
    transaction = matched[0] if len(matched) == 1 else None
    if not transaction:
        status = "unmatched_human_review"
    db.add(BillingReviewEvent(provider_event_id=event_id, event_type=kind,
        transaction_id=transaction.id if transaction else None, refunded_amount=0 if dispute else amount,
        currency=currency, status=status))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if not db.query(BillingReviewEvent).filter_by(provider_event_id=event_id, event_type=kind).first():
            raise


def record_refund_review(db, event, *, retrieve_charge):
    return record_financial_review(db, event, retrieve_charge=retrieve_charge)


def reconciliation_summary(db):
    reviews = db.query(BillingReviewEvent).order_by(BillingReviewEvent.id).all()
    users = db.query(User).filter(User.stripe_subscription_id.is_not(None)).all()
    return {"writes": False, "provider_reconciliation_performed": False,
            "refund_policy": "human_review_required_no_automatic_entitlement_change",
            "refund_reviews": [{"id": r.id, "transaction_id": r.transaction_id, "status": r.status,
                                "refunded_amount": r.refunded_amount, "currency": r.currency} for r in reviews if not r.event_type.startswith("charge.dispute.")],
            "financial_reviews": [{"id": r.id, "kind": r.event_type, "status": r.status} for r in reviews],
            "local_subscription_state": [{"user_id": u.id, "status": u.subscription_status,
                "active_access": has_active_paid_access(u), "period_end": u.subscription_current_period_end} for u in users]}



def provider_comparison(db, user, provider):
    """GET-only boundary; never flush/repair a local row. Bounded, fail closed."""
    from datetime import datetime, timezone
    from app.services.pro_billing_contract import reference, WEBHOOK_EVENTS, API_VERSION
    if db.new or db.dirty or db.deleted:
        raise ValueError("Reconciliation requires a clean read-only session")
    errors = []
    def issue(code, identity=""):
        errors.append({"code": code, "reference": reference(identity)})
    def pages(path, **params):
        rows = []; cursor = None
        for _ in range(10):
            query = dict(params, limit=100)
            if cursor: query["starting_after"] = cursor
            result = provider.get(path, query)
            values = result.get("data")
            if not isinstance(values, list): raise ValueError("Invalid provider list")
            rows.extend(values)
            if not result.get("has_more"): return rows
            following = values[-1].get("id") if values else None
            if not following or following == cursor: raise ValueError("Invalid pagination cursor")
            cursor = following
        raise ValueError("Reconciliation page budget exhausted")
    customer_id = user.stripe_customer_id
    if not customer_id:
        issue("missing_customer", user.id)
        return {"writes": False, "provider_reconciliation_performed": True, "pass": False, "mismatches": errors}
    if db.query(User).filter_by(stripe_customer_id=customer_id).count() != 1:
        issue("duplicate_customer_binding", customer_id)
    customer = provider.get("/customers/" + customer_id)
    if (customer.get("id") != customer_id or customer.get("deleted")
            or str((customer.get("metadata") or {}).get("user_id")) != str(user.id)):
        issue("customer_ownership", customer_id)
        return {"writes": False, "provider_reconciliation_performed": True, "pass": False, "mismatches": errors}
    invoices = pages("/invoices", customer=customer_id)
    local = db.query(BillingTransaction).filter_by(user_id=user.id).all()
    if any(v.get("customer") != customer_id for v in invoices):
        raise ValueError("Foreign customer in provider invoices")
    paid = [v for v in invoices if v.get("status") == "paid"]
    for invoice in paid:
        matches = [r for r in local if r.stripe_invoice_id == invoice.get("id")]
        if len(matches) != 1:
            issue("invoice_record_count", invoice.get("id")); continue
        record = matches[0]
        subscription_details = (invoice.get("parent") or {}).get("subscription_details") or {}
        invoice_subscription = invoice.get("subscription") or subscription_details.get("subscription")
        if (record.stripe_customer_id != customer_id or record.stripe_subscription_id != invoice_subscription
                or record.amount != invoice.get("amount_paid")
                or str(record.currency).lower() != invoice.get("currency")
                or record.status not in {"paid", "succeeded"}):
            issue("invoice_ledger_mismatch", invoice.get("id"))
    for record in local:
        if record.stripe_invoice_id and not any(v.get("id") == record.stripe_invoice_id for v in paid):
            issue("local_paid_invoice_unverified", record.id)
    subscriptions = pages("/subscriptions", customer=customer_id, status="all")
    if any(v.get("customer") != customer_id for v in subscriptions):
        raise ValueError("Foreign customer in provider subscriptions")
    current = next((v for v in subscriptions if v.get("id") == user.stripe_subscription_id), None)
    active = [v for v in subscriptions if v.get("status") not in {"canceled", "incomplete_expired"}]
    if len(active) > 1: issue("duplicate_nonterminal_subscription", customer_id)
    if current:
        metadata = current.get("metadata") or {}; items = (current.get("items") or {}).get("data") or []
        price = items[0].get("price", {}) if len(items) == 1 else {}
        from app.services.pro_billing_contract import validate_price
        import os
        try:
            validate_price(price, os.getenv("STRIPE_PRICE_INDIVIDUAL_PRO"), os.getenv("STRIPE_PRODUCT_INDIVIDUAL_PRO"), live=provider.live)
        except HTTPException: issue("subscription_price", current.get("id"))
        end = items[0].get("current_period_end") if len(items) == 1 else None
        end = end or current.get("current_period_end")
        local_end = user.subscription_current_period_end
        if local_end and local_end.tzinfo is None: local_end = local_end.replace(tzinfo=timezone.utc)
        expected_active = (current.get("status") == "active" and type(end) is int and end > datetime.now(timezone.utc).timestamp()
                           and not current.get("pause_collection"))
        expected_status = ("canceling" if current.get("cancel_at_period_end") else "active") if expected_active else (
            current.get("status") if current.get("status") in {"incomplete", "incomplete_expired", "past_due", "unpaid", "canceled", "paused"} else "unverified")
        correct_plan = user.plan in {"pro", "individual_pro"} if expected_active else user.plan == "free"
        if (str(metadata.get("user_id")) != str(user.id) or metadata.get("plan") != "individual_pro"
                or current.get("customer") != customer_id or has_active_paid_access(user) != expected_active
                or not correct_plan or user.subscription_status != expected_status
                or (expected_active and (not local_end or int(local_end.timestamp()) != end))
                or (not expected_active and local_end is not None)
                or bool(user.subscription_cancel_at_period_end) != (expected_active and bool(current.get("cancel_at_period_end")))):
            issue("subscription_entitlement", current.get("id"))

    elif user.stripe_subscription_id or has_active_paid_access(user) or active:
        issue("subscription_binding", customer_id)
    charges = pages("/charges", customer=customer_id)
    refund_count = dispute_count = 0
    for charge in charges:
        if charge.get("customer") != customer_id: raise ValueError("Foreign customer in provider list")
        refunds = pages("/refunds", charge=charge["id"])
        disputes = pages("/disputes", charge=charge["id"])
        refund_count += len(refunds); dispute_count += len(disputes)
        matches = [r for r in local if r.stripe_payment_intent_id == charge.get("payment_intent")]
        reviews = db.query(BillingReviewEvent).filter(BillingReviewEvent.transaction_id.in_([r.id for r in matches])).all() if matches else []
        amount = charge.get("amount_refunded", 0)
        if amount and not any(r.refunded_amount == amount and not r.event_type.startswith("charge.dispute.") for r in reviews):
            issue("refund_audit_missing", charge["id"])
        for refund in refunds:
            expected = "refund_" + str(refund.get("status")) + ":" + reference(refund.get("id"))
            if not any(r.status == expected for r in reviews):
                issue("refund_object_audit_missing", refund.get("id"))
        for dispute in disputes:
            if not any(r.status == "dispute_" + str(dispute.get("status")) + ":" + reference(dispute.get("id")) for r in reviews):
                issue("dispute_audit_missing", dispute.get("id"))
    events = pages("/events", delivery_success="false", **{"created[gte]": int(datetime.now(timezone.utc).timestamp()) - 86400})
    for event in events:
        obj = (event.get("data") or {}).get("object") or {}
        if event.get("type") in WEBHOOK_EVENTS and (obj.get("customer") == customer_id or obj.get("charge") in {c["id"] for c in charges}):
            issue("webhook_delivery_pending_or_failed", event.get("id"))
    endpoints = pages("/webhook_endpoints")
    if not any(v.get("status") == "enabled" and v.get("url") == "https://northbridge-ai-2.onrender.com/billing/webhook"
               and v.get("api_version") == API_VERSION and WEBHOOK_EVENTS.issubset(set(v.get("enabled_events") or [])) for v in endpoints):
        issue("webhook_destination_unverified")
    return {"writes": False, "provider_reconciliation_performed": True, "pass": not errors,
            "paid_invoice_count": len(paid), "local_record_count": len(local), "refund_count": refund_count,
            "dispute_count": dispute_count, "mismatches": errors}
