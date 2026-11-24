from app.services.product_analytics import emit as emit_product_event
import os
import logging
import time
import json
from app.services import pro_billing_contract as pro_contract
from datetime import datetime, timezone
from typing import Any

import stripe
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, field_validator
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.access_control import (
    FREE_PLAN,
    PREMIUM_PLAN,
    PRO_PLAN,
    build_access_response,
    ensure_confirmed_email,
    get_raw_user_plan,
    get_user_plan,
)
from app.data.db import get_db
from app.models.billing_transaction_model import BillingTransaction
from app.models.promo_code_model import PromoCode
from app.models.user_models import User
from app.routes.auth_routes import get_current_user, require_admin
from app.routes.disclosure_routes import require_global_disclosures_accepted
from app.schemas.billing_schema import BillingTransactionResponse
from app.services.email_service import (
    build_billing_issue_email,
    build_payment_confirmation_email,
    build_subscription_cancellation_email,
    send_email,
)
from app.services.promo_code_service import normalize_promo_code, redeem_promo_code

stripe.api_key = os.getenv("STRIPE_SECRET_KEY")
stripe.api_version = pro_contract.API_VERSION

logger = logging.getLogger(__name__)

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")
STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET")

STRIPE_PRICE_INDIVIDUAL_PRO = os.getenv("STRIPE_PRICE_INDIVIDUAL_PRO")
STRIPE_PRICE_INDIVIDUAL_PREMIUM = os.getenv("STRIPE_PRICE_INDIVIDUAL_PREMIUM")
STRIPE_PRODUCT_INDIVIDUAL_PRO = os.getenv(
    "STRIPE_PRODUCT_INDIVIDUAL_PRO",
    "prod_UTyGsfJo7qcmbi",
)
STRIPE_PRODUCT_INDIVIDUAL_PREMIUM = os.getenv(
    "STRIPE_PRODUCT_INDIVIDUAL_PREMIUM",
    "prod_UTyIWa3nkPA4PR",
)

STRIPE_PLAN_CONFIG = {
    "individual_pro": {
        "price_id": STRIPE_PRICE_INDIVIDUAL_PRO,
        "product_id": STRIPE_PRODUCT_INDIVIDUAL_PRO,
        "unit_amount": 3900,
        "currency": "cad",
        "interval": "day",
        "interval_count": 30,
        "name": "NorthBridgeAI Pro",
    },
    "individual_premium": {
        "price_id": STRIPE_PRICE_INDIVIDUAL_PREMIUM,
        "product_id": STRIPE_PRODUCT_INDIVIDUAL_PREMIUM,
        "unit_amount": 9900,
        "currency": "cad",
        "interval": "day",
        "interval_count": 90,
        "name": "NorthBridgeAI Premium",
    },
    "agent_pro": {
        "price_id": os.getenv("STRIPE_PRICE_AGENT_PRO"),
        "name": "NorthBridgeAI Agent Pro",
    },
}

APP_ENV = os.getenv("APP_ENV", os.getenv("ENVIRONMENT", "")).strip().lower()
DEV_ENVS = {"development", "dev", "local", "test"}

router = APIRouter(prefix="/billing", tags=["Billing"])


class RedeemPromoCodeRequest(BaseModel):
    code: str


class PromoCodeCreateRequest(BaseModel):
    code: str
    access_type: str = "individual_premium"
    duration_days: int = 30
    expires_at: datetime | None = None
    max_uses: int | None = None
    active: bool = True
    description: str | None = None

    @field_validator("code")
    @classmethod
    def validate_code(cls, value: str) -> str:
        normalized = normalize_promo_code(value)
        if not normalized:
            raise ValueError("Code is required")
        return normalized

    @field_validator("access_type")
    @classmethod
    def validate_access_type(cls, value: str) -> str:
        normalized = str(value or "").strip().lower()
        allowed = {"individual_pro", "individual_premium"}
        if normalized not in allowed:
            raise ValueError("Access type must be individual_pro or individual_premium")
        return normalized

    @field_validator("duration_days")
    @classmethod
    def validate_duration_days(cls, value: int) -> int:
        if value <= 0:
            raise ValueError("Duration must be at least 1 day")
        return value

    @field_validator("max_uses")
    @classmethod
    def validate_max_uses(cls, value: int | None) -> int | None:
        if value is not None and value <= 0:
            raise ValueError("Max uses must be at least 1")
        return value


class PromoCodeUpdateRequest(BaseModel):
    access_type: str | None = None
    duration_days: int | None = None
    expires_at: datetime | None = None
    max_uses: int | None = None
    active: bool | None = None
    description: str | None = None

    @field_validator("access_type")
    @classmethod
    def validate_access_type(cls, value: str | None) -> str | None:
        if value is None:
            return value
        normalized = str(value or "").strip().lower()
        allowed = {"individual_pro", "individual_premium"}
        if normalized not in allowed:
            raise ValueError("Access type must be individual_pro or individual_premium")
        return normalized

    @field_validator("duration_days")
    @classmethod
    def validate_duration_days(cls, value: int | None) -> int | None:
        if value is not None and value <= 0:
            raise ValueError("Duration must be at least 1 day")
        return value

    @field_validator("max_uses")
    @classmethod
    def validate_max_uses(cls, value: int | None) -> int | None:
        if value is not None and value <= 0:
            raise ValueError("Max uses must be at least 1")
        return value


def _promo_code_payload(promo_code: PromoCode) -> dict:
    return {
        "id": promo_code.id,
        "code": promo_code.code,
        "access_type": promo_code.access_type,
        "duration_days": promo_code.duration_days,
        "expires_at": promo_code.expires_at,
        "max_uses": promo_code.max_uses,
        "current_uses": promo_code.current_uses,
        "active": promo_code.active,
        "description": promo_code.description,
        "created_at": promo_code.created_at,
        "updated_at": promo_code.updated_at,
    }


def _stripe_ready() -> bool:
    return bool(stripe.api_key)


def ensure_stripe_configured() -> None:
    if os.getenv("TEST_CHECKOUT_ENABLED") == "true" and not test_checkout_enabled():
        raise HTTPException(403, "Isolated test payment configuration required")
    if not _stripe_ready():
        raise HTTPException(status_code=500, detail="Stripe secret key is not configured.")


def ensure_webhook_configured() -> None:
    if not STRIPE_WEBHOOK_SECRET:
        raise HTTPException(status_code=500, detail="Stripe webhook secret is not configured.")


def ensure_dev_mode() -> None:
    # Development-only mutation endpoints must be explicitly enabled. An
    # omitted environment value is never treated as development.
    if APP_ENV not in DEV_ENVS:
        raise HTTPException(status_code=404, detail="Not found")


def _stripe_get(value: Any, key: str, default: Any = None) -> Any:
    if value is None:
        return default
    if isinstance(value, dict):
        return value.get(key, default)
    return getattr(value, key, default)


def _stripe_datetime(value: Any) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromtimestamp(int(value), tz=timezone.utc)
    except (TypeError, ValueError, OSError, OverflowError):
        return None


def _first_present(*values: Any) -> Any:
    for value in values:
        if value is not None and value != "":
            return value
    return None


def _checkout_billing_email(session: Any, user: User) -> str | None:
    customer_details = _stripe_get(session, "customer_details", {}) or {}
    return _first_present(
        _stripe_get(customer_details, "email"),
        _stripe_get(session, "customer_email"),
        user.email,
    )


def _checkout_customer_name(session: Any) -> str | None:
    customer_details = _stripe_get(session, "customer_details", {}) or {}
    return _stripe_get(customer_details, "name")


