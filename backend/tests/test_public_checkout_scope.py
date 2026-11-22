"""Public Checkout scope uses real route guards and disposable data."""
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from sqlalchemy.engine import make_url

from app.models.disclosure_acceptance_model import DisclosureAcceptance
from app.models.user_models import User
from app.services import pro_billing_contract as contract
from app.services import billing_reconciliation, billing_reconciliation_cli as cli
from backend.tests.test_pro_billing_contract import env, pilot, purchase, headers  # noqa: F401


@pytest.fixture(autouse=True)
def default_sales_scope(monkeypatch):
    monkeypatch.delenv("PRO_CHECKOUT_AUDIENCE", raising=False)


@pytest.mark.parametrize("audience", [None, "pilot", "", "unknown", "Individual"])
def test_nonparticipant_requires_explicit_public_scope(pilot, monkeypatch, audience):
    if audience is not None:
        monkeypatch.setenv("PRO_CHECKOUT_AUDIENCE", audience)
    assert purchase(pilot, user_id=2).status_code == 403
    pilot.create.assert_not_called()


@pytest.mark.parametrize("language", ["en", "fr"])
def test_public_checkout_uses_owned_consent_and_stable_intent(pilot, monkeypatch, language):
    monkeypatch.setenv("PRO_CHECKOUT_AUDIENCE", "individual")
    monkeypatch.delenv("PRO_PILOT_USER_ID")
    from app.routes import billing_routes as billing
    monkeypatch.setattr(billing.stripe.Customer, "retrieve", Mock(return_value={
        "id": "cus_2", "metadata": {"user_id": "2"}, "livemode": False,
    }))
    payload = pilot.checkout_payload | {"language": language}
    assert pilot.client.get("/billing/me", headers=headers(2)).json()["pilot_checkout_eligible"] is True
    assert purchase(pilot, payload, user_id=2).status_code == 200
    first = pilot.create.call_args.kwargs
    assert purchase(pilot, payload, user_id=2).status_code == 200
    assert pilot.create.call_args.kwargs == first
    assert first["client_reference_id"] == "2"
    assert first["customer"] == "cus_2"
    assert first["line_items"] == [{"price": "price_pro", "quantity": 1}]
    assert first["consent_collection"] == {"terms_of_service": "required"}
    with pilot.db() as db:
        acceptance = db.query(DisclosureAcceptance).one()
        assert acceptance.user_id == 2
        assert acceptance.acceptance_scope == "billing"
        assert db.get(User, 1).plan == db.get(User, 2).plan == "free"


@pytest.mark.parametrize("role", ["agent", "admin"])
def test_public_scope_excludes_other_workspaces(pilot, monkeypatch, role):
    monkeypatch.setenv("PRO_CHECKOUT_AUDIENCE", "individual")
    with pilot.db() as db:
        db.get(User, 2).role = role
        db.commit()
    assert purchase(pilot, user_id=2).status_code == 403
    pilot.create.assert_not_called()
    assert pilot.client.get("/billing/me", headers=headers(2)).json()["pilot_checkout_eligible"] is False


def test_public_scope_retains_commercial_and_recurring_consent_guards(pilot, monkeypatch):
    monkeypatch.setenv("PRO_CHECKOUT_AUDIENCE", "individual")
    monkeypatch.setenv("PRO_COMMERCIAL_TERMS_VERSION", "unapproved")
    assert purchase(pilot, user_id=2).status_code == 403
    monkeypatch.setenv("PRO_COMMERCIAL_TERMS_VERSION", contract.VERSION)
    assert purchase(pilot, pilot.checkout_payload | {"recurring_consent": False}, user_id=2).status_code == 400
    pilot.create.assert_not_called()


@pytest.mark.parametrize("role,expected", [("individual", 0), ("agent", 2), ("admin", 2)])
def test_public_reconciliation_remains_read_only_and_individual_scoped(pilot, monkeypatch, capsys, role, expected):
    monkeypatch.setenv("PRO_CHECKOUT_AUDIENCE", "individual")
    monkeypatch.delenv("PRO_PILOT_USER_ID")
    with pilot.db() as db:
        db.get(User, 2).role = role
        db.commit()
        engine = db.get_bind()
    monkeypatch.setattr(cli, "validate_environment", lambda *args: make_url("sqlite://"))
    monkeypatch.setattr(cli, "create_engine", lambda *args, **kwargs: engine)
    monkeypatch.setattr(cli, "StripeReader", lambda *args: SimpleNamespace(close=lambda: None))
    def compare(db, user, reader):
        from sqlalchemy import text
        assert user.id == 2 and user.role == "individual"
        assert db.execute(text("PRAGMA query_only")).scalar_one() == 1
        return {"writes": False, "pass": True, "mismatches": []}
    comparison = Mock(side_effect=compare)
    monkeypatch.setattr(billing_reconciliation, "provider_comparison", comparison)
    assert cli.main(["--environment", "test", "--expected-database", "synthetic", "--user-id", "2"]) == expected
    assert '"writes": false' in capsys.readouterr().out
    assert comparison.call_count == (1 if expected == 0 else 0)


def test_route_package_keeps_named_exports_and_unknown_attributes():
    import app.routes as routes
    from app.routes import auth_routes
    assert routes.auth_routes is auth_routes
    with pytest.raises(AttributeError):
        getattr(routes, "unknown_release_route")


def test_standalone_reconciliation_imports_and_model_relationships():
    import subprocess
    import sys
    from pathlib import Path
    repository = Path(__file__).resolve().parents[2]
    code = (
        "from backend.testing.isolation import configure_environment, install_network_guard; "
        "configure_environment(); install_network_guard(); "
        "import app.services.billing_reconciliation; "
        "import app.services.billing_reconciliation_cli; "
        "from sqlalchemy.orm import configure_mappers; configure_mappers(); "
        "print('STANDALONE_RECONCILIATION_READY')"
    )
    result = subprocess.run([sys.executable, "-c", code], cwd=repository,
                            capture_output=True, text=True, timeout=30)
    assert result.returncode == 0, result.stderr
    assert "STANDALONE_RECONCILIATION_READY" in result.stdout
