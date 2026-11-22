"""Isolated Pro pilot tests. Stripe transport is synthetic; no real messages or charges."""
import copy
import hashlib
import hmac
import json
import time
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from fastapi import HTTPException
from app.models.disclosure_acceptance_model import DisclosureAcceptance
from app.models.billing_transaction_model import BillingTransaction
from app.models.user_models import User
from app.routes import billing_routes as billing
from app.routes.disclosure_routes import required_disclosure_items
from app.schemas.disclosure_schema import DisclosureAcceptanceResponse
from app.services import pro_billing_contract as contract
from app.services.billing_reconciliation_cli import validate_environment, StripeReader
from app.services.email_service import build_payment_confirmation_email, build_subscription_cancellation_email, build_billing_issue_email, build_refund_status_email
from backend.tests.test_billing_entitlements import env, headers, sync, configure_pilot, assert_no_access  # noqa: F401


@pytest.fixture
def pilot(env, monkeypatch):
    env.price = configure_pilot(env, monkeypatch)
    monkeypatch.setenv("TEST_CHECKOUT_ENABLED", "true")
    monkeypatch.setattr(billing, "require_global_disclosures_accepted", lambda *a: None)
    monkeypatch.setattr(billing.stripe.Customer, "modify", Mock())
    env.create = Mock(return_value=SimpleNamespace(id="cs_synthetic", url="https://checkout.stripe.com/synthetic", livemode=False))
    monkeypatch.setattr(billing.stripe.checkout.Session, "create", env.create)
    return env


def purchase(pilot, payload=None, user_id=1):
    return pilot.client.post("/billing/create-checkout-session", headers=headers(user_id), json=pilot.checkout_payload if payload is None else payload)


@pytest.mark.parametrize("change", [
    {"currency":"usd"}, {"unit_amount":True}, {"unit_amount":3901}, {"active":False},
    {"livemode":True}, {"type":"one_time"}, {"product":"prod_other"},
    {"recurring":{"interval":"month","interval_count":1,"usage_type":"licensed"}},
    {"recurring":{"interval":"day","interval_count":30,"usage_type":"metered"}},
    {"recurring":{"interval":"day","interval_count":30,"usage_type":"licensed","trial_period_days":7}},
    {"billing_scheme":"tiered"}, {"tax_behavior":"inclusive"}, {"id":"price_other"},
])
def test_exact_price_contract_fails_before_charge(pilot, monkeypatch, change):
    monkeypatch.setattr(billing.stripe.Price, "retrieve", Mock(return_value=pilot.price | change))
    assert purchase(pilot).status_code == 503
    pilot.create.assert_not_called()
    assert_no_access(pilot)


def test_no_inline_fallback(pilot):
    billing.STRIPE_PLAN_CONFIG["individual_pro"]["price_id"] = None
    assert purchase(pilot).status_code == 503
    pilot.create.assert_not_called()


@pytest.mark.parametrize("key,value", [("PRO_PILOT_USER_ID", ""), ("PRO_PILOT_USER_ID", "1,2"), ("PRO_PILOT_USER_ID", "2"),
    ("PRO_COMMERCIAL_TERMS_VERSION", "unreviewed"), ("PRO_SELLER_ADDRESS", ""), ("PRO_TAX_BEHAVIOR", "unspecified")])
def test_fail_closed_pilot_and_legal_gate(pilot, monkeypatch, key, value):
    monkeypatch.setenv(key, value)
    assert purchase(pilot).status_code == 403
    pilot.create.assert_not_called()


def test_other_account_denied_before_provider(pilot):
    assert purchase(pilot, user_id=2).status_code == 403
    pilot.create.assert_not_called()


@pytest.mark.parametrize("change", [{"recurring_consent":False}, {"recurring_consent":"true"}, {"terms_version":"old"}, {"language":"es"}])
def test_explicit_current_consent_required(pilot, change):
    assert purchase(pilot, pilot.checkout_payload | change).status_code == 400
    pilot.create.assert_not_called()


