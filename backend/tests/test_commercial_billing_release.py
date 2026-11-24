"""Local billing changes only. All provider and email operations are mocked."""
import json
from datetime import datetime, timezone
from unittest.mock import Mock

import pytest

from app.models.billing_review_model import BillingReviewEvent
from app.models.billing_transaction_model import BillingTransaction
from app.models.disclosure_acceptance_model import DisclosureAcceptance
from app.models.user_models import User
from app.routes import billing_routes as billing
from app.services import live_billing_setup as setup
from app.services import pro_billing_contract as contract
from app.services.billing_revenue_monitoring import revenue_summary, warning_thresholds
from app.services.email_service import build_payment_confirmation_email
from backend.tests.test_billing_entitlements import env, headers  # noqa: F401
from backend.tests.test_pro_billing_contract import pilot, purchase  # noqa: F401

SAFE_SEND = billing._safe_send_payment_confirmation_email


@pytest.mark.parametrize("key", ["PRO_SELLER_LEGAL_NAME", "PRO_SELLER_ADDRESS", "PRO_SELLER_PHONE",
    "PRO_SELLER_IDENTITY_VERIFIED", "PRO_REGISTRATION_REVIEW_CONFIRMED", "PRO_TAX_REVIEW_CONFIRMED",
    "PRO_REFUND_POLICY_VERSION"])
def test_owner_approval_gates_fail_before_provider(pilot, monkeypatch, key):
    monkeypatch.delenv(key)
    assert purchase(pilot).status_code == 403
    pilot.create.assert_not_called()


@pytest.mark.parametrize("language", ["en", "fr"])
def test_individual_contract_and_unapproved_refund_state(pilot, monkeypatch, language):
    approved = contract.terms()
    assert approved["version"] == "pro-30d-v2" and approved["approved"]
    assert approved["seller"] in approved[language] and approved["address"] in approved[language]
    assert approved["phone"] in approved[language]
    assert "Premium" in approved[language] and "IRCC" in approved[language]
    assert "30" in approved[language] and "39" in approved[language]
    assert "Proposed" not in approved["en"] and "Politique proposée" not in approved["fr"]
    monkeypatch.delenv("PRO_REFUND_POLICY_VERSION")
    assert contract.terms()["approved"] is False
    assert contract.terms()["refund_policy_version"] is None


def test_no_neq_gate_but_registration_review_required(pilot, monkeypatch):
    monkeypatch.delenv("PRO_SELLER_NEQ", raising=False)
    assert contract.terms()["approved"]
    monkeypatch.setenv("PRO_REGISTRATION_REVIEW_CONFIRMED", "false")
    assert not contract.terms()["approved"]


def test_required_address_even_without_tax_collection(pilot):
    assert purchase(pilot).status_code == 200
    assert pilot.create.call_args.kwargs["billing_address_collection"] == "required"
    assert pilot.create.call_args.kwargs["automatic_tax"] == {"enabled": False}


@pytest.mark.parametrize("language", ["en", "fr"])
def test_immutable_owned_agreement_not_latest_or_current_environment(pilot, monkeypatch, language):
    assert purchase(pilot, pilot.checkout_payload | {"language": language}).status_code == 200
    with pilot.db() as db:
        original = db.query(DisclosureAcceptance).one()
        original_id = original.id
        db.add(DisclosureAcceptance(user_id=1, disclosure_type=contract.DISCLOSURE_TYPE,
            disclosure_version="future-version", acceptance_scope="billing", accepted_text_snapshot=json.dumps({
                "version": "future-version", "language": language, "text": "UNRELATED NEW AGREEMENT"})))
        db.commit()
        monkeypatch.setenv("PRO_SELLER_LEGAL_NAME", "Changed current seller")
        details = contract.consent_details(db, 1, acceptance_id=original_id)
        assert "Synthetic Seller" in details["agreement"]
        assert "UNRELATED NEW AGREEMENT" not in details["agreement"]
        assert "Changed current seller" not in details["agreement"]
        assert "agreement" not in contract.consent_details(db, 1)
        with pytest.raises(ValueError):
            contract.consent_details(db, 2, acceptance_id=original_id)
        output = build_payment_confirmation_email(customer_name="Synthetic", plan_name="NorthBridgeAI Pro",
            amount="CAD 39", billing_email="synthetic@example.invalid", **details)
        assert "Synthetic Seller" in output[1] and "Synthetic address" in output[1]
        assert contract.VERSION in output[1]


@pytest.mark.parametrize("reference", ["-1", "1 OR 1=1", "0", "", "9" * 30])
def test_invalid_consent_reference_rejected(pilot, reference):
    with pilot.db() as db, pytest.raises(ValueError):
        contract.consent_details(db, 1, acceptance_id=reference)


