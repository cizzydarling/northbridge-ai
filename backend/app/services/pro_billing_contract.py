"""Fail-closed preparation-only pilot contract. No provider or entitlement writes."""
import hashlib
import json
import os
import re
from datetime import datetime, timezone, timedelta

from fastapi import HTTPException

VERSION = "pro-30d-v1"
API_VERSION = "2026-02-25.clover"
SUPPORT = "billing@northbridgeia.com"
DISCLOSURE_TYPE = "pro_subscription_terms"
OFFER = {"plan": "individual_pro", "currency": "cad", "unit_amount": 3900,
         "interval": "day", "interval_count": 30, "quantity": 1}
WEBHOOK_EVENTS = frozenset({
    "checkout.session.completed", "customer.subscription.created",
    "customer.subscription.updated", "customer.subscription.deleted",
    "invoice.paid", "invoice.payment_failed", "charge.refunded",
    "refund.created", "refund.updated", "refund.failed",
    "charge.dispute.created", "charge.dispute.updated", "charge.dispute.closed",
})


def pilot_id():
    value = os.getenv("PRO_PILOT_USER_ID", "")
    return int(value) if re.fullmatch(r"[1-9][0-9]{0,9}", value) else None


def checkout_identity_allowed(user):
    """Keep pilot access by default; public individual sales require explicit scope."""
    if user.role != "individual" or type(user.id) is not int or user.id <= 0:
        return False
    audience = os.getenv("PRO_CHECKOUT_AUDIENCE", "pilot")
    if audience == "individual":
        return True
    return audience == "pilot" and pilot_id() is not None and user.id == pilot_id()


def terms():
    seller = os.getenv("PRO_SELLER_LEGAL_NAME", "").strip()
    address = os.getenv("PRO_SELLER_ADDRESS", "").strip()
    tax = os.getenv("PRO_TAX_BEHAVIOR", "")
    approved = (os.getenv("PRO_COMMERCIAL_TERMS_VERSION") == VERSION
                and bool(seller and address) and tax in {"inclusive", "exclusive"}
                and os.getenv("PRO_TAX_COLLECTION_MODE") in {"automatic", "not_registered"})
    en = (
        "Pro costs CAD 39 every 30 days and renews automatically until cancelled; this is not a calendar-month subscription. "
        "Applicable taxes and the total are shown before payment. Pro provides supported saved preparation drafts, review and DOCX export during verified paid access. "
        "AI features depend on provider availability. Numerical CRS, eligibility decisions, invitation predictions and restricted official datasets are not active paid benefits. "
        "Cancel through Pricing or the billing portal; future renewals stop and verified access continues through the confirmed paid period. Free information is preserved. "
        "Proposed, subject to legal approval: request a full first-payment refund within 7 calendar days, or a renewal courtesy refund within 48 hours. "
        "Mandatory rights, duplicate/unauthorized charges and material service failures are not limited by these windows. Refunds and access consequences require human confirmation; no automatic blanket revocation. "
        f"Contact {SUPPORT}, including when signed out. Never send passwords, card data or immigration documents. See /terms and /privacy."
    )
    fr = (
        "Pro coûte 39 CAD tous les 30 jours et se renouvelle automatiquement jusqu’à l’annulation; il ne s’agit pas d’un abonnement par mois civil. "
        "Les taxes applicables et le total sont affichés avant le paiement. Pro comprend les brouillons de préparation enregistrés pris en charge, leur révision et l’exportation DOCX pendant l’accès payé confirmé. "
        "L’assistance IA dépend du fournisseur. Le calcul numérique du SCG, les décisions d’admissibilité, les prédictions d’invitation et les données officielles soumises à restriction ne sont pas des avantages payants actifs. "
        "Annulez dans Tarification ou le portail de facturation; les renouvellements futurs cessent et l’accès confirmé demeure jusqu’à la fin de la période payée. Les renseignements gratuits sont conservés. "
        "Proposition soumise à l’approbation juridique : demandez le remboursement intégral du premier paiement sous 7 jours civils, ou un remboursement de courtoisie du renouvellement sous 48 heures. "
        "Les droits impératifs, paiements en double ou non autorisés et défaillances importantes ne sont pas limités par ces délais. Le soutien confirme le remboursement et ses effets sur l’accès; aucun retrait automatique systématique. "
        f"Contactez {SUPPORT}, même sans connexion. Ne transmettez jamais de mot de passe, de données de carte ou de documents d’immigration. Consultez /terms et /privacy."
    )
    return {"version": VERSION, "status": "approved_for_configured_pilot" if approved else "legal_review_required",
            "approved": approved, "seller": seller, "address": address, "tax_behavior": tax,
            "support": SUPPORT, "tax_collection_mode": os.getenv("PRO_TAX_COLLECTION_MODE", ""), "offer": dict(OFFER), "en": en, "fr": fr}


