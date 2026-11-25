# Sprint 3.1 validation

All tests use synthetic local data, guarded loopback browser/API destinations and the existing test isolation environment. No production or live billing acceptance was repeated.

## Verified results

| Check | Result |
|---|---|
| Reconciliation, detached assumptions, deterministic November CRS and jurisdiction tests | 70 passed |
| Relevant program/strategy/language/preparation/chat/billing regressions | 704 passed |
| Previously skipped PostgreSQL strategy JWT/ownership/entitlement test | 1 passed on a disposable local PostgreSQL 18 cluster; stopped and fixture database cleaned up |
| Backend total across these runs | 775 passed; original PostgreSQL skip resolved separately |
| Frontend contracts | 33 passed, including all 39 routes and 23 navigation targets |
| Main browser suite | 14 passed, 0 failed/skipped/flaky |
| Final duty/description and unavailable-profile boundary | 1 passed, 0 failed/skipped; separate focused run against the final rebuilt frontend |
| Lint and production build | Passed; Playwright starts preview only after `npm run build` succeeds |

Coverage includes EN/FR at 390/1440 widths, full-size captures, keyboard skip-to-content, source-detail keyboard expansion, source-filter discovery, classification caveats, actual-versus-hypothetical isolation, unchanged profile/declarations, concurrent revision edits, case/account switching, logout during a pending calculation, overlapping calculations, entitlement transitions and preserved release gates. The old incomplete/complete CRS browser fixtures also passed independently of the new presentation.

The initial browser attempt recorded two timeouts using `getByLabel` on a wrapped select label and was interrupted after diagnosis. The browser's computed combobox name was already correct. Role/name queries and explicit EN/FR labels resolve the matching ambiguity; the complete corrected 14-case run passed. This was not a data-import or rule-engine failure.

Final visual review also separated generic job descriptions from recorded actual duties, and kept unavailable profile data distinct from missing evidence. The final focused boundary case tests those conditions. Browser results are sanitized to status, duration and case names; no process environment, credentials or request headers are published in this package.

## Request counts

35 dashboard samples: exactly **8 requests** each, one profile read each. Assessment entry: **6 requests**. These preserve Sprint 3's counts. Ordinary tab navigation introduces zero context reads before explicit sub-actions.

Local dashboard median readiness: 1,033 ms; lower empirical p95: 1,085 ms, using index floor(0.95 × (n−1)). Assessment sample: 1,030 ms. These include the network-idle wait and are local synthetic measurements, not production latency claims. Initial counts are separate from explicit calculation requests. The new declaration-revision reread adds one request only when calculating, justified by the concurrent-edit stale-result test.

## Reproduction

```text
.venv\Scripts\python.exe -m pytest backend/tests/test_assessment_reconciliation.py backend/tests/test_assessment_scenarios.py backend/tests/test_current_crs.py backend/tests/test_sprint2_jurisdiction_crs.py -q -rs
.venv\Scripts\python.exe -m pytest backend/tests/test_program_intelligence.py backend/tests/test_simulation_authorization.py backend/tests/test_sprint2_language_preparation.py backend/tests/test_strategy_performance.py backend/tests/test_strategy_request_security.py backend/tests/test_chat_contract.py backend/tests/test_billing_entitlements.py -q -rs
npm test
npm run lint
```

Browser selection: `commercial-intelligence.spec.js`, relevant invalidation/concurrency/paid-fixture/request-count cases from `assessment-workspace.spec.js`, both `p0-crs-recovery.spec.js` cases and both `program-intelligence.spec.js` cases. The PostgreSQL-only security case requires `TEST_POSTGRES_ADMIN_URL` targeting an explicitly disposable loopback `/postgres` database; the fixture creates/drops only its own random database. Never substitute `DATABASE_URL` or production credentials.

## Evidence and limits

`gallery.html` contains full-resolution originals and unchanged Sprint 3 before images. It records data conditions and distinguishes the old unfiltered pathway view from the new QC-filtered view. `findings.md` contains the strategy inventory, discrepancy root cause, statutory references, maximum derivation and skip resolution. `release-manifest.json` records exact changed files and local-byte SHA-256 hashes.

The deterministic scoring engine, rule constants, migrations, existing billing configuration, App routes, historical navigation registry and previous Sprint 3 evidence remain unchanged. Analytical advice/eligibility/approval predictions and restricted official-data redistribution remain disabled. No external AI provider claim is inferred from the local informational-handoff tests.