@pytest.mark.parametrize("language", ["en", "fr"])
def test_payment_email_bound_to_invoice_and_complete_owned_acceptance(pilot, monkeypatch, language):
    assert purchase(pilot, pilot.checkout_payload | {"language": language}).status_code == 200
    send = Mock(return_value=type("Result", (), {"status": "sent", "error": None, "sent": True})())
    monkeypatch.setattr(billing, "send_email", send)
    with pilot.db() as db:
        accepted = db.query(DisclosureAcceptance).one()
        pilot.subscription["metadata"].update(acceptance_id=str(accepted.id), terms_version=contract.VERSION)
        tx = BillingTransaction(user_id=1, plan="individual_pro", status="paid", amount=3900, currency="cad", customer_name="Synthetic Buyer",
            stripe_customer_id="cus_1", stripe_subscription_id="sub_1", stripe_invoice_id="in_1",
            paid_at=datetime.now(timezone.utc))
        db.add(tx)
        db.commit()
        invoice = {"id": "in_1", "customer": "cus_1", "subscription": "sub_1", "livemode": False,
                   "customer_name": "Synthetic Buyer", "customer_address": {"line1": "123 Synthetic St", "city": "Montréal", "country": "CA"}}
        monkeypatch.setattr(billing.stripe.Invoice, "retrieve", Mock(return_value=invoice))
        billing._send_payment_confirmation_email(db, user=db.get(User, 1), transaction=tx)
        body = send.call_args.kwargs["text_body"]
        for expected in ("Synthetic Seller", "Synthetic address", "Synthetic Buyer", "123 Synthetic St", contract.VERSION):
            assert expected in body
        billing._send_payment_confirmation_email(db, user=db.get(User, 1), transaction=tx)
        assert send.call_count == 1


def test_foreign_subscription_agreement_not_emailed(pilot, monkeypatch):
    send = Mock()
    monkeypatch.setattr(billing, "send_email", send)
    pilot.subscription["customer"] = "cus_2"
    with pilot.db() as db:
        tx = BillingTransaction(user_id=1, plan="individual_pro", status="paid", amount=3900, currency="cad",
            stripe_customer_id="cus_1", stripe_subscription_id="sub_1")
        db.add(tx)
        db.commit()
        with pytest.raises(ValueError):
            billing._send_payment_confirmation_email(db, user=db.get(User, 1), transaction=tx)
    send.assert_not_called()


def test_missing_v2_agreement_is_recorded_as_failed_without_entitlement_change(pilot, monkeypatch):
    # Exercise the real safe wrapper; the common fixture otherwise replaces it.
    pilot.subscription["metadata"].update(terms_version=contract.VERSION)
    monkeypatch.setattr(billing, "_send_payment_confirmation_email", Mock(side_effect=ValueError("private details")))
    with pilot.db() as db:
        tx = BillingTransaction(user_id=1, status="paid", amount=3900, currency="cad")
        db.add(tx)
        db.commit()
        SAFE_SEND(db, user=db.get(User, 1), transaction=tx)
        db.refresh(tx)
        assert tx.confirmation_email_status == "failed"
        assert "private details" not in tx.confirmation_email_error
        assert db.get(User, 1).plan == "free"


def test_revenue_windows_refund_dedup_and_no_writes(pilot):
    with pilot.db() as db:
        BillingReviewEvent.__table__.create(db.bind)
        for index, (date, amount) in enumerate([
            ("2025-11-01", 400000), ("2026-02-01", 500000), ("2026-05-01", 600000),
            ("2026-08-01", 700000), ("2026-11-01", 800000),
        ], start=1):
            db.add(BillingTransaction(id=index, user_id=1, plan="individual_pro", amount=amount, currency="cad",
                status="paid", paid_at=datetime.fromisoformat(date).replace(tzinfo=timezone.utc),
                stripe_invoice_id=f"in_{index}", stripe_payment_intent_id=f"pi_{index}"))
        db.add(BillingTransaction(user_id=1, amount=800000, currency="cad", status="paid",
            paid_at=datetime(2026, 11, 1, tzinfo=timezone.utc), stripe_session_id="cs_duplicate", stripe_payment_intent_id="pi_5"))
        db.add_all([BillingReviewEvent(provider_event_id=f"evt_{i}", event_type="refund.updated", transaction_id=5,
            refunded_amount=3900, currency="cad", status="refund_succeeded:reference") for i in (1, 2)])
        db.get(User, 1).subscription_status = "past_due"
        db.commit()
        before = db.query(BillingTransaction).count()
        report = revenue_summary(db, now=datetime(2026, 11, 24, tzinfo=timezone.utc))
        assert report["gross_collected_cents"] == 3000000
        assert report["window_gross_collected_cents"] == {"current_quarter": 800000,
            "rolling_four_quarters_including_current": 2600000, "four_completed_quarters": 2200000}
        assert report["refunds_cumulative_observed_cents"] == 3900
        assert report["data_quality"]["duplicate_payment_rows_excluded"] == 1
        assert report["current_payment_failure_account_count"] == 1
        assert {w["threshold_cents"] for w in report["warnings"]} == {2000000, 2500000}
        assert not report["statutory_small_supplier_calculation"]
        assert not db.new and not db.dirty and not db.deleted
        assert db.query(BillingTransaction).count() == before