def _invoice_price(invoice: Any) -> Any | None:
    lines = _stripe_get(_stripe_get(invoice, "lines"), "data", []) or []
    if not lines:
        return None
    return _stripe_get(lines[0], "price", {}) or {}


def _plan_display_name(plan: str | None) -> str:
    normalized = _normalize_plan(plan)
    plan_config = STRIPE_PLAN_CONFIG.get(normalized)
    if plan_config:
        return plan_config["name"]
    return "NorthBridgeAI"


def _format_transaction_amount(amount: int | None, currency: str | None) -> str:
    if amount is None:
        return "Not available"
    normalized_currency = str(currency or "CAD").upper()
    return f"{amount / 100:.2f} {normalized_currency}"


def _customer_display_name(user: User, transaction: BillingTransaction) -> str | None:
    if transaction.customer_name:
        return transaction.customer_name

    return _user_display_name(user)


def _user_display_name(user: User) -> str | None:
    profile = getattr(user, "profile", None)
    first_name = str(getattr(user, "first_name", "") or getattr(profile, "first_name", "") or "").strip()
    last_name = str(getattr(user, "last_name", "") or getattr(profile, "last_name", "") or "").strip()
    full_name = " ".join(part for part in [first_name, last_name] if part).strip()
    return full_name or None


def _latest_billing_email(db: Session, user: User) -> str | None:
    transaction = (
        db.query(BillingTransaction)
        .filter(BillingTransaction.user_id == user.id)
        .filter(BillingTransaction.billing_email.isnot(None))
        .order_by(BillingTransaction.created_at.desc())
        .first()
    )
    return transaction.billing_email if transaction else None


def _format_billing_date(value: datetime | None) -> str | None:
    if not value:
        return None
    return value.strftime("%B %d, %Y")


def _upsert_billing_transaction(
    db: Session,
    *,
    user: User,
    stripe_session_id: str | None = None,
    stripe_invoice_id: str | None = None,
    **values: Any,
) -> BillingTransaction:
    transaction = None

    if stripe_session_id:
        transaction = (
            db.query(BillingTransaction)
            .filter(BillingTransaction.stripe_session_id == stripe_session_id)
            .first()
        )

    if not transaction and stripe_invoice_id:
        transaction = (
            db.query(BillingTransaction)
            .filter(BillingTransaction.stripe_invoice_id == stripe_invoice_id)
            .first()
        )

    if not transaction:
        transaction = BillingTransaction(
            user_id=user.id,
            stripe_session_id=stripe_session_id,
            stripe_invoice_id=stripe_invoice_id,
        )
        db.add(transaction)

    transaction.user_id = user.id

    if stripe_session_id:
        transaction.stripe_session_id = stripe_session_id
    if stripe_invoice_id:
        transaction.stripe_invoice_id = stripe_invoice_id

    for key, value in values.items():
        if value is not None:
            setattr(transaction, key, value)

    db.commit()
    db.refresh(transaction)
    return transaction


def _invoice_payment_intent(invoice: Any) -> str | None:
    """Resolve one paid invoice payment across legacy and current Stripe APIs."""
    legacy = _stripe_id(_stripe_get(invoice, "payment_intent"))
    if legacy:
        return legacy
    invoice_id = _stripe_id(invoice)
    payments = _stripe_get(invoice, "payments")
    if payments is None and invoice_id:
        expanded = stripe.Invoice.retrieve(invoice_id, expand=["payments"])
        if (_stripe_id(expanded) != invoice_id
                or _stripe_id(_stripe_get(expanded, "customer")) != _stripe_id(_stripe_get(invoice, "customer"))):
            return None
        payments = _stripe_get(expanded, "payments")
    rows = _stripe_get(payments, "data", []) or []
    if _stripe_get(payments, "has_more", False) or len(rows) != 1:
        return None  # Multiple/partial payments require human reconciliation.
    row = rows[0]
    payment = _stripe_get(row, "payment", {}) or {}
    if (_stripe_get(row, "status") != "paid"
            or _stripe_id(_stripe_get(row, "invoice")) != invoice_id
            or _stripe_get(row, "amount_paid") != _stripe_get(invoice, "amount_paid")
            or str(_stripe_get(row, "currency") or "").lower() != str(_stripe_get(invoice, "currency") or "").lower()
            or _stripe_get(payment, "type") != "payment_intent"):
        return None
    return _stripe_id(_stripe_get(payment, "payment_intent"))


def _record_checkout_transaction(
    db: Session,
    *,
    user: User,
    session: Any,
    plan: str | None,
) -> BillingTransaction | None:
    stripe_session_id = _stripe_get(session, "id")
    stripe_invoice_id = _stripe_get(session, "invoice")
    invoice = None

    if stripe_invoice_id:
        try:
            invoice = stripe.Invoice.retrieve(stripe_invoice_id)
        except Exception:
            invoice = None

    amount = _first_present(
        _stripe_get(session, "amount_total"),
        _stripe_get(invoice, "amount_paid") if invoice else None,
        _stripe_get(invoice, "amount_due") if invoice else None,
    )
    currency = _first_present(
        _stripe_get(session, "currency"),
        _stripe_get(invoice, "currency") if invoice else None,
    )
    payment_status = _stripe_get(session, "payment_status")
    status = "paid" if payment_status in {"paid", "no_payment_required"} else payment_status

    return _upsert_billing_transaction(
        db,
        user=user,
        stripe_session_id=stripe_session_id,
        stripe_invoice_id=stripe_invoice_id,
        plan=plan,
        amount=amount,
        currency=str(currency).upper() if currency else None,
        status=status,
        billing_email=_checkout_billing_email(session, user),
        customer_name=_first_present(
            _checkout_customer_name(session),
            _stripe_get(invoice, "customer_name") if invoice else None,
        ),
        stripe_customer_id=_stripe_get(session, "customer"),
        stripe_subscription_id=_stripe_get(session, "subscription"),
        stripe_payment_intent_id=_stripe_id(_stripe_get(session, "payment_intent")) or (_invoice_payment_intent(invoice) if invoice else None),
        receipt_url=_stripe_get(invoice, "hosted_invoice_url") if invoice else None,
        invoice_pdf=_stripe_get(invoice, "invoice_pdf") if invoice else None,
        paid_at=_stripe_datetime(
            _first_present(_stripe_get(session, "created"), _stripe_get(invoice, "created") if invoice else None)
        ),
    )


def _safe_record_checkout_transaction(
    db: Session,
    *,
    user: User,
    session: Any,
    plan: str | None,
) -> BillingTransaction | None:
    try:
        return _record_checkout_transaction(db, user=user, session=session, plan=plan)
    except SQLAlchemyError:
        db.rollback()
        logger.warning("Unable to persist Stripe checkout billing transaction.")
    except Exception:
        db.rollback()
        logger.warning("Unexpected checkout billing transaction persistence error.")
    return None


def _record_invoice_transaction(
    db: Session,
    *,
    user: User,
    invoice: Any,
) -> BillingTransaction | None:
    price = _invoice_price(invoice)
    price_id = _stripe_get(price, "id")
    product_id = _stripe_get(price, "product")
    plan = map_price_to_plan(price_id, product_id=product_id, price=price) or get_raw_user_plan(user)
    status = _stripe_get(invoice, "status") or "paid"
    currency = _stripe_get(invoice, "currency")

    return _upsert_billing_transaction(
        db,
        user=user,
        stripe_invoice_id=_stripe_get(invoice, "id"),
        plan=plan,
        amount=_first_present(_stripe_get(invoice, "amount_paid"), _stripe_get(invoice, "amount_due")),
        currency=str(currency).upper() if currency else None,
        status=status,
        billing_email=_first_present(_stripe_get(invoice, "customer_email"), user.email),
        customer_name=_stripe_get(invoice, "customer_name"),
        stripe_customer_id=_stripe_get(invoice, "customer"),
        stripe_subscription_id=_invoice_subscription_id(invoice),
        stripe_payment_intent_id=_invoice_payment_intent(invoice),
        receipt_url=_stripe_get(invoice, "hosted_invoice_url"),
        invoice_pdf=_stripe_get(invoice, "invoice_pdf"),
        paid_at=_stripe_datetime(_stripe_get(invoice, "created")),
    )


