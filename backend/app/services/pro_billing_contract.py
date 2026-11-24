"""Fail-closed preparation-only pilot contract. No provider or entitlement writes."""
import hashlib
import json
import os
import re
from datetime import datetime, timezone, timedelta

from fastapi import HTTPException

VERSION = "pro-30d-v2"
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
    """Only explicitly reviewed configuration can authorize a purchase.

    No NEQ is required by the software: the operator must confirm the actual
    registration obligation/deadline independently of issuance of a number.
    """
    seller = os.getenv("PRO_SELLER_LEGAL_NAME", "").strip()
    address = os.getenv("PRO_SELLER_ADDRESS", "").strip()
    phone = os.getenv("PRO_SELLER_PHONE", "").strip()
    tax = os.getenv("PRO_TAX_BEHAVIOR", "")
    tax_mode = os.getenv("PRO_TAX_COLLECTION_MODE", "")
    refund_approved = os.getenv("PRO_REFUND_POLICY_VERSION") == "courtesy-7d-48h-v1"
    approved = (os.getenv("PRO_COMMERCIAL_TERMS_VERSION") == VERSION
                and bool(seller and address and phone) and tax in {"inclusive", "exclusive"}
                and tax_mode in {"automatic", "not_registered"} and refund_approved
                and all(os.getenv(key) == "true" for key in (
                    "PRO_SELLER_IDENTITY_VERIFIED", "PRO_REGISTRATION_REVIEW_CONFIRMED",
                    "PRO_TAX_REVIEW_CONFIRMED")))
    identity_en = (f"Seller: {seller}, an individual operating NorthBridgeAI, Montréal, Québec. "
                   f"Business/service address: {address}. Telephone: {phone}. "
                   if seller and address and phone else "Individual seller identity and contact details await verification. ")
    identity_fr = (f"Vendeur : {seller}, une personne physique exploitant NorthBridgeAI à Montréal, au Québec. "
                   f"Adresse professionnelle ou de service : {address}. Téléphone : {phone}. "
                   if seller and address and phone else "L’identité et les coordonnées du vendeur individuel restent à vérifier. ")
    if tax_mode == "not_registered":
        tax_en = "No GST/HST or QST is collected under the seller’s confirmed current unregistered small-supplier treatment; this does not mean the service is tax-exempt. "
        tax_fr = "Aucune TPS/TVH ni TVQ n’est perçue selon le statut actuel de petit fournisseur non inscrit confirmé par le vendeur; le service n’est pas pour autant exonéré. "
    elif tax == "inclusive":
        tax_en = "The CAD 39 price includes applicable taxes; the tax breakdown and total are shown before payment. "
        tax_fr = "Le prix de 39 CAD comprend les taxes applicables; leur ventilation et le total sont affichés avant le paiement. "
    elif tax == "exclusive":
        tax_en = "Applicable taxes are added to CAD 39; their amount and the final total are shown before payment. "
        tax_fr = "Les taxes applicables s’ajoutent aux 39 CAD; leur montant et le total final sont affichés avant le paiement. "
    else:
        tax_en, tax_fr = "Tax treatment awaits approval. ", "Le traitement fiscal reste à approuver. "
    refund_en = ("Request a full refund of the first subscription payment within 7 days (168 hours) of that payment, or a full courtesy refund of a renewal payment within 48 hours of that payment. Deadlines run from the payment timestamp; contact billing support. "
                 if refund_approved else "Proposed refund policy, approval pending: full first-payment refund within 7 calendar days and full renewal refund within 48 hours of payment. ")
    refund_fr = ("Demandez le remboursement intégral du premier paiement dans les 7 jours (168 heures) suivant ce paiement, ou le remboursement intégral de courtoisie d’un renouvellement dans les 48 heures suivant ce paiement. Les délais courent à partir de l’horodatage du paiement; contactez le soutien à la facturation. "
                 if refund_approved else "Politique proposée, approbation en attente : remboursement intégral du premier paiement sous 7 jours civils et du renouvellement sous 48 heures suivant le paiement. ")
    en = (identity_en + "Pro costs CAD 39 every 30 days, charged at the start of each period, and renews automatically until cancelled; this is not a calendar-month subscription. No setup fee or other non-recurring fee applies to this offer. "
          + tax_en + "Pro provides supported saved preparation drafts, review and DOCX export during verified paid access. AI features depend on provider availability. Deterministic CRS estimates require sufficient evidence, are independent of AI totals and are not official IRCC results or guarantees of eligibility, invitation or approval. Restricted official datasets are not paid benefits. Premium is unavailable for purchase. "
          "Before paying, review and correct your information or leave Checkout without purchasing. Your separate unchecked consent accepts this version and recurring payments. A retained agreement copy is emailed after payment. "
          "To stop future renewals, sign in, open Pricing and select Cancel subscription, confirm the request, or use Manage billing and cancel in the portal. Ordinary cancellation preserves access through the confirmed paid period. If signed out or unable to use these controls, contact billing support. Statutory cancellation notices and their effective dates are not conditional on support acknowledgement or use of one channel. "
          + refund_en + "Mandatory consumer rights, including any earlier termination or refund rights, prevail over this policy and ordinary period-end cancellation. Duplicate or unauthorized charges and material service failures are not limited by the courtesy windows. Refund and access consequences require individual review; no automatic blanket revocation. "
          f"Billing, cancellation and refunds: {SUPPORT}. Never send passwords, card data or immigration documents. See /terms#pro-subscription and /privacy.")
    fr = (identity_fr + "Pro coûte 39 CAD tous les 30 jours, facturés au début de chaque période, et se renouvelle automatiquement jusqu’à l’annulation; il ne s’agit pas d’un abonnement par mois civil. Aucun frais d’ouverture ni autre frais non périodique ne s’applique à cette offre. "
          + tax_fr + "Pro comprend les brouillons de préparation enregistrés pris en charge, leur révision et l’exportation DOCX pendant l’accès payé confirmé. L’assistance IA dépend du fournisseur. Les estimations déterministes du SCG exigent des preuves suffisantes, sont indépendantes des totaux de l’IA et ne constituent ni des résultats officiels d’IRCC ni une garantie d’admissibilité, d’invitation ou d’approbation. Les données officielles soumises à restriction ne sont pas des avantages payants. Premium n’est pas proposé à la vente. "
          "Avant de payer, vérifiez et corrigez vos renseignements ou quittez le paiement sans acheter. Votre consentement distinct, non précoché, accepte cette version et les paiements récurrents. Une copie conservable du contrat est envoyée par courriel après le paiement. "
          "Pour arrêter les renouvellements futurs, connectez-vous, ouvrez Tarification, sélectionnez Annuler l’abonnement et confirmez, ou utilisez Gérer la facturation puis annulez dans le portail. L’annulation ordinaire conserve l’accès jusqu’à la fin de la période payée confirmée. Sans connexion ou si ces commandes sont inaccessibles, contactez le soutien à la facturation. Un avis d’annulation prévu par la loi et sa date d’effet ne dépendent pas d’un accusé de réception du soutien ni d’un canal unique. "
          + refund_fr + "Les droits impératifs des consommateurs, y compris tout droit de résiliation ou de remboursement anticipé, prévalent sur cette politique et sur l’annulation ordinaire en fin de période. Les paiements en double ou non autorisés et les défaillances importantes ne sont pas limités par ces délais de courtoisie. Le remboursement et ses effets sur l’accès exigent un examen individuel; aucun retrait automatique systématique. "
          f"Facturation, annulation et remboursement : {SUPPORT}. Ne transmettez jamais de mot de passe, de données de carte ou de documents d’immigration. Consultez /terms#pro-subscription et /privacy.")
    return {"version": VERSION, "status": "approved_for_configured_pilot" if approved else "legal_review_required",
            "approved": approved, "seller": seller, "address": address, "phone": phone,
            "seller_structure": "individual", "tax_behavior": tax, "support": SUPPORT,
            "refund_policy_version": "courtesy-7d-48h-v1" if refund_approved else None,
            "tax_collection_mode": tax_mode, "offer": dict(OFFER), "en": en, "fr": fr}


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
                           "address": contract["address"], "phone": contract["phone"], "refund_policy_version": contract["refund_policy_version"], "tax_behavior": contract["tax_behavior"], "tax_collection_mode": contract["tax_collection_mode"]}, sort_keys=True, ensure_ascii=False)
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


