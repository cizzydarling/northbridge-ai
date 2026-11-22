"""Only disposable loopback PostgreSQL; no production connection fallback."""
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from fastapi import HTTPException
from sqlalchemy.orm import sessionmaker
from backend.tests.test_individual_launch_postgres import pg_database_factory, pg_database, migrate  # noqa: F401
from app.models.user_models import User
from app.services.household_service import resolve_application_context
from app.routes.commercial_workspace_routes import save_inputs, SavedFacts
from app.models.self_application_model import SelfApplication

def test_crs_save_serializes_owner_and_preserves_forms(pg_database):
    engine, url = pg_database
    migrate(url)
    sessions = sessionmaker(bind=engine)
    with sessions() as db:
        user=User(email='sprint3-pg@example.invalid',password='synthetic',role='individual',plan='free')
        db.add(user); db.commit()
        user_id=user.id
        context=resolve_application_context(db,user)
        case_id=context.case.id
        db.add(SelfApplication(user_id=user_id,application_case_id=case_id,matter_type=context.case.application_type,
            intake_payload={'school_name':'Preserve synthetic Forms','unknown':{'keep':True}}))
        db.commit()
    barrier=Barrier(2)
    def save(age):
        with sessions() as db:
            user=db.get(User,user_id)
            barrier.wait(timeout=10)
            try:
                return save_inputs(case_id,SavedFacts(revision=0,facts={'age':age}),db,user)['revision']
            except HTTPException as exc:
                db.rollback()
                return exc.status_code
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(save,[30,31]))==[1,409]
    with sessions() as db:
        row=db.query(SelfApplication).filter_by(user_id=user_id,application_case_id=case_id).one()
        assert row.intake_payload['school_name']=='Preserve synthetic Forms'
        assert row.intake_payload['unknown']=={'keep':True}
        assert row.intake_payload['crs_preparation']['revision']==1


def test_owned_scenario_cas_preserves_existing_forms_and_facts(pg_database):
    from datetime import datetime, timedelta, timezone
    from copy import deepcopy
    from app.routes.commercial_workspace_routes import SavedScenarios, save_scenario_preparation
    engine, url = pg_database
    migrate(url)
    sessions = sessionmaker(bind=engine)
    with sessions() as db:
        user=User(email='scenario-pg@example.invalid',password='synthetic',role='individual',plan='individual_pro',
            subscription_status='active',subscription_current_period_end=datetime.now(timezone.utc)+timedelta(days=1))
        db.add(user); db.commit()
        user_id=user.id
        context=resolve_application_context(db,user)
        case_id=context.case.id
        preserved={'school_name':'Synthetic preserved school','unknown':{'keep':['exact',1]},
            'crs_preparation':{'revision':4,'facts':{'age':29}}}
        db.add(SelfApplication(user_id=user_id,application_case_id=case_id,matter_type=context.case.application_type,intake_payload=deepcopy(preserved)))
        db.commit()
    barrier=Barrier(2)
    def save(identifier):
        with sessions() as db:
            user=db.get(User,user_id)
            body=SavedScenarios(revision=0,items=[{'identifier':identifier,'title':'Synthetic scenario','facts':{'age':30}}])
            barrier.wait(timeout=10)
            try:
                return save_scenario_preparation(db,user,case_id,body)['revision']
            except HTTPException as exc:
                db.rollback()
                return exc.status_code
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(save,['candidate-a','candidate-b']))==[1,409]
    with sessions() as db:
        row=db.query(SelfApplication).filter_by(user_id=user_id,application_case_id=case_id).one()
        actual=deepcopy(row.intake_payload)
        scenarios=actual['crs_preparation'].pop('scenario_preparation')
        assert actual==preserved
        assert scenarios['revision']==1 and len(scenarios['items'])==1
        assert scenarios['items'][0]['score'] is None
        expected=deepcopy(scenarios)
        # A later Free preparation save uses its independent revision and cannot
        # erase the new protected scenario namespace.
        save_inputs(case_id,SavedFacts(revision=4,facts={'age':31}),db,db.get(User,user_id))
        db.refresh(row)
        assert row.intake_payload['crs_preparation']['scenario_preparation']==expected
        assert row.intake_payload['crs_preparation']['revision']==5



