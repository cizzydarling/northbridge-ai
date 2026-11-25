# NorthBridgeAI 2.0 — Sprint 6

Implemented on `codex/commercial-experience-v2` from `8e4ecec56f1d8ac37bc07394d2b0891b8a9c9367`. Local-only; no push, deployment, Stripe change, production-data operation, migration or restricted import.

## Delivered

Shared explicit-send AI conversation and contextual panel across the connected workspaces, using the existing provider orchestration and containment contract. Minimal read-only owned context, server entitlement checks, invalid-case rejection, late-response invalidation, honest response statuses and no automatic AI calls. Existing drafting/review engines and their access/persistence boundaries remain intact.

Dedicated Immigration Updates workspace at historical deep links, source search/categories, historical draws, processing-time references and existing versioned references. Compact, human-readable resource provenance with raw details preserved. No invented news, freshness or eligibility.

Shared profile/language next-action normalization for preparation and learning, preserving existing dashboard/roadmap priorities and case isolation. Central availability messaging distinguishes current rights from purchase availability. Premium remains unavailable for purchase and public paid Checkout remains disabled.

[Architecture and exact trust findings](ARCHITECTURE-AND-TRUST.md) traces the quoted career figures to the pre-Sprint-5 heuristic implementation and records the consolidation decisions. [Language mapping review](LANGUAGE-MAPPING-REVIEW.md) records the official source comparison, unchanged version/digest and pending independent review. No numeric rule changes or user-evidence verification were invented.

## Verification

| Scope | Result |
|---|---|
| Relevant backend regressions | 1,024 passed |
| Isolated PostgreSQL ownership/concurrency | 16 passed |
| Frontend contracts | 47 passed |
| Final browser cases | 19 passed |
| Lint / production build | Passed |
| Routes / historical navigation targets | 39 / 23 preserved |
| Dashboard / assessment / preparation / Explore / learning | 8 / 6 / 8 / 2 / 3 requests retained |

Browser evidence covers explicit sends, real no-key fallback, mocked validated-success UI, source unavailable/stale states, unsaved practice preservation, EN/FR at 390/1440px, keyboard Escape/focus return, account/case/logout races, rapid submission, invalid case IDs, commercial locks, mapping review, saved-source context and retained assessment/preparation isolation. Source success fixtures are synthetic; there is no genuine provider acceptance or production cost/latency claim.

The earlier loading and startup failures are retained as validation notes in `test-summary.json`; final results are not inferred from failed runs. Sanitized browser output excludes raw reporter environment, authentication headers and response bodies.

## Visual review and evidence

[Open the offline full-resolution gallery](gallery.html): 65 screenshots with actual fixture/provider conditions. `screenshots.json` includes SHA-256 values. `performance.json` and per-language request files record measured counts and limits. The gallery links to original unscaled PNGs. Visual inspection caught and corrected a shell-CSS collision on the drawer background; the sticky header keeps Close discoverable while scrolling.

The requested Sprint 7 visual findings are appended to the existing backlog. Exhaustive screen-reader acceptance, independent mapping review, genuine provider latency/cost and production acceptance remain outside this local visual-review gate.

## Reproduce

From the worktree root:

```text
.venv\Scripts\python.exe -m pytest backend/tests/test_connected_ai_sprint6.py backend/tests/test_chat_contract.py backend/tests/test_chat_targeted.py backend/tests/test_sprint2_language_preparation.py backend/tests/test_discovery_learning_sprint5.py backend/tests/test_content_containment.py backend/tests/test_language_phase1.py backend/tests/test_billing_entitlements.py -q
```

From `frontend`: `npm test`, `npm run lint`, `npm run build`, `npm run test:e2e:sprint6`. Run lint after the browser runner finishes removing temporary artifacts. PostgreSQL uses the existing isolated temporary-database fixtures with `TEST_POSTGRES_ADMIN_URL` pointing only to a local synthetic cluster. It never uses a production URL.

`preservation.json` records protected boundaries. The local E2E database was removed after checking it contained only synthetic accounts; the isolated PostgreSQL cluster was stopped. Exact changed paths and hashes are listed in `changed-files.json` / `SHA256SUMS.json`. No model, schema migration, pricing, provider credential or live configuration changed.

NORTHBRIDGEAI 2.0 SPRINT 6: READY FOR VISUAL REVIEW