def test_montreal_quarter_boundary_and_data_quality(pilot):
    with pilot.db() as db:
        BillingReviewEvent.__table__.create(db.bind)
        db.add_all([
            BillingTransaction(user_id=1, amount=3900, currency="cad", status="paid", paid_at=datetime(2026, 10, 1, 1, tzinfo=timezone.utc)),
            BillingTransaction(user_id=1, amount=3900, currency="usd", status="paid", paid_at=datetime(2026, 10, 2, tzinfo=timezone.utc)),
            BillingTransaction(user_id=1, amount=3900, currency="cad", status="paid"),
        ])
        db.commit()
        report = revenue_summary(db, now=datetime(2026, 11, 24, tzinfo=timezone.utc))
        assert report["quarterly_gross_collected_cents"] == {"2026-Q3": 3900}
        assert report["window_gross_collected_cents"]["current_quarter"] == 0
        assert report["data_quality"]["unsupported_currency_rows"] == 1
        assert report["data_quality"]["undated_paid_rows"] == 1


@pytest.mark.parametrize("value", ["", "NaN", "Infinity", "-1", "0", "20000.001", "abc"])
def test_warning_threshold_validation(value):
    with pytest.raises(ValueError):
        warning_thresholds(value)


def test_warning_threshold_config():
    assert warning_thresholds("28000,20000,25000,20000") == [2000000, 2500000, 2800000]


def test_revenue_admin_endpoint_denies_individuals_and_anonymous(pilot):
    assert pilot.client.get("/billing/admin/revenue-monitoring").status_code == 401
    assert pilot.client.get("/billing/admin/revenue-monitoring", headers=headers()).status_code == 403


def test_revenue_admin_response_has_no_customer_identifiers(pilot):
    with pilot.db() as db:
        BillingReviewEvent.__table__.create(db.bind)
        db.get(User, 1).role = "admin"
        db.commit()
    result = pilot.client.get("/billing/admin/revenue-monitoring", headers=headers())
    assert result.status_code == 200
    assert result.json()["writes"] is False
    assert "billing1@" not in result.text and "cus_1" not in result.text


def test_revenue_rejects_pending_mutations(pilot):
    with pilot.db() as db:
        db.get(User, 1).plan = "individual_pro"
        with pytest.raises(ValueError):
            revenue_summary(db)
        db.rollback()


def test_setup_plan_no_external_operations(capsys):
    assert setup.main([]) == 0
    plan = json.loads(capsys.readouterr().out)
    assert plan["price"]["recurring"] == {"interval": "day", "interval_count": 30, "usage_type": "licensed"}
    assert plan["price"]["unit_amount"] == 3900
    assert len(plan["webhook"]["enabled_events"]) == 13
    assert plan["api_version"] == contract.API_VERSION
    assert plan["checkout_enabled"] is False and plan["premium_for_sale"] is False
    assert contract.VERSION in plan["portal"]["business_profile"]["terms_of_service_url"]


def approved_input():
    return dict.fromkeys(setup.APPROVALS, True) | {
        "account": setup.ACCOUNT, "terms_version": contract.VERSION, "refund_policy_version": "courtesy-7d-48h-v1",
        "tax_collection_mode": "not_registered", "tax_behavior": "exclusive", "seller_legal_name": "Synthetic Seller",
        "seller_address": "Synthetic address", "seller_phone": "Synthetic phone", "operator": "Synthetic operator",
        "approval_reference": "SYNTHETIC-NOT-AN-OWNER-APPROVAL", "customer_markets": "CA"}


@pytest.mark.parametrize("key", setup.APPROVALS)
def test_setup_requires_every_owner_approval(key):
    value = approved_input()
    assert setup.validate_approval(value)["account"] == setup.ACCOUNT
    value[key] = False
    with pytest.raises(ValueError):
        setup.validate_approval(value)


def test_setup_apply_without_approval_has_no_transport(monkeypatch, capsys):
    transport = Mock()
    monkeypatch.setattr(setup, "execute", transport)
    assert setup.main(["--apply"]) == 2
    transport.assert_not_called()
    assert "details_redacted" in capsys.readouterr().out


