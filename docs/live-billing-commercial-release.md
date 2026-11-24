# Individual Pro commercial release — owner checkpoint

Base: production `945ef3bdca8e1f0abd7fc388afbfda049d3224c2`.
Billing-only branch: `codex/nov24-commercial-billing`. No official-resource patch,
snapshot, refresh job, migration, automatic tax registration or payment activation.
All instructions below describe future authorized actions, not completed operations.

## One consolidated owner decision

Complete a private copy of `live-billing-owner-approval.example.json` outside Git.
Empty fields and false approvals intentionally prevent live resource setup.
Do not put keys, identity documents or tax numbers into this file or chat.

1. Verify personal legal name, lawful business/service address and contact phone.
   Seller is an individual operating NorthBridgeAI in Montréal, Québec; no separate
   corporation and no NEQ issued. Do not claim incorporation or invent registration.
2. Record the actual beginning-of-activities date, filing evidence, deadline and
   business-name/French-name compliance basis. Québec's registrar says an individual
   using a name omitting their first and last names must file within 60 days of
   beginning activities. No NEQ software gate is imposed. Beta age and zero sales
   do not prove the legal start date. Resolve Montréal permits based on the actual
   activity/address, without publishing a private address unnecessarily.
3. Confirm no existing GST/HST or QST registration and lawful small-supplier
   eligibility for the actual markets, including relevant worldwide taxable and
   zero-rated supplies and associates. No sales in this app is insufficient proof.
   Revenu Québec distinguishes one calendar quarter and four preceding quarters;
   timing of loss of status also requires review. The proposed unregistered mode
   collects no tax, but never calls this software inherently tax-exempt.
4. Approve CAD 39 every 30 days, recurring, beginning-of-period payment, no setup or
   other non-recurring fee, no trial/discount/quantity changes, Premium unavailable.
   Choose inclusive or exclusive Price behavior explicitly for consistency, even
   while the approved unregistered mode collects no tax. Confirm customer markets.
5. Approve or replace the **proposed** full first-payment refund within seven
   calendar days and full renewal courtesy refund within 48 hours of payment.
   This implementation's windows run from the payment timestamp (seven days as
   168 elapsed hours, 48 elapsed hours); no automatic refund execution. Approve
   this interpretation expressly or change the copy/version before launch.
   Mandatory termination/refund rights prevail. Ordinary cancellation stops future
   renewals and preserves confirmed period access; support acknowledgement does
   not determine the effective time of a statutory notice. No blanket access
   revocation is invented. The proposed policy is not owner-approved by this commit.
6. Approve complete EN/FR text under `pro-30d-v2`, customer language/contract process,
   named billing@northbridgeia.com operator and backup, sender/reply-to and delivery.
   Separately authorize the exact billing-only deployment and live resource setup.
   A genuine pilot charge and public Checkout each require further explicit approval.

Official references reviewed November 24, 2026:

- [Québec individual registration and 60-day filing rule](https://www.quebec.ca/entreprises-et-travailleurs-autonomes/demarrer-entreprise/immatriculer-constituer-entreprise/immatriculer-constituer-entreprise-formes-juridiques/personne-physique-entreprise-individuelle)
- [Québec business-name rules](https://www.quebec.ca/entreprises-et-travailleurs-autonomes/demarrer-entreprise/choisir-nom-entreprise/regles)
- [Small suppliers — Revenu Québec](https://www.revenuquebec.ca/en/businesses/consumption-taxes/gsthst-and-qst/registering-for-the-gst-and-qst/small-suppliers/)
- [CRA small-supplier guidance](https://www.canada.ca/fr/agence-revenu/services/formulaires-publications/publications/2-2/petits-fournisseurs.html)
- [Distance-contract content and delivery](https://www.opc.gouv.qc.ca/commercant/pratique-commerce/contrats-distance/contenu/)
- [Pre-contract disclosures](https://www.opc.gouv.qc.ca/commercant/pratique-commerce/contrats-distance/renseignement-avant-contrat)
- [Distance-contract cancellation](https://www.opc.gouv.qc.ca/commercant/pratique-commerce/contrats-distance/annulation/)

The software is not a legal/tax opinion. Québec's retained written-contract
requirements include purchaser and seller details and timely delivery; review the
complete rendered acceptance and emailed contract before approving sale. Broader
French-language requirements and other customer jurisdictions are owner review
items, not waived by an English language selection.

## Billing implementation

`pro_billing_contract.terms()` is the authoritative EN/FR recurring disclosure and
returns the configured personal seller, address, phone, tax mode and version.
Checkout requires verified seller, registration review, tax review and explicitly
approved refund policy in addition to existing commercial-version/sales-scope gates.
It never tests for or invents an NEQ. Existing subscriptions keep cancellation and
portal access independently of the new-purchase gates.

Server-generated acceptance snapshots remain immutable and ownership-scoped.
Subscription metadata carries `acceptance_id` and `terms_version`. Payment email
retrieves that exact owned acceptance through the transaction's verified subscription,
not the latest user agreement. It includes accepted seller/address/text/version/date,
invoice purchaser name/address, amount and payment timestamp plus confirmed period
end and receipt link. Required Checkout billing address supports the retained copy.
The existing email status/sent-at fields retain retry and duplicate-send protection;
delivery failures are operational blockers, not successful agreement delivery.
Historical unversioned subscriptions receive ordinary receipts without substituting
a new agreement. A missing v2 reference or foreign invoice blocks that email.

The public URL is `/terms?billing_terms=pro-30d-v2#pro-subscription`. A requested
unknown version displays unavailable rather than silently substituting current terms;
accepted full snapshots remain in the user's email and database. Print/save is exposed.
Premium has no purchase button or offered price; existing Premium entitlement behavior
is preserved. Deterministic CRS remains evidence-based and separate from AI totals.

## Read-only revenue monitoring

Authenticated administrator only: `GET /billing/admin/revenue-monitoring`.
Uses existing `billing_transactions`, `billing_review_events` and users. No migration,
network calls, automatic tax setting changes or entitlement writes.

- CAD gross collected before fees/refunds, potentially including tax.
- Montréal calendar-quarter totals, current plus previous three quarters, and four
  completed quarters shown separately; no annualized revenue assumption.
- `PRO_REVENUE_WARNING_CAD=20000,25000,28000` controls warnings for each window.
- Shared invoice/payment/session identities are deduplicated; unsupported currencies,
  missing dates and invalid values are reported. Gross warnings are never reduced by
  refunds. Refund events carry cumulative charge totals and are deduplicated per
  matched transaction, not added once per webhook. Unmatched items remain visible.
- Failure reporting describes current past-due/unpaid/incomplete accounts and available
  failed ledger rows, **not** a complete history of failed Stripe attempts. Use existing
  GET-only provider reconciliation for provider truth.
- These are NorthBridgeAI cash records, **not** the owner's statutory small-supplier
  calculation (other activities, associates, consideration due, exclusions and timing).

No scheduler is installed. Name an operator/backup to review after each pilot event,
every 15 minutes for the first hour, hourly on day one and daily thereafter. Threshold
warnings require a human tax review; they do not automatically register or collect tax.

## Executable Stripe preparation

From the candidate's `backend` directory, offline and without credentials:

```powershell
python -m app.services.live_billing_setup --tax-behavior exclusive
```

Use `inclusive` only if that choice is approved. Output has no secret and makes no
network request. The script targets only `acct_1TBhuaQs9evFSeXH`, an individual live
merchant, existing Pro Product `prod_UTyGsfJo7qcmbi`, API `2026-02-25.clover`.
It never creates Products, Checkout sessions, charges or tax registrations.

After authorized secure process injection, GET-only inspection is:

```powershell
python -m app.services.live_billing_setup --inspect --tax-behavior exclusive
```

**Do not run the following apply command before explicit configuration authorization.**
Example placeholders are paths to private owner-reviewed files, not credentials:

```powershell
python -m app.services.live_billing_setup --apply --approval-file C:\PRIVATE\approved-billing.json --journal C:\PRIVATE\billing-setup-journal.json --authorize-live-configuration acct_1TBhuaQs9evFSeXH
```

The secure process must contain the authorized `sk_live_` credential and explicit
`PAID_CHECKOUT_ENABLED=false`. This local variable is not proof of production state;
the owner-reviewed preflight must verify production separately. Windows apply stores
a newly returned webhook signing secret using user-bound DPAPI beside the journal;
never print/decrypt it into console history. Transfer through approved secure operator
tooling into Render configuration only after authorization. Reused endpoints require
their existing signing secret through secure access and actual signature validation.

Bounded live lookups reuse a single exact compatible active Price/portal and endpoint;
ambiguous matches or a conflicting endpoint at the same URL stop before creation.
New Price: CAD 3900, per_unit, licensed, day interval count 30, approved tax_behavior.
Do not edit/deactivate the old monthly Price or change Product default Price as a shortcut.
Creation uses deterministic idempotency keys and journals each created ID. Preserve
partial journals; inspect resources before retrying rather than creating duplicates.
The script does not deploy, enable Checkout, modify production env or verify signing.

Webhook: `https://northbridge-ai-2.onrender.com/billing/webhook`, snapshot API
`2026-02-25.clover`, exact events:

```text
checkout.session.completed
customer.subscription.created
customer.subscription.updated
customer.subscription.deleted
invoice.paid
invoice.payment_failed
charge.refunded
refund.created
refund.updated
refund.failed
charge.dispute.created
charge.dispute.updated
charge.dispute.closed
```

Portal permits invoice history, payment-method updates and cancellation at period end
with no proration or mandatory reason. Customer/plan/quantity changes and retention
offers are disabled. Return URL is `https://www.northbridgeia.com/pricing`.
Terms: `https://www.northbridgeia.com/terms?billing_terms=pro-30d-v2#pro-subscription`.
Privacy: `https://www.northbridgeia.com/privacy`.

Dashboard-only owner steps after authorization: verify individual legal/public support
details and statement descriptor, set the same Terms/privacy URLs for Checkout, enable
appropriate successful-payment/refund receipts, and verify sender/support routes.
Account/portal API output does not prove these Dashboard receipt and Checkout switches.
Confirm raw signed delivery to the actual endpoint; diagnostics alone grant no access.

## Staged deployment and activation

1. Complete the single owner checkpoint, record approval reference and freeze the exact
   release SHA/manifest. Preserve production deployment IDs/config and fresh verified
   encrypted backup. No migration. Exclude the unapproved official-resource worktree.
2. Separately authorize backend-first deployment of this exact billing commit, then
   frontend. Keep `PAID_CHECKOUT_ENABLED=false`, `TEST_CHECKOUT_ENABLED=false` and
   unapproved official-resource redistribution disabled. Verify health and copy.
3. After configuration authorization, inspect/reuse/create the exact resources above.
   Install their IDs and signing secret securely. Verify Terms/Privacy HTTPS, genuine
   receipt and agreement delivery, portal ownership/mode and signatures before charging.
4. Configure reviewed personal identity, phone, tax and policy:
   `PRO_COMMERCIAL_TERMS_VERSION=pro-30d-v2`, `PRO_REFUND_POLICY_VERSION=courtesy-7d-48h-v1`,
   `PRO_SELLER_IDENTITY_VERIFIED=true`, `PRO_REGISTRATION_REVIEW_CONFIRMED=true`,
   `PRO_TAX_REVIEW_CONFIRMED=true`, `PRO_TAX_COLLECTION_MODE=not_registered` only if lawful,
   approved `PRO_TAX_BEHAVIOR`, explicit Pro Product/new Price and portal IDs,
   `PRO_BILLING_PORTAL_ENABLED=true`, live endpoint signing secret, sender and support.
   These approval flags are not evidence themselves: retain the real owner decision.
5. Genuine consenting purchase requires a separate charge authorization. Use default
   `PRO_CHECKOUT_AUDIENCE=pilot` with one approved individual `PRO_PILOT_USER_ID`.
   Enable paid Checkout only for that authorized pilot after prepayment gates pass.
   Never use 4242 or fabricated transactions in live mode. Verify paid invoice, signed
   event handling, ledger, Pro entitlement, complete agreement/receipt and cancellation.
6. Public individual Checkout requires successful pilot evidence and explicit owner
   approval to change the sales scope. Premium remains unavailable. Monitor signing,
   pending deliveries, reconciliation, duplicate invoices, email failures and warnings.

## Rollback

Disable new paid Checkout immediately on critical billing/ownership/signing failures.
Keep valid webhook/portal processing, existing Price mapping and accepted agreements
for any real paid subscription. Do not blindly restore previous empty configuration,
delete provider resources, restore the production database, rewrite user plans, refund
or cancel subscriptions automatically. Journal and reconcile partial setup. If no
payments or sessions exist, individually review whether unused newly created resources
should be archived under separate authorization. Use a compatible application rollback
or forward fix; never roll back to pre-CRS-format `ed74f77` blindly.