def require_pilot(user):
    if not checkout_identity_allowed(user):
        raise HTTPException(403, detail={"code": "pilot_not_authorized", "message": "Checkout is unavailable for this account under the configured sales scope."})
    if not terms()["approved"]:
        raise HTTPException(403, detail={"code": "commercial_review_required"})


def validate_price(price, expected_id, product_id, *, live):
    recurring = price.get("recurring") or {}
    valid = (bool(expected_id) and price.get("id") == expected_id and price.get("product") == product_id
             and price.get("active") is True and price.get("livemode") is live
             and price.get("type") == "recurring" and price.get("currency") == "cad"
             and type(price.get("unit_amount")) is int and price["unit_amount"] == 3900
             and recurring.get("interval") == "day" and type(recurring.get("interval_count")) is int
             and recurring["interval_count"] == 30 and recurring.get("usage_type") == "licensed"
             and not recurring.get("trial_period_days") and not price.get("transform_quantity")
             and price.get("billing_scheme") == "per_unit"
             and price.get("tax_behavior") == terms()["tax_behavior"])
    if not valid:
        raise HTTPException(503, detail="The approved Pro price could not be verified.")


def reserve_consent(db, user, payload, price_id):
    """Serialize one bounded purchase intent; never alter an accepted text snapshot."""
    from app.models.disclosure_acceptance_model import DisclosureAcceptance
    from app.models.user_models import User
    require_pilot(user)
    language = payload.get("language")
    if (payload.get("recurring_consent") is not True or language not in {"en", "fr"}
            or payload.get("terms_version") != VERSION):
        raise HTTPException(400, detail={"code": "recurring_consent_required"})
    db.query(User).filter_by(id=user.id).populate_existing().with_for_update().one()
    contract = terms()
    snapshot = json.dumps({"version": VERSION, "language": language, "text": contract[language],
                           "offer": OFFER, "price_id": price_id, "seller": contract["seller"],
                           "address": contract["address"], "tax_behavior": contract["tax_behavior"], "tax_collection_mode": contract["tax_collection_mode"]}, sort_keys=True, ensure_ascii=False)
    now = datetime.now(timezone.utc)
    previous = db.query(DisclosureAcceptance).filter_by(user_id=user.id, disclosure_type=DISCLOSURE_TYPE,
               disclosure_version=VERSION, acceptance_scope="billing").order_by(DisclosureAcceptance.id.desc()).first()
    if previous:
        at = previous.accepted_at.replace(tzinfo=timezone.utc) if previous.accepted_at.tzinfo is None else previous.accepted_at
        if at > now - timedelta(seconds=3700):
            if previous.accepted_text_snapshot != snapshot:
                raise HTTPException(409, "An existing purchase attempt must expire before changing its terms.")
            db.commit()
            return previous
    record = DisclosureAcceptance(user_id=user.id, disclosure_type=DISCLOSURE_TYPE,
        disclosure_version=VERSION, accepted_text_snapshot=snapshot, acceptance_scope="billing", accepted_at=now)
    db.add(record); db.commit(); db.refresh(record)
    return record


def consent_details(db, user_id):
    from app.models.disclosure_acceptance_model import DisclosureAcceptance
    row = db.query(DisclosureAcceptance).filter_by(user_id=user_id, disclosure_type=DISCLOSURE_TYPE,
           acceptance_scope="billing").order_by(DisclosureAcceptance.id.desc()).first()
    if not row:
        return {"language": "en"}
    try:
        value = json.loads(row.accepted_text_snapshot)
        return {"language": value.get("language", "en"), "agreement": value.get("text", ""), "version": row.disclosure_version}
    except (ValueError, TypeError):
        return {"language": "en"}


def reference(value):
    return hashlib.sha256(str(value).encode()).hexdigest()[:16]



def idempotency_key(prefix, *identity):
    return prefix + "-" + hashlib.sha256(json.dumps(identity, default=str, ensure_ascii=True).encode()).hexdigest()
