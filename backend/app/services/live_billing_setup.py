"""Offline plan by default. Explicit owner approval and apply are required for writes.

Run from backend: python -m app.services.live_billing_setup --help
No .env loading, deployment, email, charge, Checkout session or database access.
"""
import argparse
import base64
import ctypes
from ctypes import wintypes
import hashlib
import json
import os
from pathlib import Path
from datetime import datetime, timezone

from app.services.pro_billing_contract import API_VERSION, VERSION, WEBHOOK_EVENTS

ACCOUNT = "acct_1TBhuaQs9evFSeXH"
PRODUCT = "prod_UTyGsfJo7qcmbi"
ORIGIN = "https://www.northbridgeia.com"
WEBHOOK = "https://northbridge-ai-2.onrender.com/billing/webhook"


def configuration(tax_behavior):
    if tax_behavior not in {"exclusive", "inclusive"}:
        raise ValueError("Approved tax behavior required")
    return {
        "account": ACCOUNT, "api_version": API_VERSION, "terms_version": VERSION,
        "price": {"product": PRODUCT, "currency": "cad", "unit_amount": 3900,
                  "billing_scheme": "per_unit", "tax_behavior": tax_behavior,
                  "recurring": {"interval": "day", "interval_count": 30, "usage_type": "licensed"}},
        "webhook": {"url": WEBHOOK, "api_version": API_VERSION, "enabled_events": sorted(WEBHOOK_EVENTS)},
        "portal": {"default_return_url": ORIGIN + "/pricing",
                   "business_profile": {"terms_of_service_url": ORIGIN + "/terms?billing_terms=" + VERSION + "#pro-subscription",
                                        "privacy_policy_url": ORIGIN + "/privacy"},
                   "features": {"invoice_history": {"enabled": True},
                                "payment_method_update": {"enabled": True},
                                "customer_update": {"enabled": False},
                                "subscription_update": {"enabled": False},
                                "subscription_cancel": {"enabled": True, "mode": "at_period_end",
                                    "proration_behavior": "none", "cancellation_reason": {"enabled": False,
                                        "options": ["other", "too_expensive"]}}}},
        "checkout_enabled": False, "premium_for_sale": False,
    }


APPROVALS = ("seller_identity_verified", "registration_deadline_and_name_compliance_confirmed",
             "small_supplier_eligibility_and_unregistered_status_confirmed", "customer_markets_tax_reviewed",
             "refund_policy_approved", "en_fr_contract_approved", "billing_support_owned",
             "production_checkout_disabled_verified", "live_resource_configuration_authorized")


def validate_approval(value):
    if (value.get("account") != ACCOUNT or value.get("terms_version") != VERSION
            or value.get("refund_policy_version") != "courtesy-7d-48h-v1"
            or value.get("tax_collection_mode") != "not_registered"
            or any(value.get(name) is not True for name in APPROVALS)
            or any(not isinstance(value.get(name), str) or not value[name].strip()
                   for name in ("seller_legal_name", "seller_address", "seller_phone", "operator", "approval_reference", "customer_markets"))):
        raise ValueError("Complete owner approval required")
    return configuration(value.get("tax_behavior"))


def matches(actual, expected):
    if isinstance(expected, dict):
        return hasattr(actual, "get") and all(matches(actual.get(k), v) for k, v in expected.items())
    if isinstance(expected, list):
        return isinstance(actual, (list, tuple)) and sorted(actual) == sorted(expected)
    return type(actual) is type(expected) and actual == expected


def one_or_none(rows, expected, *, active_key="active"):
    found = [row for row in rows if row.get(active_key) is True and matches(row, expected)]
    if len(found) > 1:
        raise ValueError("Ambiguous compatible resources; operator review required")
    return found[0] if found else None


def pages(list_method, **params):
    result = []
    cursor = None
    for _ in range(20):
        page = list_method(limit=100, **params, **({"starting_after": cursor} if cursor else {}))
        rows = page.get("data", [])
        if not isinstance(rows, list) or any(row.get("livemode") is not True for row in rows):
            raise ValueError("Invalid live resource list")
        result.extend(rows)
        if not page.get("has_more"):
            return result
        following = rows[-1].get("id") if rows else None
        if not following or following == cursor:
            raise ValueError("Invalid resource cursor")
        cursor = following
    raise ValueError("Resource list budget exceeded")


def encrypt_for_windows_user(secret):
    if os.name != "nt":
        raise ValueError("Apply requires the approved Windows operator secret store")

    class Blob(ctypes.Structure):
        _fields_ = [("cbData", wintypes.DWORD), ("pbData", ctypes.POINTER(ctypes.c_ubyte))]

    data = secret.encode("utf-8")
    buffer = (ctypes.c_ubyte * len(data)).from_buffer_copy(data)
    source, target = Blob(len(data), buffer), Blob()
    protect = ctypes.windll.crypt32.CryptProtectData
    protect.argtypes = [ctypes.POINTER(Blob), wintypes.LPCWSTR, ctypes.c_void_p,
                        ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(Blob)]
    protect.restype = wintypes.BOOL
    if not protect(ctypes.byref(source), "NorthBridgeAI webhook", None, None, None, 1, ctypes.byref(target)):
        raise ValueError("Encrypted secret storage unavailable")
    try:
        return base64.b64encode(ctypes.string_at(target.pbData, target.cbData)).decode("ascii")
    finally:
        free = ctypes.windll.kernel32.LocalFree
        free.argtypes = [ctypes.c_void_p]
        free.restype = ctypes.c_void_p
        free(target.pbData)


