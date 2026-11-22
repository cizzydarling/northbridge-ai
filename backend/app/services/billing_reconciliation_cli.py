"""Explicit GET-only operator comparison. No .env loading, repair, scheduler or email."""
import argparse
import json
import os
from pathlib import Path

import httpx
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.services.pro_billing_contract import API_VERSION, checkout_identity_allowed, pilot_id


def validate_environment(environment, raw_url, expected_database, acknowledge):
    url = make_url(raw_url)
    if url.query or not expected_database or url.database != expected_database:
        raise ValueError("Explicit database identity without routing overrides required")
    if environment == "test":
        from app.rules.monitor_cli import safe_local_database
        if os.getenv("APP_ENV") not in {"test", "local", "development"} or not safe_local_database(url, Path(__file__).resolve().parents[3]):
            raise ValueError("Explicit disposable local test database required")
    elif environment == "production":
        if (not acknowledge or os.getenv("APP_ENV") != "production" or url.get_backend_name() != "postgresql"
                or url.database != "northbridgeai" or url.host != os.getenv("PRO_RECONCILIATION_DATABASE_HOST")
                or not os.getenv("PRO_RECONCILIATION_DATABASE_HOST")):
            raise ValueError("Production read-only acknowledgement and exact host/database required")
    else:
        raise ValueError("Unknown environment")
    return url


class StripeReader:
    """No generic HTTP method or resource creation surface."""
    def __init__(self, key, live):
        if not key.startswith(("sk_live_", "rk_live_") if live else ("sk_test_", "rk_test_")):
            raise ValueError("Provider mode mismatch")
        self.live = live
        self.client = httpx.Client(base_url="https://api.stripe.com/v1", trust_env=False, timeout=10,
            headers={"Authorization": "Bearer " + key, "Stripe-Version": API_VERSION})
        self.calls = 0

    def get(self, path, params=None):
        import re
        if not re.fullmatch(r"/(customers|invoices|subscriptions|charges|refunds|disputes|events|webhook_endpoints)(/[A-Za-z0-9_]+)?", path):
            raise ValueError("Read resource not allowlisted")
        self.calls += 1
        if self.calls > 150:
            raise ValueError("Provider request budget exhausted")
        response = self.client.get(path, params=params)
        response.raise_for_status()
        result = response.json()
        rows = result.get("data", []) if result.get("object") == "list" else [result]
        if any(v.get("livemode") is not self.live for v in rows):
            raise ValueError("Provider object mode mismatch")
        return result

    def close(self):
        self.client.close()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--environment", choices=["test", "production"], required=True)
    parser.add_argument("--expected-database", required=True)
    parser.add_argument("--user-id", type=int, required=True)
    parser.add_argument("--ack-production-read-only", action="store_true")
    args = parser.parse_args(argv)
    try:
        url = validate_environment(args.environment, os.environ.get("DATABASE_URL", ""), args.expected_database, args.ack_production_read_only)
        audience = os.getenv("PRO_CHECKOUT_AUDIENCE", "pilot")
        if (args.user_id <= 0 or audience not in {"pilot", "individual"}
                or (audience == "pilot" and args.user_id != pilot_id())):
            raise ValueError("Account is outside the explicitly configured sales scope")
        os.environ["PYTHON_DOTENV_DISABLED"] = "1"
        reader = StripeReader(os.environ.get("STRIPE_SECRET_KEY", ""), args.environment == "production")
        engine = create_engine(url, connect_args={"sslmode": "require"} if args.environment == "production" else {})
        try:
            from app.models.user_models import User
            from app.services.billing_reconciliation import provider_comparison
            with engine.connect() as connection:
                transaction = connection.begin()
                try:
                    if url.get_backend_name() == "postgresql":
                        connection.execute(text("SET TRANSACTION READ ONLY"))
                        connection.execute(text("SET LOCAL statement_timeout = '10s'"))
                        assert connection.execute(text("SELECT current_database()")).scalar_one() == args.expected_database
                    else:
                        connection.exec_driver_sql("PRAGMA query_only = ON")
                    with Session(bind=connection, autoflush=False) as db:
                        user = db.get(User, args.user_id)
                        if user is None or not checkout_identity_allowed(user):
                            raise ValueError("Individual billing identity unavailable")
                        result = provider_comparison(db, user, reader)
                    print(json.dumps(result))
                finally:
                    transaction.rollback()
        finally:
            reader.close()
            engine.dispose()
        return 0 if result["pass"] else 1
    except Exception as error:
        # Never print exception messages: SDK/DB errors may contain credentials.
        print(json.dumps({"writes": False, "pass": False, "failure_class": type(error).__name__}))
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