@pytest.mark.parametrize("language", ["en", "fr"])
def test_owned_immutable_consent_and_stable_checkout_intent(pilot, language):
    payload = pilot.checkout_payload | {"language":language}
    assert purchase(pilot, payload).status_code == 200
    first = copy.deepcopy(pilot.create.call_args.kwargs)
    assert purchase(pilot, payload).status_code == 200
    second = pilot.create.call_args.kwargs
    assert first == second
    assert first["line_items"] == [{"price":"price_pro","quantity":1}]
    assert first["mode"] == "subscription" and first["allow_promotion_codes"] is False
    assert first["consent_collection"] == {"terms_of_service":"required"}
    assert first["locale"] == language
    assert "trial_period_days" not in first["subscription_data"]
    with pilot.db() as db:
        rows = db.query(DisclosureAcceptance).all()
        assert len(rows) == 1 and rows[0].user_id == 1
        record = DisclosureAcceptanceResponse.model_validate(rows[0])
        assert record.disclosure_type == contract.DISCLOSURE_TYPE
        snapshot = json.loads(record.accepted_text_snapshot)
        assert snapshot["text"] == contract.terms()[language]
        assert snapshot["offer"] == contract.OFFER and snapshot["price_id"] == "price_pro"
        assert db.get(User,1).plan == "free"
    assert len(required_disclosure_items()) == 6
    assert contract.DISCLOSURE_TYPE not in {v["disclosure_type"] for v in required_disclosure_items()}
    from app.schemas.disclosure_schema import DisclosureAcceptanceCreate
    from pydantic import ValidationError
    with pytest.raises(ValidationError):
        DisclosureAcceptanceCreate(disclosure_type=contract.DISCLOSURE_TYPE, disclosure_version=contract.VERSION, accepted_text_snapshot="client text")


def signed(pilot, event, secret="whsec_test_local_only", age=0):
    body=json.dumps(event); stamp=int(time.time())-age
    digest=hmac.new(secret.encode(),f"{stamp}.{body}".encode(),hashlib.sha256).hexdigest()
    return pilot.client.post("/billing/webhook",content=body,headers={"stripe-signature":f"t={stamp},v1={digest}"})


def ignored_event():
    return {"id":"evt_synthetic", "type":"unsubscribed.test", "api_version":contract.API_VERSION,"livemode":False,"data":{"object":{}}}


@pytest.mark.parametrize("change", [{"livemode":True}, {"api_version":"2026-10-28.endive"}, {"api_version":None}])
def test_event_version_mode_fails_closed(pilot, change):
    assert signed(pilot, ignored_event() | change).status_code == 400


def test_signature_rotation_and_expiry(pilot, monkeypatch):
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET_PREVIOUS", "whsec_previous_synthetic")
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET_PREVIOUS_EXPIRES_AT", str(int(time.time())+120))
    assert signed(pilot,ignored_event(),secret="whsec_previous_synthetic").status_code == 200
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET_PREVIOUS_EXPIRES_AT", "0")
    assert signed(pilot,ignored_event(),secret="whsec_previous_synthetic").status_code == 400
    assert signed(pilot,ignored_event(),age=301).status_code == 400


def test_webhook_logs_never_include_payload_or_credentials(pilot, caplog):
    event=ignored_event();event["data"]["object"]={"email":"private@example.invalid","password":"must-not-log"}
    with caplog.at_level("INFO",logger=billing.logger.name):
        assert signed(pilot,event).status_code == 200
    assert "private@example.invalid" not in caplog.text and "must-not-log" not in caplog.text


def test_current_provider_state_wins_after_out_of_order_event(pilot):
    assert sync(pilot).status_code == 200
    pilot.subscription["status"]="canceled"
    event=ignored_event() | {"type":"customer.subscription.updated","data":{"object":{"id":"sub_1","customer":"cus_1","status":"active"}}}
    assert signed(pilot,event).status_code == 200
    assert_no_access(pilot)
    pilot.subscription["status"]="active"
    assert signed(pilot,event | {"id":"evt_new"}).status_code == 200
    assert pilot.client.get("/test/pro",headers=headers()).status_code == 200


def portal_setup(pilot, monkeypatch):
    monkeypatch.setenv("STRIPE_BILLING_PORTAL_CONFIGURATION_ID", "bpc_synthetic")
    monkeypatch.setattr(billing.stripe.Customer,"retrieve",Mock(return_value={"id":"cus_1","metadata":{"user_id":"1"},"livemode":False}))
    config={"id":"bpc_synthetic","livemode":False,"default_return_url":"http://localhost:5173/pricing","active":True,"features":{"subscription_cancel":{"enabled":True,"mode":"at_period_end","proration_behavior":"none"},"subscription_update":{"enabled":False},"payment_method_update":{"enabled":True},"invoice_history":{"enabled":True}}}
    monkeypatch.setattr(billing.stripe.billing_portal.Configuration,"retrieve",Mock(return_value=config))
    create=Mock(return_value=SimpleNamespace(url="https://billing.stripe.com/synthetic"))
    monkeypatch.setattr(billing.stripe.billing_portal.Session,"create",create)
    return config,create