def _safe_record_invoice_transaction(db: Session, *, user: User, invoice: Any) -> BillingTransaction | None:
    try:
        return _record_invoice_transaction(db, user=user, invoice=invoice)
    except SQLAlchemyError:
        db.rollback()
        logger.warning("Unable to persist Stripe invoice billing transaction.")
    except Exception:
        db.rollback()
        logger.warning("Unexpected invoice billing transaction persistence error.")
    return None


def _send_payment_confirmation_email(
    db: Session,
    *,
    user: User,
    transaction: BillingTransaction,
) -> None:
    if transaction is None:
        return
    transaction = db.query(BillingTransaction).filter_by(id=transaction.id).populate_existing().with_for_update().one()
    if transaction.confirmation_email_sent_at:
        return

    if str(transaction.status or "").lower() not in {"paid", "succeeded"}:
        return

    to_email = transaction.billing_email or user.email
    if not to_email:
        transaction.confirmation_email_status = "missing_recipient"
        transaction.confirmation_email_error = "No billing email is available."
        db.commit()
        return

    # Bind the retained agreement to this transaction's verified subscription,
    # not a later purchase attempt or the user's currently selected subscription.
    details = {"language": "en"}
    if transaction.stripe_subscription_id:
        subscription = stripe.Subscription.retrieve(transaction.stripe_subscription_id)
        metadata = _stripe_get(subscription, "metadata", {}) or {}
        if (_stripe_id(subscription) != transaction.stripe_subscription_id
                or _stripe_id(_stripe_get(subscription, "customer")) != transaction.stripe_customer_id
                or transaction.stripe_customer_id != user.stripe_customer_id
                or str(_stripe_get(metadata, "user_id")) != str(user.id)
                or _stripe_get(subscription, "livemode") is not provider_livemode()):
            raise ValueError("Agreement subscription ownership mismatch")
        acceptance_id = _stripe_get(metadata, "acceptance_id")
        if acceptance_id:
            details = pro_contract.consent_details(db, user.id, acceptance_id=acceptance_id)
            invoice = stripe.Invoice.retrieve(transaction.stripe_invoice_id) if transaction.stripe_invoice_id else None
            if (not invoice or _stripe_id(invoice) != transaction.stripe_invoice_id
                    or _stripe_id(_stripe_get(invoice, "customer")) != transaction.stripe_customer_id
                    or _invoice_subscription_id(invoice) != transaction.stripe_subscription_id
                    or _stripe_get(invoice, "livemode") is not provider_livemode()):
                raise ValueError("Agreement invoice identity mismatch")
            buyer_address = _stripe_get(invoice, "customer_address", {}) or {}
            address_text = ", ".join(str(_stripe_get(buyer_address, key)) for key in
                ("line1", "line2", "city", "state", "postal_code", "country") if _stripe_get(buyer_address, key))
            buyer_name = _stripe_get(invoice, "customer_name") or transaction.customer_name
            if not address_text or not buyer_name:
                raise ValueError("Retained agreement purchaser details unavailable")
            label = "Acheteur" if details["language"] == "fr" else "Purchaser"
            details["agreement"] += f"\n{label}: {buyer_name}; {address_text}; {to_email}."
            details["agreement"] += f"\n{transaction.paid_at.isoformat() if transaction.paid_at else ''}; {_format_transaction_amount(transaction.amount, transaction.currency)}."
        elif _stripe_get(metadata, "terms_version") == pro_contract.VERSION:
            raise ValueError("Agreement reference unavailable")
    subject, text_body, html_body = build_payment_confirmation_email(
        customer_name=_customer_display_name(user, transaction),
        plan_name=_plan_display_name(transaction.plan),
        amount=_format_transaction_amount(transaction.amount, transaction.currency),
        billing_email=to_email,
        receipt_url=transaction.receipt_url or transaction.invoice_pdf,
        **details,
        renews_at=_format_billing_date(user.subscription_current_period_end),
    )

    result = send_email(
        to_email=to_email,
        subject=subject,
        text_body=text_body,
        html_body=html_body,
    )

    transaction.confirmation_email_status = result.status
    transaction.confirmation_email_error = result.error
    if result.sent:
        transaction.confirmation_email_sent_at = datetime.now(timezone.utc)

    db.commit()


def _safe_send_payment_confirmation_email(
    db: Session,
    *,
    user: User,
    transaction: BillingTransaction | None,
) -> None:
    if not transaction:
        return

    try:
        _send_payment_confirmation_email(db, user=user, transaction=transaction)
    except SQLAlchemyError:
        db.rollback()
        logger.warning("Unable to update billing confirmation email status.")
    except Exception:
        db.rollback()
        try:
            row = db.query(BillingTransaction).filter_by(id=transaction.id, user_id=user.id).with_for_update().one()
            if not row.confirmation_email_sent_at:
                row.confirmation_email_status = "failed"
                row.confirmation_email_error = "Agreement or email delivery unavailable; operator review required."
                db.commit()
        except SQLAlchemyError:
            db.rollback()
        logger.warning("Unable to send billing confirmation email.")


def _send_cancellation_confirmation_email(db: Session, *, user: User) -> str:
    user = db.query(User).filter_by(id=user.id).populate_existing().with_for_update().one()
    if (
        user.subscription_cancel_at_period_end
        and user.cancellation_email_sent_at
        and user.cancellation_email_status == "sent"
    ):
        return "already_sent"

    to_email = _latest_billing_email(db, user) or user.email
    if not to_email:
        user.cancellation_email_status = "missing_recipient"
        user.cancellation_email_error = "No billing email is available."
        db.commit()
        return user.cancellation_email_status

    subject, text_body, html_body = build_subscription_cancellation_email(
        customer_name=_user_display_name(user),
        plan_name=_plan_display_name(user.plan),
        billing_email=to_email,
        access_until=_format_billing_date(user.subscription_current_period_end),
        language=pro_contract.consent_details(db, user.id)["language"],
    )

    result = send_email(
        to_email=to_email,
        subject=subject,
        text_body=text_body,
        html_body=html_body,
    )

    user.cancellation_email_status = result.status
    user.cancellation_email_error = result.error
    if result.sent:
        user.cancellation_email_sent_at = datetime.now(timezone.utc)

    db.commit()
    return result.status


def _safe_send_cancellation_confirmation_email(db: Session, *, user: User) -> str:
    try:
        return _send_cancellation_confirmation_email(db, user=user)
    except SQLAlchemyError:
        db.rollback()
        logger.warning("Unable to update cancellation email status.")
    except Exception:
        db.rollback()
        logger.warning("Unable to send cancellation confirmation email.")
    return "failed"


