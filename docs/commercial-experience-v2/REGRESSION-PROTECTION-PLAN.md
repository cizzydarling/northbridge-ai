# Regression protection plan

Baseline: `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d`. Branch: `codex/commercial-experience-v2`. Discovery date: 2026-11-24.

This is a specification, not an implemented redesign. Production public pages were inspected without signing in or submitting data. Signed-in evidence uses isolated local synthetic accounts, English Free and French Pro fixtures. No production customer records, deployments, billing settings or official-resource activation were changed.

## Baseline and branch protection

Architecture branch starts exactly at production d7fb60d. Keep unapproved official-resource edits on their original branch/worktree, commercial billing worktree and operator gate correction unchanged. This package contains documentation/evidence only; no migration, resource import, Stripe change or application rewrite. No push or deployment authorized in this phase.

Capture uses the existing local e2e server on loopback with an isolated synthetic SQLite database; it cannot establish PostgreSQL production parity. Existing fixtures block unexpected external requests. Local test plan controls and official data are synthetic. Do not use screenshots to claim a real provider/paid/official integration passed.

## Change-to-check matrix for the proposed sprint

| Change | Required targeted checks | Preserve |
| --- | --- | --- |
| Navigation/registry | All 39 route declarations; 23 menu targets; hashes/queries, reload/back/deep links, EN/FR desktop/mobile, admin role | Existing public URLs, return targets, legal pages, route guards |
| Next-action/overview | Normalizer unit states, no record vs failed read, known missing/review evidence, saved forms/drafts, case change | No fake scores/progress, no use of unreachable legacy journey logic |
| Context read adapter | Delayed A response after B login; case activate/archive; token epoch; failed refresh; logout; request count | EntitlementStore verification tickets, server ownership and mutation revisions |
| Commercial copy | Pricing CAD39/day30, renewal, Premium unavailable, disabled Checkout, existing cancellation | No Stripe resource or consent-version changes |
| Shared primitives | Keyboard, labels, focus trap/restore, reduced motion, forced colors, contrast, long French, 200% zoom | Current accessibility features and feedback/guide reachability |
| Preparation changes later | Owned uploads/downloads/deletion, Free own-generated deletion, paid editing/duplication/generation/export, concurrent saves | Document ownership and storage locators; existing retention rules |

## Backend suites by invariant (future code changes)

- Auth/session: test_launch_security, test_password_reset_sessions, test_profile_launch_flow, test_soft_launch_isolation.
- Owned context: test_household_v1, test_sprint2_language_preparation, test_sprint2_postgres, test_sprint3_postgres.
- Deterministic CRS/evidence: test_current_crs, test_sprint2_jurisdiction_crs, test_rules_registry, test_language_phase1. Do not change rules as part of UX work.
- AI/containment: test_chat_contract, test_chat_targeted, test_p1_uat_hotfix, test_content_containment, test_computation_context.
- Documents/storage: test_documents_sprint1, test_s3_readiness_storage, ownership regressions above.
- Commercial gates: test_billing_entitlements, test_public_checkout_scope, test_commercial_billing_release, test_pro_billing_contract. No repeat of completed real sandbox acceptance unless relevant code changes invalidate it.
- Sources: test_official_resources, test_official_resource_snapshots, recovery/shortlist tests. Keep data activation disabled; no import to prove rendering.

Use actual test selectors from inventory and inspect each changed surface before choosing the minimum run. Run frontend lint/build and existing EN/FR e2e contracts when implementation begins; do not label historical 44/69/29/23 counts as new results. Full historical tests were not repeated for this docs-only package.

## Discovery evidence actually produced

Four local Playwright inspection sessions passed, 104 screenshots; 12 read-only public production screenshots. Sampled pages had no horizontal viewport overflow and all recorded semantic loading checks settled. Capture is inspection coverage, not 104 full interaction acceptance tests. No live payment, production signed-in mutation, external AI request, email delivery or storage persistence test was run. The original first capture harness failures were configuration/selector/blocked-iframe issues corrected in the capture tooling, not app defects.

## Release and rollback boundary

For a future implementation: review docs delta and code diff; immutable commit; fresh backup only if release procedure requires it; targeted local tests; explicit owner deployment authorization; controlled backend/frontend provenance. Rollback navigation/read-adapter changes without reverting billing contracts, webhook processing or valid entitlements. Never undo paid cancellation access by toggling a purchase gate. No migrations are proposed. A source/scoring/consent change requires separate review and evidence.
