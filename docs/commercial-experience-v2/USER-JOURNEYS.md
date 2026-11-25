# User journeys

Baseline: `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d`. Branch: `codex/commercial-experience-v2`. Discovery date: 2026-11-24.

This is a specification, not an implemented redesign. Production public pages were inspected without signing in or submitting data. Signed-in evidence uses isolated local synthetic accounts, English Free and French Pro fixtures. No production customer records, deployments, billing settings or official-resource activation were changed.

## New individual user

```mermaid
flowchart TD
  Landing[Public EN/FR landing] --> Auth[Register / login]
  Auth --> Consent[Required disclosures]
  Consent --> Profile[Required profile fields]
  Profile --> Overview[Overview and selected owned case]
  Overview --> Gap[Explain evidence missing or not confirmed]
  Gap --> Evidence[Language / education / experience inputs]
  Evidence --> Assess[Deterministic estimate or evidence withholding]
  Assess --> Prepare[Save preparation / forms / documents]
  Prepare --> Return[Resume exact case and saved work]
```

Current onboarding collects profile fields; completion does not mean ready to apply. Keep disclosure acceptance and email-verification requirements for protected actions. Route guard changes must not trap returning users in onboarding or erase their intended deep link. Overview should explain one recorded next action, not present a fabricated eligibility dashboard.

## Returning user and household

Login restores owned case, saved preparation and evidence state. The user can switch case, inspect household participation, then resume Forms or a draft. Show case context and revision before edits; invalidate case-dependent outputs after a switch. Saving forms and saving a generated draft are different actions; expose their relationship and last recorded save without asserting IRCC submission readiness. Cancellation of an edit must not silently change selected case.

## Assessment to preparation

Profile → selected dated language evidence → Assess My Options. If missing/ambiguous: display withheld with exact gaps and links to edit. If sufficient: show deterministic estimate with ruleset/effective date and official IRCC verification link. Strategy/program/NOC/PNP references remain informational and provenance-aware. Scenario route remains honest about unreleased preparation; do not unlock a retained legacy algorithm. AI can explain facts and draft text, not override a withheld score.

## Career and education

Occupation/NOC context → career suggestions → province jobs → save job → preparation reference. Job Bank availability is separate from a zero-result search. Schools/DLI and test-centre discovery live under Language & Education and Resource Centre with canonical tab links. Preserve source timestamps, unknown eligibility and incomplete history. Citizenship and language practice remain reachable without presenting practice performance as immigration evidence.

## Free to Pro and account support

Free user encounters a specific paid operation → sees why it is restricted and which saved work remains accessible → pricing displays CAD $39 every 30 days with automatic renewal and truthful disabled-purchase messaging. Premium stays unavailable for purchase; no functioning Premium upgrade CTA. Existing paid users retain plan management/cancellation access. This specification does not enable Checkout or validate a live pilot.

After a feature error, retain safe inputs, explain unavailable versus locked, provide retry or BetaFeedback with sanitized context. Existing guide and feedback are reused rather than creating a second support system. Billing mailbox ownership and commercial approvals are outside this architecture phase.

## Locale, mobile and account switching

EN/FR switch preserves route, hash, case and task. Mobile groups provide the same features as desktop; French wrapping must not hide controls. Logout clears token, case and verification caches; switching to Account B cannot reuse A's profile, draft, AI context or paid access. Back navigation and direct old links must behave as before. Test-only local plan controls in screenshots are not proposed customer journeys.

## Current friction with evidence

- Navigation exposes 22 ordinary destinations, several strategy anchors, making task choice expensive (Layout.jsx and navigation screenshots).
- Overview offers resource availability as the next step with language evidence “Not confirmed” (local EN dashboard); prioritize a missing-evidence explanation only when ownership/state are known.
- Multiple Upgrade entry points compete with case preparation while public payments are disabled (desktop dashboard). Keep a clear account entry and contextual restrictions; do not silently remove pricing.
- Mixed workspace display typography and fragmented wording make the same records feel like separate products (CSS and captures).
- Simulator unavailable and source-limited states are intentional containment, not authorization to expose unsupported results.

No new production signed-in acceptance claim is made. These journeys specify future implementation and preserve earlier accepted workflows.