def consent_details(db, user_id, *, acceptance_id=None):
    """Payment emails require the owned acceptance bound by provider metadata.

    Without an explicit binding this returns language only, never an unrelated
    latest agreement. Legacy subscriptions retain management access.
    """
    from app.models.disclosure_acceptance_model import DisclosureAcceptance
    query = db.query(DisclosureAcceptance).filter_by(user_id=user_id,
        disclosure_type=DISCLOSURE_TYPE, acceptance_scope="billing")
    if acceptance_id is not None:
        if not re.fullmatch(r"[1-9][0-9]{0,18}", str(acceptance_id)):
            raise ValueError("Invalid agreement reference")
        row = query.filter_by(id=int(acceptance_id)).first()
        if not row:
            raise ValueError("Owned agreement unavailable")
    else:
        row = query.order_by(DisclosureAcceptance.id.desc()).first()
    if not row:
        return {"language": "en"}
    try:
        value = json.loads(row.accepted_text_snapshot)
        language = value.get("language", "en")
        if language not in {"en", "fr"}:
            raise ValueError("Invalid agreement language")
        if acceptance_id is None:
            return {"language": language}
        if value.get("version") != row.disclosure_version or not isinstance(value.get("text"), str):
            raise ValueError("Invalid agreement snapshot")
        # Identity, offer and policy are in the retained text; also preserve
        # explicit identity fields for older accepted snapshot formats.
        identity = (f"Vendeur : {value.get('seller', '')} — {value.get('address', '')}."
                    if language == "fr" else f"Seller: {value.get('seller', '')} — {value.get('address', '')}.")
        accepted = row.accepted_at.isoformat() if row.accepted_at else ""
        agreement = identity + "\n" + value["text"] + "\n" + (
            "Accepté le : " if language == "fr" else "Accepted at: ") + accepted
        return {"language": language, "agreement": agreement, "version": row.disclosure_version}
    except (ValueError, TypeError, AttributeError):
        if acceptance_id is not None:
            raise ValueError("Invalid retained agreement") from None
        return {"language": "en"}


def reference(value):
    return hashlib.sha256(str(value).encode()).hexdigest()[:16]



def idempotency_key(prefix, *identity):
    return prefix + "-" + hashlib.sha256(json.dumps(identity, default=str, ensure_ascii=True).encode()).hexdigest()