def _send_billing_issue_email(
    db: Session,
    *,
    user: User,
    invoice: Any,
) -> str:
    user = db.query(User).filter_by(id=user.id).populate_existing().with_for_update().one()
    if user.billing_issue_email_status == "sent" and user.billing_issue_email_sent_at:
        return "already_sent"
    to_email = _first_present(_stripe_get(invoice, "customer_email"), _latest_billing_email(db, user), user.email)
    if not to_email:
        user.billing_issue_email_status = "missing_recipient"
        user.billing_issue_email_error = "No billing email is available."
        db.commit()
        return user.billing_issue_email_status

    price = _invoice_price(invoice)
    plan = map_price_to_plan(
        _stripe_get(price, "id"),
        product_id=_stripe_get(price, "product"),
        price=price,
    ) or get_raw_user_plan(user)

    subject, text_body, html_body = build_billing_issue_email(
        language=pro_contract.consent_details(db, user.id)["language"],
        customer_name=_stripe_get(invoice, "customer_name") or _user_display_name(user),
        plan_name=_plan_display_name(plan),
        billing_email=to_email,
        hosted_invoice_url=_stripe_get(invoice, "hosted_invoice_url"),
    )

    result = send_email(
        to_email=to_email,
        subject=subject,
        text_body=text_body,
        html_body=html_body,
    )

    user.billing_issue_email_status = result.status
    user.billing_issue_email_error = result.error
    if result.sent:
        user.billing_issue_email_sent_at = datetime.now(timezone.utc)

    db.commit()
    return result.status


def _safe_send_billing_issue_email(db: Session, *, user: User, invoice: Any) -> str:
    try:
        return _send_billing_issue_email(db, user=user, invoice=invoice)
    except SQLAlchemyError:
        db.rollback()
        logger.warning("Unable to update billing issue email status.")
    except Exception:
        db.rollback()
        logger.warning("Unable to send billing issue email.")
    return "failed"


def _normalize_plan(plan: str | None) -> str:
    value = str(plan or "").strip().lower()
    if value in {"pro", "individual_pro"}:
        return "individual_pro"
    if value in {"premium", "individual_premium"}:
        return "individual_premium"
    if value == "agent_pro":
        return "agent_pro"
    return "free"


def get_or_create_stripe_customer(user: User, db: Session) -> str:
    ensure_stripe_configured()

    if user.stripe_customer_id:
        try:
            customer = stripe.Customer.retrieve(user.stripe_customer_id)
        except Exception as exc:
            raise HTTPException(503, "Unable to verify billing customer.") from exc
        if (_stripe_id(customer) != user.stripe_customer_id or _stripe_get(customer, "deleted")
                or str(_stripe_get(_stripe_get(customer, "metadata", {}), "user_id")) != str(user.id)
                or _stripe_get(customer, "livemode") is not provider_livemode()
                or db.query(User).filter_by(stripe_customer_id=user.stripe_customer_id).count() != 1):
            raise HTTPException(403, "Billing customer ownership could not be verified.")
        return user.stripe_customer_id

    try:
        customer = stripe.Customer.create(
            email=user.email,
            metadata={"user_id": str(user.id)},
            idempotency_key=pro_contract.idempotency_key("nbai-customer", user.id, user.email, provider_livemode()),
        )
    except Exception as exc:
        raise HTTPException(503, "Unable to prepare billing customer.") from exc
    if not _stripe_id(customer) or _stripe_get(customer, "livemode") is not provider_livemode():
        raise HTTPException(503, "Billing customer mode could not be verified.")

    user.stripe_customer_id = customer.id
    db.commit()
    db.refresh(user)

    return customer.id


def get_price_id_for_plan(plan: str) -> str:
    selected_plan = _normalize_plan(plan)
    plan_config = STRIPE_PLAN_CONFIG.get(selected_plan) or {}
    price_id = plan_config.get("price_id")

    if price_id:
        return price_id

    raise HTTPException(
        status_code=500,
        detail="Stripe price ID is not configured for this plan.",
    )


def provider_livemode():
    key = str(stripe.api_key or "")
    if key.startswith(("sk_live_", "rk_live_")):
        return True
    if key.startswith(("sk_test_", "rk_test_")) and os.getenv("APP_ENV") in {"test", "local", "development"}:
        from sqlalchemy.engine import make_url
        from pathlib import Path
        from urllib.parse import urlsplit
        from app.rules.monitor_cli import safe_local_database
        url = make_url(os.getenv("DATABASE_URL", ""))
        origin = urlsplit(FRONTEND_URL)
        if origin.scheme != "http" or origin.hostname not in {"localhost", "127.0.0.1", "::1"} or origin.username or origin.password:
            raise HTTPException(503, "Isolated test origin required.")
        if (url.get_backend_name() == "sqlite" and url.database in (None, "", ":memory:") and not url.query) or safe_local_database(url, Path(__file__).resolve().parents[3]):
            return False
    raise HTTPException(503, "Provider mode and environment are not verified.")


def verified_pro_price():
    config = STRIPE_PLAN_CONFIG["individual_pro"]
    price_id = config.get("price_id")
    if not price_id:
        raise HTTPException(503, "The approved Pro price is not configured.")
    live = provider_livemode()
    if live and FRONTEND_URL != "https://www.northbridgeia.com":
        raise HTTPException(503, "Approved billing return origin required.")
    try:
        price = stripe.Price.retrieve(price_id)
    except Exception as exc:
        raise HTTPException(503, "Unable to verify the approved price.") from exc
    pro_contract.validate_price(price, price_id, config.get("product_id"), live=live)
    return price


def get_checkout_line_item_for_plan(plan: str) -> dict:
    if _normalize_plan(plan) != "individual_pro":
        raise HTTPException(403, "Only the approved Pro pilot is offered for sale.")
    price = verified_pro_price()
    return {"price": price["id"], "quantity": 1}


def map_price_to_plan(
    price_id: str | None = None,
    *,
    product_id: str | None = None,
    price: Any = None,
) -> str | None:
    price_product_id = _stripe_id(product_id or _stripe_get(price, "product"))

    for plan, config in STRIPE_PLAN_CONFIG.items():
        if price_id and config.get("price_id") and price_id == config.get("price_id"):
            return plan
        recurring = _stripe_get(price, "recurring", {}) or {}
        if (price_product_id and config.get("product_id")
                and price_product_id == config.get("product_id")
                and _stripe_get(price, "unit_amount") == config.get("unit_amount")
                and _stripe_get(price, "currency") == config.get("currency")
                and _stripe_get(recurring, "interval") == config.get("interval")
                and _stripe_get(recurring, "interval_count") == config.get("interval_count")):
            return plan

    return None


def _subscription_items(subscription: Any) -> list:
    items = _stripe_get(_stripe_get(subscription, "items"), "data", []) or []
    return items if isinstance(items, list) else []


def _subscription_price(subscription: Any) -> Any | None:
    items = _subscription_items(subscription)
    if not items:
        return None

    first_item = items[0]
    return _stripe_get(first_item, "price", {}) or {}


def _subscription_price_id(subscription: Any) -> str | None:
    return _stripe_get(_subscription_price(subscription), "id")


def _find_user_for_customer(
    db: Session,
    *,
    customer_id: str | None = None,
    user_id: str | int | None = None,
) -> User | None:
    if user_id:
        user = db.query(User).filter(User.id == int(user_id)).first()
        if user:
            return user

    if customer_id:
        return db.query(User).filter(User.stripe_customer_id == customer_id).first()

    return None


def _stripe_id(value: Any) -> str | None:
    identifier = value if isinstance(value, str) else _stripe_get(value, "id")
    return identifier if isinstance(identifier, str) and identifier else None


def _invoice_subscription_id(invoice: Any) -> str | None:
    # Stripe Basil moved this field under parent.subscription_details.
    details = _stripe_get(_stripe_get(invoice, "parent"), "subscription_details")
    return _stripe_id(_stripe_get(invoice, "subscription") or _stripe_get(details, "subscription"))


def _subscription_period_end(subscription: Any) -> datetime | None:
    items = _subscription_items(subscription)
    item_end = _stripe_get(items[0], "current_period_end") if len(items) == 1 else None
    return _stripe_datetime(item_end or _stripe_get(subscription, "current_period_end"))