def test_setup_reuses_exact_price_and_rejects_ambiguous_matches():
    price = setup.configuration("exclusive")["price"]
    monthly = price | {"id": "price_month", "active": True, "recurring": {"interval": "month", "interval_count": 1}}
    compatible = price | {"id": "price_day30", "active": True}
    assert setup.one_or_none([monthly, compatible], price)["id"] == "price_day30"
    assert setup.one_or_none([monthly], price) is None
    with pytest.raises(ValueError):
        setup.one_or_none([compatible, compatible | {"id": "price_duplicate"}], price)


def test_setup_inspection_reuses_resources_without_writes(monkeypatch):
    import stripe
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_live_synthetic_never_valid")
    monkeypatch.setattr(stripe.Account, "retrieve", Mock(return_value={"id": setup.ACCOUNT,
        "business_type": "individual", "charges_enabled": True}))
    monkeypatch.setattr(stripe.Product, "retrieve", Mock(return_value={"id": setup.PRODUCT, "livemode": True, "active": True}))
    plan = setup.configuration("exclusive")
    price = plan["price"] | {"id": "price_existing", "livemode": True, "active": True, "type": "recurring"}
    hook = plan["webhook"] | {"id": "we_existing", "livemode": True, "status": "enabled"}
    portal = plan["portal"] | {"id": "bpc_existing", "livemode": True, "active": True}
    for cls, row in ((stripe.Price, price), (stripe.WebhookEndpoint, hook), (stripe.billing_portal.Configuration, portal)):
        monkeypatch.setattr(cls, "list", Mock(return_value={"data": [row], "has_more": False}))
        monkeypatch.setattr(cls, "create", Mock(side_effect=AssertionError("No write allowed")))
    result = setup.execute(plan)
    assert result["price_id"] == "price_existing" and result["webhook_id"] == "we_existing"
    assert result["portal_id"] == "bpc_existing" and not result["created"]
    assert result["webhook_signing_verified"] is False
    for cls in (stripe.Price, stripe.WebhookEndpoint, stripe.billing_portal.Configuration):
        cls.create.assert_not_called()


@pytest.mark.parametrize("portal_fails", [False, True])
def test_setup_mock_creation_journals_and_never_writes_plaintext_secret(monkeypatch, tmp_path, portal_fails):
    import stripe
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_live_synthetic_never_valid")
    monkeypatch.setenv("PAID_CHECKOUT_ENABLED", "false")
    monkeypatch.setattr(stripe.Account, "retrieve", Mock(return_value={"id": setup.ACCOUNT,
        "business_type": "individual", "charges_enabled": True}))
    monkeypatch.setattr(stripe.Product, "retrieve", Mock(return_value={"id": setup.PRODUCT, "livemode": True, "active": True}))
    for cls in (stripe.Price, stripe.WebhookEndpoint, stripe.billing_portal.Configuration):
        monkeypatch.setattr(cls, "list", Mock(return_value={"data": [], "has_more": False}))
    monkeypatch.setattr(stripe.Price, "create", Mock(return_value={"id": "price_new"}))
    monkeypatch.setattr(stripe.WebhookEndpoint, "create", Mock(return_value={"id": "we_new", "secret": "whsec_synthetic_do_not_store_plaintext"}))
    monkeypatch.setattr(stripe.billing_portal.Configuration, "create", Mock(
        side_effect=RuntimeError("synthetic portal failure") if portal_fails else None, return_value={"id": "bpc_new"}))
    monkeypatch.setattr(setup, "encrypt_for_windows_user", lambda secret: "SYNTHETIC-CIPHERTEXT")
    journal = tmp_path / "journal.json"
    if portal_fails:
        with pytest.raises(RuntimeError):
            setup.execute(setup.configuration("exclusive"), apply=True, journal_path=journal)
    else:
        result = setup.execute(setup.configuration("exclusive"), apply=True, journal_path=journal)
        assert result["portal_id"] == "bpc_new"
        assert not result["checkout_activated"] and not result["webhook_signing_verified"]
    recorded = json.loads(journal.read_text(encoding="utf-8"))
    assert recorded["price_id"] == "price_new" and recorded["webhook_id"] == "we_new"
    assert recorded["signing_secret_saved_encrypted"]
    assert "whsec_" not in "".join(p.read_text(encoding="utf-8") for p in tmp_path.iterdir())
    assert stripe.WebhookEndpoint.create.call_args.kwargs["api_version"] == contract.API_VERSION
    assert set(stripe.WebhookEndpoint.create.call_args.kwargs["enabled_events"]) == contract.WEBHOOK_EVENTS