def test_pilot_consent_serializes_one_intent_and_preserves_records(pg_database, monkeypatch):
    from app.services import pro_billing_contract as contract
    from app.models.disclosure_acceptance_model import DisclosureAcceptance
    engine,url=pg_database
    migrate(url)
    sessions=sessionmaker(bind=engine)
    with sessions() as db:
        user=User(email="pilot-pg@example.invalid",password="synthetic",role="individual",plan="free")
        db.add(user);db.commit();uid=user.id
    for key,value in {"PRO_PILOT_USER_ID":str(uid),"PRO_COMMERCIAL_TERMS_VERSION":contract.VERSION,
        "PRO_SELLER_LEGAL_NAME":"Synthetic","PRO_SELLER_ADDRESS":"Synthetic","PRO_TAX_BEHAVIOR":"exclusive", "PRO_TAX_COLLECTION_MODE":"not_registered"}.items():
        monkeypatch.setenv(key,value)
    barrier=Barrier(2)
    def consent(_):
        with sessions() as db:
            user=db.get(User,uid);barrier.wait(timeout=10)
            row=contract.reserve_consent(db,user,{"language":"fr","terms_version":contract.VERSION,"recurring_consent":True},"price_synthetic")
            return row.id
    with ThreadPoolExecutor(max_workers=2) as pool:
        ids=list(pool.map(consent,range(2)))
    assert ids[0]==ids[1]
    with sessions() as db:
        assert db.query(DisclosureAcceptance).count()==1
        assert db.get(User,uid).plan=="free"
        row=db.query(DisclosureAcceptance).one()
        assert "39 CAD" in row.accepted_text_snapshot and row.acceptance_scope=="billing"


def test_financial_replay_unique_in_postgres(pg_database):
    from app.services.billing_reconciliation import record_financial_review
    from app.models.billing_review_model import BillingReviewEvent
    from app.models.billing_transaction_model import BillingTransaction
    engine,url=pg_database;migrate(url);sessions=sessionmaker(bind=engine)
    with sessions() as db:
        user=User(email="financial-pg@example.invalid",password="synthetic",role="individual",plan="free",stripe_customer_id="cus_pg")
        db.add(user);db.commit();uid=user.id
        db.add(BillingTransaction(user_id=uid,amount=3900,currency="cad",status="paid",stripe_customer_id="cus_pg",stripe_payment_intent_id="pi_pg"));db.commit()
    barrier=Barrier(2)
    def review(_):
        with sessions() as db:
            barrier.wait(timeout=10)
            record_financial_review(db,{"id":"evt_pg","type":"charge.refunded","data":{"object":{"id":"ch_pg"}}},
                retrieve_charge=lambda _: {"id":"ch_pg","customer":"cus_pg","payment_intent":"pi_pg","currency":"cad","amount_refunded":3900})
    with ThreadPoolExecutor(max_workers=2) as pool: list(pool.map(review,range(2)))
    with sessions() as db:
        assert db.query(BillingReviewEvent).count()==1
        assert db.get(User,uid).plan=="free"
        assert db.query(BillingTransaction).count()==1



def test_operator_cli_uses_read_only_postgres_transaction(pg_database,monkeypatch,capsys):
    from sqlalchemy import text
    from app.services import billing_reconciliation_cli as cli, billing_reconciliation
    engine,url=pg_database;migrate(url);sessions=sessionmaker(bind=engine)
    with sessions() as db:
        user=User(email="readonly-pilot@example.invalid",password="synthetic",role="individual",plan="free")
        db.add(user);db.commit();uid=user.id
    monkeypatch.setenv("APP_ENV","test");monkeypatch.setenv("DATABASE_URL",url.render_as_string(hide_password=False))
    monkeypatch.setenv("PRO_PILOT_USER_ID",str(uid));monkeypatch.setenv("STRIPE_SECRET_KEY","sk_test_synthetic_unused")
    class Reader:
        def __init__(self,*a):pass
        def close(self):pass
    monkeypatch.setattr(cli,"StripeReader",Reader)
    def compare(db,user,reader):
        assert user.id==uid and user.plan=="free"
        assert db.execute(text("SHOW transaction_read_only")).scalar_one()=="on"
        return {"writes":False,"pass":True,"provider_reconciliation_performed":True,"mismatches":[]}
    monkeypatch.setattr(billing_reconciliation,"provider_comparison",compare)
    assert cli.main(["--environment","test","--expected-database",url.database,"--user-id",str(uid)])==0
    assert '"writes": false' in capsys.readouterr().out
    with sessions() as db:assert db.get(User,uid).plan=="free"