def _deny_subscription(db: Session, user: User, status: str = "unverified") -> User:
    user.plan = "free"
    user.subscription_status = status
    user.subscription_current_period_end = None
    user.subscription_cancel_at_period_end = False
    db.commit()
    db.refresh(user)
    return user


def _sync_subscription(
    db: Session, user: User, subscription_id: str, *, expected_plan: str | None = None,
) -> User:
    user = db.query(User).filter(User.id == user.id).populate_existing().with_for_update().one()
    # Never let an old Checkout Session replace a current subscription. A new
    # checkout can replace a terminal subscription only after verifying Stripe.
    if user.stripe_subscription_id and user.stripe_subscription_id != subscription_id:
        try:
            previous = stripe.Subscription.retrieve(user.stripe_subscription_id)
        except Exception as exc:
            raise HTTPException(status_code=503, detail="Unable to verify billing state.") from exc
        if (_stripe_id(previous) != user.stripe_subscription_id
                or _stripe_id(_stripe_get(previous, "customer")) != user.stripe_customer_id
                or _stripe_get(previous, "status") not in {"canceled", "incomplete_expired"}):
            raise HTTPException(status_code=409, detail="Subscription does not match this account.")
    try:
        subscription = stripe.Subscription.retrieve(subscription_id, expand=["latest_invoice"])
    except Exception as exc:
        if user.stripe_subscription_id == subscription_id:
            _deny_subscription(db, user)
        raise HTTPException(status_code=503, detail="Unable to verify billing state.") from exc

    metadata = _stripe_get(subscription, "metadata", {}) or {}
    if (_stripe_id(subscription) != subscription_id
            or not user.stripe_customer_id
            or _stripe_id(_stripe_get(subscription, "customer")) != user.stripe_customer_id
            or str(_stripe_get(metadata, "user_id") or "") != str(user.id)):
        if user.stripe_subscription_id == subscription_id:
            _deny_subscription(db, user)
        raise HTTPException(status_code=403, detail="Subscription does not belong to this user.")

    items = _subscription_items(subscription)
    price = _subscription_price(subscription)
    plan = map_price_to_plan(_stripe_get(price, "id"), price=price)
    if user.id == pro_contract.pilot_id():
        approved = verified_pro_price()
        if (_stripe_get(price, "id") != approved["id"]
                or _stripe_get(subscription, "livemode") is not provider_livemode()):
            raise HTTPException(409, "Subscription price or mode does not match the approved pilot.")
    metadata_plan = _normalize_plan(_stripe_get(metadata, "plan"))
    status = _stripe_get(subscription, "status")
    if not isinstance(status, str):
        status = None
    period_end = _subscription_period_end(subscription)
    valid_plan = (len(items) == 1 and _stripe_get(items[0], "quantity") == 1
                  and plan is not None and metadata_plan == plan
                  and (plan != "agent_pro" or user.role in {"agent", "admin"})
                  and (expected_plan is None or expected_plan == plan))

    # Bind even an incomplete subscription so later events cannot substitute an
    # unrelated one. Metadata alone never sets a paid plan or active status.
    user.stripe_subscription_id = subscription_id
    if (not valid_plan or status != "active" or not period_end
            or period_end <= datetime.now(timezone.utc)
            or _stripe_get(subscription, "pause_collection")):
        denied_status = status if status in {
            "incomplete", "incomplete_expired", "past_due", "unpaid", "canceled", "paused"
        } else "unverified"
        return _deny_subscription(db, user, denied_status)

    invoice = _stripe_get(subscription, "latest_invoice")
    invoice_id = _stripe_id(invoice)
    if isinstance(invoice, str):
        try:
            invoice = stripe.Invoice.retrieve(invoice)
        except Exception as exc:
            _deny_subscription(db, user)
            raise HTTPException(status_code=503, detail="Unable to verify billing state.") from exc
    if (not invoice_id or _stripe_id(invoice) != invoice_id
            or _stripe_get(invoice, "status") != "paid"
            or _stripe_id(_stripe_get(invoice, "customer")) != user.stripe_customer_id
            or _invoice_subscription_id(invoice) != subscription_id):
        return _deny_subscription(db, user)

    if user.id == pro_contract.pilot_id() and (
            _stripe_get(subscription, "discounts") or _stripe_get(invoice, "discounts")
            or _stripe_get(invoice, "total_discount_amounts")
            or type(_stripe_get(invoice, "amount_paid")) is not int or _stripe_get(invoice, "amount_paid") < 3900
            or _stripe_get(invoice, "currency") != "cad"):
        return _deny_subscription(db, user)
    cancel_at_period_end = _stripe_get(subscription, "cancel_at_period_end")
    if not isinstance(cancel_at_period_end, bool):
        return _deny_subscription(db, user)
    user.plan = plan
    user.subscription_status = "canceling" if cancel_at_period_end else "active"
    user.subscription_cancel_at_period_end = cancel_at_period_end
    user.subscription_current_period_end = period_end
    if not cancel_at_period_end:
        user.cancellation_email_sent_at = None
        user.cancellation_email_status = None
        user.cancellation_email_error = None
    db.commit()
    db.refresh(user)
    return user


def _apply_subscription_event(db: Session, subscription: Any) -> User | None:
    customer_id = _stripe_id(_stripe_get(subscription, "customer"))
    user = _find_user_for_customer(db, customer_id=customer_id)
    subscription_id = _stripe_id(subscription)
    if not user or not subscription_id:
        return None
    if user.stripe_subscription_id and user.stripe_subscription_id != subscription_id:
        return None
    # Event delivery is unordered: retrieve current state, not the event snapshot.
    updated_user = _sync_subscription(db, user, subscription_id)
    if updated_user.subscription_cancel_at_period_end:
        _safe_send_cancellation_confirmation_email(db, user=updated_user)
    return updated_user


def _apply_checkout_session(
    db: Session, session: Any, *, current_user: User | None = None,
) -> User | None:
    customer_id = _stripe_id(_stripe_get(session, "customer"))
    user = current_user or _find_user_for_customer(db, customer_id=customer_id)
    metadata = _stripe_get(session, "metadata", {}) or {}
    if (not user or not customer_id or customer_id != user.stripe_customer_id
            or str(_stripe_get(metadata, "user_id") or "") != str(user.id)
            or str(_stripe_get(session, "client_reference_id") or "") != str(user.id)):
        raise HTTPException(status_code=403, detail="Checkout session does not belong to this user.")

    plan = _normalize_plan(_stripe_get(metadata, "plan"))
    subscription_id = _stripe_id(_stripe_get(session, "subscription"))
    if (not _stripe_id(session) or _stripe_get(session, "mode") != "subscription"
            or _stripe_get(session, "status") != "complete"
            or _stripe_get(session, "payment_status") not in {"paid", "no_payment_required"}
            or not subscription_id or plan not in STRIPE_PLAN_CONFIG):
        raise HTTPException(status_code=409, detail="Checkout payment is not verified.")

    updated_user = _sync_subscription(db, user, subscription_id, expected_plan=plan)
    if updated_user.plan == "free":
        raise HTTPException(status_code=409, detail="Subscription payment is not verified.")
    transaction = _safe_record_checkout_transaction(db, user=updated_user, session=session, plan=updated_user.plan)
    _safe_send_payment_confirmation_email(db, user=updated_user, transaction=transaction)
    emit_product_event(updated_user.id, "checkout_conversion", plan=updated_user.plan, idempotency_key=_stripe_id(session))
    return updated_user