def test_owned_portal_explicit_restricted_configuration(pilot, monkeypatch):
    _,create=portal_setup(pilot,monkeypatch)
    assert pilot.client.post("/billing/create-portal-session",headers=headers()).status_code==200
    assert create.call_args.kwargs=={"customer":"cus_1","configuration":"bpc_synthetic","return_url":"http://localhost:5173/pricing"}
    create.reset_mock()
    assert pilot.client.post("/billing/create-portal-session",headers=headers(2)).status_code==403
    create.assert_not_called()


def test_portal_plan_changes_rejected(pilot,monkeypatch):
    config,create=portal_setup(pilot,monkeypatch)
    config["features"]["subscription_update"]["enabled"]=True
    assert pilot.client.post("/billing/create-portal-session",headers=headers()).status_code==503
    create.assert_not_called()


@pytest.mark.parametrize("environment,url,name,ack", [
    ("production","postgresql://localhost/northbridgeai","northbridgeai",False),
    ("test","postgresql://production.example/northbridgeai","northbridgeai",False),
    ("test","postgresql://localhost/nbai_test?host=production.example","nbai_test",False),
    ("test","sqlite:///unknown.db","unknown.db",False),
])
def test_cli_rejects_unknown_database(monkeypatch,environment,url,name,ack):
    monkeypatch.setenv("APP_ENV","test")
    with pytest.raises(ValueError): validate_environment(environment,url,name,ack)


def test_reader_has_no_write_surface_and_redacts_mode_errors():
    with pytest.raises(ValueError,match="Provider mode mismatch"):
        StripeReader("sk_live_synthetic_never_valid",False)
    reader=StripeReader("sk_test_synthetic_never_valid",False)
    try:
        assert not hasattr(reader,"post") and not hasattr(reader,"delete")
        with pytest.raises(ValueError): reader.get("/customers/cus_1/refunds")
        with pytest.raises(ValueError): reader.get("https://attacker.invalid")
    finally: reader.close()


@pytest.mark.parametrize("language", ["en","fr"])
def test_billing_communications_are_pure_localized_templates(language):
    agreement=contract.terms()[language]
    output=build_payment_confirmation_email(customer_name="Synthetic",plan_name="NorthBridgeAI Pro",amount="CAD 39",billing_email="synthetic@example.invalid",language=language,agreement=agreement,version=contract.VERSION,renews_at="2030-01-31")
    assert agreement in output[1] and "2030-01-31" in output[1] and "billing@northbridgeia.com" in output[1]
    cancel=build_subscription_cancellation_email(customer_name=None,plan_name="Pro",billing_email="synthetic@example.invalid",access_until="2030-01-31",language=language)
    assert "2030-01-31" in cancel[1]
    failed=build_billing_issue_email(customer_name=None,plan_name="Pro",billing_email="synthetic@example.invalid",language=language)
    assert "billing@northbridgeia.com" in failed[1]
    for status in ("pending","succeeded","failed"):
        message=build_refund_status_email(status=status,amount="CAD 39",language=language)
        assert "billing@northbridgeia.com" in message[1]
    with pytest.raises(ValueError): build_refund_status_email(status="succeeded",amount="CAD 39",access_effect="revoke")



def test_read_only_reconciliation_matches_and_escalates(pilot,monkeypatch):
    from app.services.billing_reconciliation import provider_comparison
    monkeypatch.setenv("STRIPE_PRICE_INDIVIDUAL_PRO", "price_pro")
    monkeypatch.setenv("STRIPE_PRODUCT_INDIVIDUAL_PRO", pilot.price["product"])
    assert sync(pilot).status_code == 200
    class Reader:
        live=False
        failed=False
        def get(self,path,params=None):
            if path=="/customers/cus_1": return {"id":"cus_1","metadata":{"user_id":"1"}}
            rows={"/invoices":[{"id":"in_1","customer":"cus_1","subscription":"sub_1","status":"paid","amount_paid":3900,"currency":"cad"}],
                "/subscriptions":[pilot.subscription], "/charges":[],
                "/events":[{"id":"evt_failed","type":"invoice.paid","data":{"object":{"customer":"cus_1"}}}] if self.failed else [],
                "/webhook_endpoints":[{"status":"enabled","url":"https://northbridge-ai-2.onrender.com/billing/webhook","api_version":contract.API_VERSION,"enabled_events":list(contract.WEBHOOK_EVENTS)}]}
            return {"data":rows[path],"has_more":False}
    reader=Reader()
    with pilot.db() as db:
        user=db.get(User,1)
        before=(user.plan,user.subscription_status,user.subscription_current_period_end,db.query(BillingTransaction).count())
        result=provider_comparison(db,user,reader)
        assert result["pass"] and result["writes"] is False and result["paid_invoice_count"]==1
        user.plan="individual_premium";db.commit()
        mismatch=provider_comparison(db,user,reader)
        assert any(v["code"]=="subscription_entitlement" for v in mismatch["mismatches"])
        user.plan="individual_pro";db.commit()
        reader.failed=True
        result=provider_comparison(db,user,reader)
        assert not result["pass"] and result["mismatches"][0]["code"]=="webhook_delivery_pending_or_failed"
        assert (user.plan,user.subscription_status,user.subscription_current_period_end,db.query(BillingTransaction).count())==before
        assert not db.dirty and not db.new and not db.deleted
        assert "cus_1" not in json.dumps(result) and "@" not in json.dumps(result)


