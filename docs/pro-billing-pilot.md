# Preparation-only Pro pilot — local release candidate

No live activation, migration, scheduler or infrastructure. Legal/tax review pending.
Offer pro-30d-v1: CAD 39, cad/3900, day/30, quantity1, licensed/per_unit. Exactly
one approved Price ID, no inline fallback/trial/promotions/adjustable quantity.
Leave the existing calendar-month Price untouched. No Premium sale.

## Fail-closed configuration
PAID_CHECKOUT_ENABLED remains false until separate authorization. PRO_PILOT_USER_ID
must name one consenting existing individual account; no role/domain inference.
PRO_COMMERCIAL_TERMS_VERSION must match pro-30d-v1 only after legal approval;
PRO_SELLER_LEGAL_NAME/PRO_SELLER_ADDRESS and PRO_TAX_BEHAVIOR inclusive/exclusive
require owner review. PRO_TAX_COLLECTION_MODE must explicitly be automatic or
not_registered after an accountant's decision. The latter is not an exemption
claim/default. Configure tax registrations before automatic collection.
Current proposed refund wording is not a final legal contract.

Use STRIPE_PRICE_INDIVIDUAL_PRO and the approved STRIPE_PRODUCT_INDIVIDUAL_PRO.
Validate full current Price attributes and mode, not just its ID. Customer and
Checkout creation use stable idempotency keys. An existing disclosure acceptance
stores canonical EN/FR offer/Price/seller/tax/version under billing-only scope;
no new Free-user global requirement. User locking serializes a one-hour purchase
intent. Expired attempts must expire before new/different terms can be reserved.
Acceptance text is never edited. No customer/provider error grants entitlement.

## External configuration — separate approval required
Create one live 30-day Price and one snapshot webhook at
https://northbridge-ai-2.onrender.com/billing/webhook. Event API version is
2026-02-25.clover, matching stripe14.4.1, subject to real TEST delivery proof.
Use exactly pro_billing_contract.WEBHOOK_EVENTS. Thin payloads are unsupported.
Set the endpoint-specific STRIPE_WEBHOOK_SECRET in backend secret storage only.
For approved rotation, a previous secret is accepted only until explicit UTC epoch
STRIPE_WEBHOOK_SECRET_PREVIOUS_EXPIRES_AT, at most24h ahead. Verify new deliveries,
then remove both previous secret/expiry. Never disable signature/time verification
for replay; use provider resend with a fresh signature.

Dedicated portal configuration: payment-method management and invoice history ON;
cancellation at_period_end/no proration; plan/quantity/customer identity changes,
pauses and retention offers OFF. Explicit STRIPE_BILLING_PORTAL_CONFIGURATION_ID,
PRO_BILLING_PORTAL_ENABLED false until authorized, fixed return
https://www.northbridgeia.com/pricing. Preserve management/cancel/webhooks when
new Checkout is later disabled. TEST mode requires disposable local DB/origin.

## Financial audit and access policy
Proposed seven-calendar-day first-payment refund; proposed48h renewal courtesy
window. Mandatory rights/duplicate or unauthorized payments/material failures
remain separately protected. Owner/legal approval is required before charging.
Pending/failed/partial/full/historical refunds and disputes are audited. No event
blanket-revokes or grants access. Refund amounts are current cumulative charge
totals, not summable event deltas; dispute audit refunded_amount0 means N/A.
Current provider state wins over out-of-order notifications; financial identity
and owned local transaction must match, otherwise unmatched human review.

Partial refund retains verified access by default. A full current-period refund
requires an approved human financial/access decision; cancel the correct provider
subscription only if separately authorized/required, then verify Free state from
current provider evidence. Historical refund never automatically cancels a later
paid period. Disputes require immediate operator review, actual Stripe deadline,
evidence preservation and approved response; no speculative account suspension.
Maintain restricted case journal: actor/UTC/reason/approval/provider-audit references,
notification and verified result. No direct User.plan repair or audit deletion.

Cancellation stops renewal but preserves the confirmed paid period. Expired,
past_due/unpaid/incomplete/paused/unverifiable subscriptions fail closed under
existing entitlement logic. Restoration requires current owned paid invoice,
valid approved Price/subscription and future period; Forms/Documents/Free data
remain preserved. Send refund status only after authorized operator review;
bank timing/access effects must not be invented.

## Support and daily reconciliation
Public contact billing@northbridgeia.com, including signed-out Terms, receipts,
failures/cancellation. Assign named primary/backup operator; verify inbound and
outbound delivery, spam/MFA/access controls under separate communication approval.
Proposed acknowledgement target1business day; urgent payment/dispute alerts need
staffed escalation. Never request passwords/card data/immigration documents.

No scheduler. Run the GET-only CLI daily during staffed pilot and after each
material event or delivery alert. Supply explicit environment, expected DB and
configured pilot ID. No .env loading. Production requires exact approved host via
PRO_RECONCILIATION_DATABASE_HOST and --ack-production-read-only; transaction is
forced READ ONLY, with bounded queries/provider pagination. Never pass secrets in
arguments. Compare customer/subscription/Price ownership, paid invoices/local
ledger, periods/cancel flags/entitlements, refunds/disputes and webhook delivery.
Counts/hashed references only; nonzero mismatch exit. The old admin local summary
explicitly is not provider reconciliation. No repair/financial/email actions.

Pause NEW Checkout on material mismatch, preserve management/webhooks, investigate
and use supported owner-approved replay/correction. No automatic database repair.

## Legal/tax and release gates
Approve seller identity/address/contact, jurisdiction-specific Ontario/Quebec
consumer protections/French contract, GST/HST/QST/PST registration and totals,
explicit renewal consent, permanent agreement copy, cancellation/refund/access
policy, support staffing and privacy/retention. Proposed7day/48h windows never
replace statutory rights. Do not sell numerical CRS/restricted datasets/eligibility
or outcome predictions as active benefits. Only one existing pilot user.

Require real Stripe TEST hosted Checkout and signed delivery; replay/concurrency/
out-of-order/failure-recovery/cancel-expiry/refund-dispute/ownership tests; PostgreSQL
transaction checks; EN/FR/mobile pricing/support; frontend contracts/lint/build,
full browser suite, launch smoke and diff check. Dedicated test credentials and
synthetic data only; email/AI/storage side effects disabled. Record counts and
cleanup of newly created test resources; no live charges.

Rollback after separately authorized activation: disable NEW Checkout first.
Preserve valid entitlements, customer management and webhook processing. Expire
only new unpaid sessions if authorized. Roll back only to a Price/agreement/
subscription-compatible release; no destructive restore/downgrade/automatic refund.


## Observed TEST configuration requirements

The dedicated test key was verified test-mode before any synthetic resource write.
Hosted Checkout currently refuses mandatory terms consent because no Terms-of-
Service URL is configured in its sandbox public details. Do not remove consent or
change settings shared with live mode. An isolated, preconfigured sandbox/operator
setup is required before hosted-payment/signed-lifecycle acceptance can finish.
Failed-attempt TEST customers were deleted and prices/products archived.

A real TEST portal session passed through the owned application route. Stripe
requires two cancellation-reason options when that configuration block is supplied,
even with collection OFF: use options [other, too_expensive], enabled false.
The synthetic portal customer was deleted. Stripe retained the first/default TEST
portal configuration as active; no replacement was created solely to evade that
restriction. It is livemode=false and is not a live configuration or application
activation. No subscription or charge was created by the portal test.