def _user_payload(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "role": user.role,
        "plan": get_user_plan(user),
        "raw_plan": get_raw_user_plan(user),
        "pilot_checkout_eligible": bool(pro_contract.checkout_identity_allowed(user)
            and pro_contract.terms()["approved"] and paid_checkout_enabled()),
        "subscription_status": user.subscription_status,
        "subscription_cancel_at_period_end": user.subscription_cancel_at_period_end,
        "subscription_current_period_end": user.subscription_current_period_end,
        "cancellation_email_status": user.cancellation_email_status,
        "stripe_customer_id": user.stripe_customer_id,
        "stripe_subscription_id": user.stripe_subscription_id,
    }


def test_checkout_enabled() -> bool:
    """Explicit Stripe test mode only on a disposable local database and origin."""
    from sqlalchemy.engine import make_url
    from urllib.parse import urlsplit
    from app.rules.monitor_cli import safe_local_database
    from pathlib import Path
    if os.getenv("TEST_CHECKOUT_ENABLED") != "true":
        return False
    environment = os.getenv("APP_ENV", "").strip().lower()
    if environment not in {"test", "local", "development"} or not str(stripe.api_key or "").startswith("sk_test_"):
        return False
    try:
        url = make_url(os.getenv("DATABASE_URL", ""))
        local_db = (url.get_backend_name() == "sqlite" and url.database in (None, "", ":memory:") and not url.query) or safe_local_database(url, Path(__file__).resolve().parents[3])
        origin = urlsplit(FRONTEND_URL)
        return bool(local_db and origin.scheme == "http" and origin.hostname in {"localhost", "127.0.0.1", "::1"} and not origin.username and not origin.password and STRIPE_WEBHOOK_SECRET)
    except (ValueError, TypeError):
        return False


def paid_checkout_enabled() -> bool:
    """Live checkout retains its explicit gate; test mode never enables production."""
    if os.getenv("TEST_CHECKOUT_ENABLED") == "true":
        return test_checkout_enabled()
    return os.getenv("PAID_CHECKOUT_ENABLED", "").strip().lower() == "true"


@router.get("/plans")
def list_billing_plans():
    return {
        "checkout_available": paid_checkout_enabled(),
        "commercial_terms": pro_contract.terms(),
        "payment_mode": "test" if test_checkout_enabled() else "live_disabled" if not paid_checkout_enabled() else "live",
        "offers": [{"plan": p, "amount_cad_cents": STRIPE_PLAN_CONFIG[p]["unit_amount"], "period_days": STRIPE_PLAN_CONFIG[p]["interval_count"], "recurring": True, "available_for_purchase": paid_checkout_enabled() and p == "individual_pro"} for p in ("individual_pro", "individual_premium")],
        "reason": None if paid_checkout_enabled() else "beta_checkout_disabled",
        "available_plans": ["free", "pro", "premium"],
        "stripe_configured": {
            "secret_key": bool(stripe.api_key),
            "individual_pro_price": bool(STRIPE_PLAN_CONFIG["individual_pro"].get("price_id")),
            "individual_premium_price": bool(STRIPE_PLAN_CONFIG["individual_premium"].get("price_id")),
            "individual_pro_product": bool(STRIPE_PLAN_CONFIG["individual_pro"].get("product_id")),
            "individual_premium_product": bool(STRIPE_PLAN_CONFIG["individual_premium"].get("product_id")),
            "webhook_secret": bool(STRIPE_WEBHOOK_SECRET),
        },
        "plans": [
            {"key": "free", "backend_plan": "free", "checkout_enabled": False},
            {
                "key": "pro",
                "backend_plan": "individual_pro",
                "checkout_enabled": bool(
                    paid_checkout_enabled() and pro_contract.terms()["approved"] and pro_contract.pilot_id() is not None and stripe.api_key
                    and (
                        STRIPE_PLAN_CONFIG["individual_pro"].get("price_id")
                        or STRIPE_PLAN_CONFIG["individual_pro"].get("product_id")
                    )
                ),
            },
            {
                "key": "premium",
                "backend_plan": "individual_premium",
                "checkout_enabled": False,
            },
        ],
    }


@router.get("/me")
def get_billing_status(current_user: User = Depends(get_current_user)):
    return _user_payload(current_user)


@router.get("/access")
def get_billing_access(current_user: User = Depends(get_current_user)):
    return build_access_response(user=current_user)