def test_cli_reports_failure_without_secret_values(monkeypatch,capsys):
    from app.services.billing_reconciliation_cli import main
    monkeypatch.setenv("DATABASE_URL","postgresql://username:never-output@production.invalid/northbridgeai")
    assert main(["--environment","production","--expected-database","northbridgeai","--user-id","1"])==2
    output=capsys.readouterr().out
    assert "never-output" not in output and "production.invalid" not in output
    assert json.loads(output)["writes"] is False



def test_checkout_transport_failure_is_sanitized_and_retry_uses_same_intent(pilot):
    pilot.create.side_effect=RuntimeError("sk_live_do_not_output private@example.invalid")
    response=purchase(pilot)
    assert response.status_code==503
    assert "sk_live" not in response.text and "private@example.invalid" not in response.text
    key=pilot.create.call_args.kwargs["idempotency_key"]
    pilot.create.side_effect=None
    assert purchase(pilot).status_code==200
    assert pilot.create.call_args.kwargs["idempotency_key"]==key
    assert_no_access(pilot)


def test_price_namespaces_idempotency_across_disposable_databases():
    assert contract.idempotency_key("checkout",1,1,"price_a","date") != contract.idempotency_key("checkout",1,1,"price_b","date")
    assert contract.idempotency_key("checkout",1,1,"price_a","date") != contract.idempotency_key("checkout",1,1,"price_a","later")


def test_owned_customer_verified_before_checkout(pilot,monkeypatch):
    monkeypatch.setattr(billing.stripe.Customer,"retrieve",Mock(return_value={"id":"cus_1","metadata":{"user_id":"2"},"livemode":False}))
    assert purchase(pilot).status_code==403
    pilot.create.assert_not_called()



def test_pilot_rejects_free_discounted_invoice(pilot):
    pilot.subscription["latest_invoice"]["amount_paid"]=0
    assert sync(pilot).status_code==409
    assert_no_access(pilot)


def test_public_plans_do_not_expose_pilot_identity(pilot):
    body=pilot.client.get("/billing/plans").json()
    assert "pilot_user_id" not in body and "PRO_PILOT_USER_ID" not in json.dumps(body)
    assert body["commercial_terms"]["offer"]["interval_count"]==30
    assert body["plans"][-1]["checkout_enabled"] is False



@pytest.mark.parametrize("change", [{"livemode":True},{"id":"bpc_foreign"},{"default_return_url":"https://attacker.invalid"}])
def test_portal_mode_identity_and_return_are_fixed(pilot,monkeypatch,change):
    config,create=portal_setup(pilot,monkeypatch)
    config.update(change)
    assert pilot.client.post("/billing/create-portal-session",headers=headers()).status_code==503
    create.assert_not_called()



@pytest.mark.parametrize("change", [{"id":None},{"id":"not-an-event"},{"type":[]},{"data":{"object":"invalid"}}])
def test_signed_malformed_event_is_rejected(pilot,change):
    assert signed(pilot,ignored_event() | change).status_code==400


def test_foreign_subscription_cannot_be_canceled(pilot,monkeypatch):
    with pilot.db() as db:db.get(User,1).stripe_subscription_id="sub_1";db.commit()
    pilot.subscription["customer"]="cus_2"
    modify=Mock();monkeypatch.setattr(billing.stripe.Subscription,"modify",modify)
    assert pilot.client.post("/billing/cancel-subscription",headers=headers()).status_code==403
    modify.assert_not_called()


def test_contract_and_cli_import_do_not_load_database_dotenv():
    import subprocess,sys
    from pathlib import Path
    root=Path(__file__).resolve().parents[2]
    code="import sys;sys.path.insert(0,'backend');import app.services.billing_reconciliation_cli;assert 'app.data.db' not in sys.modules;print('guard-first')"
    result=subprocess.run([sys.executable,"-c",code],cwd=root,capture_output=True,text=True,timeout=30)
    assert result.returncode==0 and result.stdout.strip()=="guard-first"
