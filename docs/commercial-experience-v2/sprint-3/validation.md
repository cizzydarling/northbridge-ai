# Sprint 3 validation

Executed locally on 2026-11-25 using isolated synthetic accounts. No production, live Stripe, customer data or official-resource imports were used.

## Results

| Check | Verified result |
|---|---|
| Assessment/current CRS/jurisdiction backend tests | 65 passed |
| Program intelligence, simulation authorization, language/preparation, strategy performance/security, chat and billing entitlement regressions | 704 passed, 1 skipped; skip not counted as a pass |
| Frontend contracts | 32 passed; includes all 39 route declarations, 23 historical targets, session/read-pool isolation and detached scenario copies |
| Browser coverage | 66 distinct cases passed across regression and focused runs; this is not a claim of one 66-case invocation |
| Final-source focused browser run | 9 passed, 0 failed/skipped/flaky; six EN/FR responsive cases, household strategy-to-Forms and two keyboard mobile-menu cases |
| ESLint | Passed, zero errors/warnings |
| Production frontend build | Passed through the final Playwright web-server command `npm run build && npm run preview …` |
| Source preservation | App routes, navigation registry, deterministic engines, CRS rule constants and migration directories unchanged from the Sprint 2 parent |

The backend skip reason was not captured by the original quiet invocation. No new skip was introduced in this sprint. The initial restricted Node invocation failed to spawn workers (`EPERM`); the authorized local rerun passed all 32 contracts.

The broad browser run had 60 passes and two outdated menu-selector failures. A subsequent run had 19 passes and two remaining test setup failures: its unconditional summary click closed an already-open active navigation group. The final focused run uses current semantic links and opens the group only if needed; both EN/FR keyboard and paid-boundary cases passed. These failures are retained here rather than represented as initially clean runs.

One new assessment isolation test reproduced a settled two-second profile snapshot being reused after an externally signalled refresh. The hook now requests a fresh profile on mutation/refresh events while retaining concurrent in-flight sharing. The corrected case passed. Visual review also corrected NOC `suggested_title` mapping and conditional RuleTrust status. Final-source tests assert the actual returned NOC title, factor rows and household evidence output.

## Invalidation and containment coverage

Profile updates; language selection changes; rapid active-case switches; account switches; logout while calculation is pending; two overlapping calculations; outdated success/error responses; baseline/scenario isolation; Free/Pro/Premium fixtures; persistent scenario release gating; source errors distinct from missing evidence; case-scoped Forms links; keyboard navigation; URL query retention and Back/Forward; EN/FR and 390/768/1440 widths. Existing command-centre/preparation regressions also cover 320-pixel layouts and navigation request sharing.

All browser fixtures block external destinations and assert zero external attempts. AI explanation checks exercise the real local contract's official informational handoff (`ai_status=not_requested`), not a claimed external provider response. No real provider acceptance or production reacceptance was attempted.

## Performance

The captured Sprint 2 assessment/Explore entry generally made 11 API requests; the connected entry makes 6. It does not preload processing times, draws, all program references, NOC or AI. Two sequential context validations remain deliberate. Switching Overview → NOC → Strategy → Overview makes zero context requests before explicit sub-actions.

Latest 35 dashboard samples: exactly 8 requests each and one profile read each. Median ready time 1,038 ms; lower empirical p95 (index floor(0.95 × (n−1))) recorded by the evidence script is 1,077 ms. Assessment sample: 6 requests, 1,048 ms. These local readiness times include the network-idle wait and are not production performance claims.

Before timing includes screenshot work and is not directly comparable with the after readiness timing. The French mobile before capture also attributed three late requests to the following screen; its overview/simulator combined count remains 22. Request reduction uses the consistent 11-request captures, not that misattributed single screen. Raw before and after request lists and timings are included.

## Evidence and reproducibility

- `gallery.html`: 67 implemented-state full-resolution PNGs and 16 before PNGs, with synthetic conditions.
- `performance.json` / `performance-summary.json`: method/path counts and local times, no headers or credentials.
- `high-wage-comparison.json`: aggregate official-list comparison; no new source table in the product.
- `release-manifest.json`: exact source/evidence hashes, excluding itself.
- `implementation.md`: route and data-source map, context/assumption design, rollback.
- `rules-verification.md`: controlling-source links and effective-date verification.

Commands used:

```text
.venv\Scripts\python.exe -m pytest backend/tests/test_assessment_scenarios.py backend/tests/test_current_crs.py backend/tests/test_sprint2_jurisdiction_crs.py -q
.venv\Scripts\python.exe -m pytest backend/tests/test_program_intelligence.py backend/tests/test_simulation_authorization.py backend/tests/test_sprint2_language_preparation.py backend/tests/test_strategy_performance.py backend/tests/test_strategy_request_security.py backend/tests/test_chat_contract.py backend/tests/test_billing_entitlements.py -q
npm test
npm run lint
node node_modules/@playwright/test/cli.js test e2e/assessment-workspace.spec.js e2e/command-centre.spec.js e2e/p0-crs-recovery.spec.js e2e/sprint3-commercial.spec.js e2e/feature-recovery.spec.js e2e/language-phase1.spec.js e2e/premium-workspace.spec.js
node node_modules/@playwright/test/cli.js test e2e/assessment-workspace.spec.js e2e/assessment-boundaries.spec.js e2e/feature-recovery.spec.js e2e/p0-crs-recovery.spec.js
```

The final focused configuration selects `/connected assessment|household context|Mobile navigation and paid boundaries/` across the two new assessment specs and feature recovery. Test servers use only loopback ports 8010 and 4173, test-isolated credentials and the existing disposable local database. Synthetic test data is excluded from Git; no production cleanup is necessary.

## Remaining limits

Personal eligibility decisions, unverified program intake, analytical predictions and persistent scenario release gates remain unavailable as before. No fabricated matches, totals or approval probabilities fill those gaps. Premium is not made purchasable and Checkout is not enabled. Visual review is the next owner action; this commit is not deployed or pushed.