@router.post("/redeem-code")
def redeem_access_code(
    payload: RedeemPromoCodeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = redeem_promo_code(db, user=current_user, code=payload.code)
    return {
        **result,
        "user": _user_payload(current_user),
        "access": build_access_response(user=current_user),
    }


@router.get("/admin/promo-codes")
def list_promo_codes(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    del current_user
    return [
        _promo_code_payload(promo_code)
        for promo_code in db.query(PromoCode).order_by(PromoCode.created_at.desc()).all()
    ]


@router.post("/admin/promo-codes")
def create_promo_code(
    payload: PromoCodeCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    del current_user
    normalized_code = normalize_promo_code(payload.code)
    existing = db.query(PromoCode).filter(PromoCode.code == normalized_code).first()
    if existing:
        raise HTTPException(status_code=400, detail="Access code already exists.")

    promo_code = PromoCode(
        code=normalized_code,
        access_type=payload.access_type,
        duration_days=payload.duration_days,
        expires_at=payload.expires_at,
        max_uses=payload.max_uses,
        active=payload.active,
        description=payload.description,
    )
    db.add(promo_code)
    db.commit()
    db.refresh(promo_code)
    return _promo_code_payload(promo_code)


@router.patch("/admin/promo-codes/{promo_code_identifier}")
def update_promo_code(
    promo_code_identifier: str,
    payload: PromoCodeUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    del current_user
    identifier = str(promo_code_identifier or "").strip()
    promo_code = None

    if identifier.isdigit():
        promo_code = db.query(PromoCode).filter(PromoCode.id == int(identifier)).first()

    if not promo_code:
        normalized_code = normalize_promo_code(identifier)
        promo_code = db.query(PromoCode).filter(PromoCode.code == normalized_code).first()

    if not promo_code:
        raise HTTPException(status_code=404, detail="Access code not found.")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(promo_code, field, value)

    db.commit()
    db.refresh(promo_code)
    return _promo_code_payload(promo_code)


@router.get("/transactions", response_model=list[BillingTransactionResponse])
def list_billing_transactions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(BillingTransaction)
        .filter(BillingTransaction.user_id == current_user.id)
        .order_by(BillingTransaction.paid_at.desc(), BillingTransaction.created_at.desc())
        .limit(50)
        .all()
    )


@router.post("/create-checkout-session")
def create_checkout_session(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not paid_checkout_enabled():
        raise HTTPException(status_code=403, detail={
            "code": "beta_checkout_disabled",
            "reason": "beta_checkout_disabled",
            "checkout_available": False,
            "message": "Paid checkout is unavailable during the invitation-only beta.",
        })
    selected_plan = _normalize_plan(payload.get("plan"))
    if selected_plan == "agent_pro":
        raise HTTPException(status_code=403, detail="Agent checkout is not available during the individual soft launch.")
    if selected_plan == "individual_premium":
        raise HTTPException(status_code=403, detail={"code": "premium_offer_unavailable",
            "message": "Premium is not offered for sale."})
    ensure_stripe_configured()
    ensure_confirmed_email(current_user)
    require_global_disclosures_accepted(db, current_user)
    pro_contract.require_pilot(current_user)

    if selected_plan == "free":
        raise HTTPException(status_code=400, detail="Free plan does not require checkout.")

    # A new Checkout cannot replace a nonterminal binding during synchronization.
    # Verify that binding before creating another potentially chargeable session.
    if current_user.stripe_subscription_id:
        try:
            existing = stripe.Subscription.retrieve(current_user.stripe_subscription_id)
        except Exception as exc:
            raise HTTPException(503, "Unable to verify existing subscription.") from exc
        if (_stripe_id(existing) != current_user.stripe_subscription_id
                or not current_user.stripe_customer_id
                or _stripe_id(_stripe_get(existing, "customer")) != current_user.stripe_customer_id):
            raise HTTPException(409, "Existing subscription identity could not be verified.")
        if _stripe_get(existing, "status") not in {"canceled", "incomplete_expired"}:
            raise HTTPException(409, detail={"code": "existing_subscription",
                "message": "Manage your existing subscription before starting another checkout."})

    line_item = get_checkout_line_item_for_plan(selected_plan)
    consent = pro_contract.reserve_consent(db, current_user, payload, line_item["price"])
    customer_id = get_or_create_stripe_customer(current_user, db)
    accepted_at = consent.accepted_at.replace(tzinfo=timezone.utc) if consent.accepted_at.tzinfo is None else consent.accepted_at
    expires_at = int(accepted_at.timestamp()) + 3600
    if expires_at < int(time.time()) + 1800:
        # Returning the same completed/pending attempt is handled by Stripe's
        # idempotency key; don't issue a new potentially chargeable session.
        raise HTTPException(409, "The purchase attempt must expire before starting another.")

    try:
        session = stripe.checkout.Session.create(
            mode="subscription",
            payment_method_types=["card"],
            customer=customer_id,
            customer_update={"name": "auto", "address": "auto"},
            client_reference_id=str(current_user.id),
            line_items=[line_item],
            success_url=f"{FRONTEND_URL}/pricing?success=true&session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{FRONTEND_URL}/pricing?cancelled=true",
            automatic_tax={"enabled": pro_contract.terms()["tax_collection_mode"] == "automatic"},
            billing_address_collection="required",
            allow_promotion_codes=False,
            consent_collection={"terms_of_service": "required"},
            locale=payload["language"],
            expires_at=expires_at,
            idempotency_key=pro_contract.idempotency_key("nbai-pro", current_user.id, consent.id, line_item["price"], accepted_at.isoformat()),
            metadata={
                "user_id": str(current_user.id),
                "plan": selected_plan,
            },
            subscription_data={
                "metadata": {"user_id": str(current_user.id), "plan": selected_plan,
                             "terms_version": pro_contract.VERSION, "acceptance_id": str(consent.id)},
            },
        )
    except Exception as exc:
        logger.warning("billing_checkout_failure class=%s", type(exc).__name__)
        raise HTTPException(503, "Checkout is temporarily unavailable; contact billing support.") from exc

    if _stripe_get(session, "livemode") is not provider_livemode():
        raise HTTPException(502, "Test-mode checkout response was not verified")
    emit_product_event(current_user.id, "checkout_started", plan=current_user.plan, idempotency_key=session.id)
    return {"id": session.id, "url": session.url}


@router.post("/sync-checkout-session")
def sync_checkout_session(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ensure_stripe_configured()

    session_id = str(payload.get("session_id") or "").strip()
    if not session_id:
        raise HTTPException(status_code=400, detail="Checkout session ID is required.")

    session = stripe.checkout.Session.retrieve(session_id)

    if os.getenv("TEST_CHECKOUT_ENABLED") == "true" and (not test_checkout_enabled() or _stripe_get(session, "livemode") is not False):
        raise HTTPException(409, "Test-mode session was not verified")
    if _stripe_id(session) != session_id:
        raise HTTPException(status_code=409, detail="Checkout session identity mismatch.")
    user = _apply_checkout_session(db, session, current_user=current_user)

    return {
        "user": _user_payload(user),
        "access": build_access_response(user=user),
    }


@router.post("/create-portal-session")
def create_portal_session(current_user: User = Depends(get_current_user)):
    ensure_stripe_configured()
    configuration = os.getenv("STRIPE_BILLING_PORTAL_CONFIGURATION_ID", "")
    if (not test_checkout_enabled() and os.getenv("PRO_BILLING_PORTAL_ENABLED") != "true") or not configuration:
        raise HTTPException(403, "Billing portal access is not enabled.")
    if not current_user.stripe_customer_id:
        raise HTTPException(400, "No Stripe customer is bound to this account.")
    try:
        customer = stripe.Customer.retrieve(current_user.stripe_customer_id)
        if (_stripe_id(customer) != current_user.stripe_customer_id
                or str(_stripe_get(_stripe_get(customer, "metadata", {}), "user_id")) != str(current_user.id)
                or _stripe_get(customer, "livemode") is not provider_livemode()):
            raise HTTPException(403, "Billing customer ownership could not be verified.")
        live = provider_livemode()
        if live and FRONTEND_URL != "https://www.northbridgeia.com":
            raise HTTPException(503, "Approved portal return origin required.")
        config = stripe.billing_portal.Configuration.retrieve(configuration)
        features = _stripe_get(config, "features", {})
        cancel = _stripe_get(features, "subscription_cancel", {})
        if (_stripe_id(config) != configuration or _stripe_get(config, "active") is not True
                or _stripe_get(config, "livemode") is not live
                or _stripe_get(config, "default_return_url") != f"{FRONTEND_URL}/pricing"
                or _stripe_get(cancel, "proration_behavior") != "none" or _stripe_get(cancel, "retention")
                or _stripe_get(_stripe_get(cancel, "cancellation_reason", {}), "enabled", False) is not False
                or _stripe_get(_stripe_get(features, "customer_update", {}), "enabled", False) is not False
                or _stripe_get(cancel, "enabled") is not True or _stripe_get(cancel, "mode") != "at_period_end"
                or _stripe_get(_stripe_get(features, "subscription_update", {}), "enabled") is not False
                or _stripe_get(_stripe_get(features, "payment_method_update", {}), "enabled") is not True
                or _stripe_get(_stripe_get(features, "invoice_history", {}), "enabled") is not True):
            raise HTTPException(503, "The approved portal configuration could not be verified.")
        session = stripe.billing_portal.Session.create(customer=current_user.stripe_customer_id,
            configuration=configuration, return_url=f"{FRONTEND_URL}/pricing")
        return {"url": session.url}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(503, "Billing portal is temporarily unavailable.") from exc


@router.post("/cancel-subscription")
def cancel_subscription(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ensure_stripe_configured()

    if not current_user.stripe_subscription_id:
        raise HTTPException(status_code=400, detail="No active Stripe subscription found.")

    try:
        subscription = stripe.Subscription.retrieve(current_user.stripe_subscription_id)
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Unable to retrieve Stripe subscription.",
        )

    if (_stripe_id(subscription) != current_user.stripe_subscription_id
            or _stripe_get(subscription, "customer") != current_user.stripe_customer_id
            or str(_stripe_get(_stripe_get(subscription, "metadata", {}), "user_id")) != str(current_user.id)):
        raise HTTPException(403, "Subscription ownership could not be verified.")
    if _stripe_get(subscription, "status") == "canceled":
        current_user.plan = "free"
        current_user.subscription_status = "canceled"
        current_user.stripe_subscription_id = None
        current_user.subscription_cancel_at_period_end = False
        current_user.subscription_current_period_end = None
        db.commit()
        db.refresh(current_user)
        return {
            "user": _user_payload(current_user),
            "access": build_access_response(user=current_user),
            "email_status": "not_sent",
        }

    if not bool(_stripe_get(subscription, "cancel_at_period_end")):
        try:
            subscription = stripe.Subscription.modify(
                current_user.stripe_subscription_id,
                cancel_at_period_end=True,
                metadata={
                    "user_id": str(current_user.id),
                    "plan": get_raw_user_plan(current_user),
                    "cancelled_from": "northbridgeai_account",
                },
            )
        except Exception as exc:
            raise HTTPException(
                status_code=400,
                detail="Unable to schedule subscription cancellation; contact billing support.",
            )

    updated_user = _sync_subscription(db, current_user, current_user.stripe_subscription_id)

    email_status = _safe_send_cancellation_confirmation_email(db, user=updated_user)

    return {
        "user": _user_payload(updated_user),
        "access": build_access_response(user=updated_user),
        "email_status": email_status,
    }


@router.post("/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    ensure_webhook_configured()

    payload = b""
    async for chunk in request.stream():
        if len(payload) + len(chunk) > 512 * 1024:
            raise HTTPException(413, "Webhook payload is too large.")
        payload += chunk
    sig_header = request.headers.get("stripe-signature")
    if not sig_header:
        raise HTTPException(400, "Missing Stripe signature.")
    secrets = [STRIPE_WEBHOOK_SECRET]
    previous = os.getenv("STRIPE_WEBHOOK_SECRET_PREVIOUS")
    try:
        until = int(os.getenv("STRIPE_WEBHOOK_SECRET_PREVIOUS_EXPIRES_AT", "0"))
    except ValueError:
        until = 0
    if previous and time.time() < until <= time.time() + 86400:
        secrets.append(previous)
    event = None
    for secret in secrets:
        try:
            event = stripe.Webhook.construct_event(payload, sig_header, secret, tolerance=300)
            break
        except Exception:
            continue
    if event is None:
        raise HTTPException(400, "Invalid Stripe signature or payload.")
    if (event.get("api_version") != pro_contract.API_VERSION
            or event.get("livemode") is not provider_livemode()):
        raise HTTPException(400, "Stripe event version or mode mismatch.")
    if (not isinstance(event.get("id"), str) or not event["id"].startswith("evt_") or len(event["id"]) > 255
            or not isinstance(event.get("type"), str) or not isinstance(event.get("data"), dict)
            or not isinstance(event["data"].get("object"), dict)):
        raise HTTPException(400, "Invalid Stripe event identity or structure.")
    logger.info("billing_webhook event=%s type=%s version=%s mode=%s",
                pro_contract.reference(event.get("id")), event.get("type") if event.get("type") in pro_contract.WEBHOOK_EVENTS else "ignored",
                pro_contract.API_VERSION, "test" if test_checkout_enabled() else "live")
    started = time.monotonic()
    outcome = "accepted"
    try:
        event_type = event["type"]
        data = event["data"]["object"]

        if event_type in {"checkout.session.completed", "checkout.session.async_payment_succeeded"}:
            # Retrieve the current session too, so a replay cannot reuse stale payment state.
            session_id = _stripe_id(data)
            if not session_id:
                raise HTTPException(status_code=400, detail="Missing checkout identity.")
            session = stripe.checkout.Session.retrieve(session_id)
            if _stripe_id(session) != session_id:
                raise HTTPException(status_code=400, detail="Checkout identity mismatch.")
            try:
                _apply_checkout_session(db, session)
            except HTTPException as exc:
                if exc.status_code != 409:
                    raise
                # Pending/invalid checkouts grant nothing; later payment events can retry.

        elif event_type in {
            "customer.subscription.created", "customer.subscription.updated",
            "customer.subscription.resumed", "customer.subscription.deleted",
            "customer.subscription.paused",
        }:
            _apply_subscription_event(db, data)

        elif event_type in {"invoice.payment_succeeded", "invoice.paid", "invoice.payment_failed"}:
            customer_id = _stripe_id(_stripe_get(data, "customer"))
            subscription_id = _invoice_subscription_id(data)
            user = _find_user_for_customer(db, customer_id=customer_id)
            if user and subscription_id and (
                not user.stripe_subscription_id or user.stripe_subscription_id == subscription_id
            ):
                user = _sync_subscription(db, user, subscription_id)
                if event_type == "invoice.payment_failed":
                    if user.subscription_status in {"past_due", "unpaid", "incomplete"}:
                        _safe_send_billing_issue_email(db, user=user, invoice=data)
                elif user.plan != "free":
                    user.billing_issue_email_status = None
                    user.billing_issue_email_error = None
                    user.billing_issue_email_sent_at = None
                    db.commit()
                    transaction = _safe_record_invoice_transaction(db, user=user, invoice=data)
                    _safe_send_payment_confirmation_email(db, user=user, transaction=transaction)

        elif event_type in {"charge.refunded", "refund.created", "refund.updated", "refund.failed",
                            "charge.dispute.created", "charge.dispute.updated", "charge.dispute.closed"}:
            from app.services.billing_reconciliation import record_financial_review
            try:
                record_financial_review(db, event, retrieve_charge=stripe.Charge.retrieve,
                    retrieve_refund=stripe.Refund.retrieve, retrieve_dispute=stripe.Dispute.retrieve)
            except HTTPException:
                raise
            except Exception as exc:
                db.rollback()
                logger.warning("billing_review_failure class=%s", type(exc).__name__)
                raise HTTPException(503, "Billing review temporarily unavailable.") from exc

        return JSONResponse({"received": True})
    except HTTPException as exc:
        outcome = "http_" + str(exc.status_code)
        raise
    except Exception as exc:
        db.rollback()
        outcome = type(exc).__name__
        raise HTTPException(503, "Billing processing temporarily unavailable.") from exc
    finally:
        logger.info("billing_webhook_result correlation=%s outcome=%s duration_ms=%s",
                    pro_contract.reference(event.get("id")), outcome, round((time.monotonic()-started)*1000))


@router.get("/admin/reconciliation")
def billing_reconciliation(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    from app.services.billing_reconciliation import reconciliation_summary
    return reconciliation_summary(db)


@router.post("/dev/set-plan")
def dev_set_plan(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ensure_dev_mode()

    selected_plan = (payload.get("plan") or "").strip().lower()
    selected_status = (payload.get("subscription_status") or "active").strip().lower()

    if not selected_plan:
        raise HTTPException(status_code=400, detail="Plan is required")

    normalized_to_raw = {
        FREE_PLAN: "free",
        PRO_PLAN: "individual_pro",
        PREMIUM_PLAN: "individual_premium",
        "free": "free",
        "pro": "individual_pro",
        "premium": "individual_premium",
        "individual_pro": "individual_pro",
        "individual_premium": "individual_premium",
        "agent_pro": "agent_pro",
    }

    raw_selected_plan = normalized_to_raw.get(selected_plan)
    if not raw_selected_plan:
        raise HTTPException(status_code=400, detail="Invalid plan")

    allowed_plans_by_role = {
        "individual": ["free", "individual_pro", "individual_premium"],
        "agent": ["free", "agent_pro"],
        "admin": ["free", "individual_pro", "individual_premium", "agent_pro"],
    }

    allowed_plans = allowed_plans_by_role.get(current_user.role, ["free"])

    if raw_selected_plan not in allowed_plans:
        raise HTTPException(
            status_code=403,
            detail="This role cannot use the selected plan",
        )

    current_user.plan = raw_selected_plan
    current_user.subscription_status = None if raw_selected_plan == "free" else selected_status

    if raw_selected_plan == "free":
        current_user.stripe_subscription_id = None

    db.commit()
    db.refresh(current_user)

    return {
        "message": "Plan updated for development",
        "user": _user_payload(current_user),
        "access": build_access_response(user=current_user),
    }


@router.get("/admin/revenue-monitoring")
def billing_revenue_monitoring(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    from app.services.billing_revenue_monitoring import revenue_summary
    return revenue_summary(db)