def outside_repository(path):
    target = Path(path).resolve()
    root = Path(__file__).resolve().parents[3]
    if target == root or root in target.parents:
        raise ValueError("Journal and encrypted credentials must remain outside the repository")
    return target


def execute(plan, *, apply=False, journal_path=None):
    import stripe
    key = os.getenv("STRIPE_SECRET_KEY", "")
    if not key.startswith("sk_live_"):
        raise ValueError("Live secret credential required through secure process environment")
    stripe.api_key, stripe.api_version = key, API_VERSION
    account = stripe.Account.retrieve()
    if account.get("id") != ACCOUNT or account.get("business_type") != "individual" or account.get("charges_enabled") is not True:
        raise ValueError("Live individual merchant identity/readiness mismatch")
    product = stripe.Product.retrieve(PRODUCT)
    if product.get("id") != PRODUCT or product.get("livemode") is not True or product.get("active") is not True:
        raise ValueError("Expected existing live Pro product unavailable")
    prices = pages(stripe.Price.list, product=PRODUCT)
    candidates = [row for row in prices if row.get("type") == "recurring"
                  and not row.get("transform_quantity")
                  and not (row.get("recurring") or {}).get("trial_period_days")]
    price = one_or_none(candidates, plan["price"])
    endpoints = pages(stripe.WebhookEndpoint.list)
    destinations = [row for row in endpoints if row.get("url") == WEBHOOK]
    compatible = [row for row in destinations if row.get("status") == "enabled" and matches(row, plan["webhook"])]
    if destinations and (len(compatible) != 1 or len(destinations) != 1):
        raise ValueError("Existing webhook requires explicit review; do not create a duplicate")
    endpoint = compatible[0] if compatible else None
    portal = one_or_none(pages(stripe.billing_portal.Configuration.list), plan["portal"])
    journal = {"account": ACCOUNT, "terms_version": VERSION, "api_version": API_VERSION,
               "captured_at_utc": datetime.now(timezone.utc).isoformat(),
               "prior_price_ids": [row.get("id") for row in prices],
               "prior_webhook_ids": [row.get("id") for row in endpoints],
               "price_id": price.get("id") if price else None,
               "webhook_id": endpoint.get("id") if endpoint else None,
               "portal_id": portal.get("id") if portal else None, "created": [],
               "checkout_activated": False, "webhook_signing_verified": False,
               "dashboard_terms_privacy_receipts_verified": False}
    if not apply:
        return journal
    if os.getenv("PAID_CHECKOUT_ENABLED", "").lower() != "false":
        raise ValueError("Explicit Checkout-disabled operator configuration required")
    journal_file = outside_repository(journal_path)
    secret_file = journal_file.with_suffix(".webhook.dpapi.json")
    journal_file.parent.mkdir(parents=True, exist_ok=True)
    if journal_file.exists() or secret_file.exists():
        raise ValueError("Preserve existing journal; inspect prior result before retrying")
    encrypt_for_windows_user("storage-preflight")

    def save():
        journal_file.write_text(json.dumps(journal, indent=2), encoding="utf-8")

    save()
    fingerprint = hashlib.sha256(json.dumps(plan, sort_keys=True).encode()).hexdigest()
    if price is None:
        price = stripe.Price.create(**plan["price"], idempotency_key="nbai-price-" + fingerprint)
        journal["price_id"] = price["id"]
        journal["created"].append({"type": "price", "id": price["id"]})
        save()
    if endpoint is None:
        endpoint = stripe.WebhookEndpoint.create(**plan["webhook"], idempotency_key="nbai-webhook-" + fingerprint)
        journal["webhook_id"] = endpoint["id"]
        journal["created"].append({"type": "webhook", "id": endpoint["id"]})
        save()
        secret = endpoint.get("secret", "")
        if not secret.startswith("whsec_"):
            raise ValueError("New endpoint signing secret unavailable")
        # DPAPI is bound to the current Windows user. No plaintext key file or log.
        with secret_file.open("x", encoding="utf-8") as output:
            json.dump({"endpoint_id": endpoint["id"], "dpapi_user_encrypted_secret": encrypt_for_windows_user(secret)}, output)
        journal["signing_secret_saved_encrypted"] = True
        save()
    if portal is None:
        portal = stripe.billing_portal.Configuration.create(**plan["portal"], idempotency_key="nbai-portal-" + fingerprint)
        journal["portal_id"] = portal["id"]
        journal["created"].append({"type": "portal", "id": portal["id"]})
        save()
    # Creation is not acceptance. Signing, URL/email checks and controlled server
    # configuration still require their approved operator steps.
    return journal


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tax-behavior", choices=["exclusive", "inclusive"], default="exclusive")
    parser.add_argument("--inspect", action="store_true", help="Authorized GET-only live lookup")
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--approval-file")
    parser.add_argument("--journal", help="New absolute path outside repository; encrypted webhook secret saved beside it")
    parser.add_argument("--authorize-live-configuration", choices=[ACCOUNT])
    args = parser.parse_args(argv)
    try:
        if args.apply:
            if args.inspect or not args.approval_file or not args.journal or args.authorize_live_configuration != ACCOUNT:
                raise ValueError("Explicit apply, owner approval and new journal required")
            approval = json.loads(Path(args.approval_file).read_text(encoding="utf-8"))
            plan = validate_approval(approval)
        else:
            plan = configuration(args.tax_behavior)
        result = execute(plan, apply=args.apply, journal_path=args.journal) if args.apply or args.inspect else plan
        print(json.dumps(result, indent=2))
        return 0
    except Exception as error:
        # SDK failures can include headers, credentials or customer data.
        print(json.dumps({"pass": False, "failure_class": type(error).__name__, "details_redacted": True}))
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
