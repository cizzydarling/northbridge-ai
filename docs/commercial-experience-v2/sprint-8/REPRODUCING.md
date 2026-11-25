# Bounded acceptance commands

Run from this worktree using its existing virtual environment/dependencies. Tests use synthetic local databases and loopback services; never substitute a production URL or production database. No Stripe sandbox replay is needed.

```powershell
.venv\Scripts\python.exe -X utf8 -m pytest backend/tests/test_release_acceptance_sprint8.py backend/tests/test_progressive_onboarding_sprint7.py backend/tests/test_connected_ai_sprint6.py backend/tests/test_chat_contract.py backend/tests/test_chat_targeted.py backend/tests/test_sprint2_language_preparation.py backend/tests/test_discovery_learning_sprint5.py backend/tests/test_content_containment.py backend/tests/test_language_phase1.py backend/tests/test_billing_entitlements.py backend/tests/test_standalone_drafts_sprint7.py backend/tests/test_documents_sprint1.py backend/tests/test_preparation_workspace_sprint4.py backend/tests/test_current_crs.py -q
```

PostgreSQL: use the existing synthetic-only cluster on `127.0.0.1:56531`, set `TEST_POSTGRES_ADMIN_URL` to its local synthetic administrative URL, then run `backend/tests/test_household_v1.py` and `backend/tests/test_strategy_request_security.py`. The fixture creates/drops disposable databases. Stop that cluster afterward.

From `frontend`:

```powershell
npm test
npm run lint
node node_modules/@playwright/test/cli.js test --config playwright.sprint8.config.js
npm run build
```

The accessibility test uses axe-core 4.14.1 staged outside the repository at the sibling scratch path `../../sprint8-tools/axe.min.js` (relative to `frontend`). Its npm integrity digest was verified; it is not an application dependency. Set up that test tool before reproducing accessibility; a missing tool fails rather than silently skipping. Historical screenshot capture is suppressed; the release gallery retains only curated current views. Provider-success browser fixtures remain labelled mocked; local default-provider absence is labelled fallback.

Actual authorized genuine-provider evidence is in `genuine-ai.json`: 22 requests, synthetic local service execution, no production app writes, no SDK retries, cumulative estimated USD 0.01314945 under a hard USD 2 ceiling. Existing chat model `gpt-4o-mini-2024-07-18`; document services `gpt-4.1-mini`. Credential retrieval used existing authorized secure access and memory only. Do not rerun automatically or infer a recurring spending authorization. The local bounded execution scripts are outside the application repository in the parent evidence directory (`sprint8_genuine_ai.py`, `sprint8_ai_followup.py`, `sprint8_ai_documents.py`, `sprint8_ai_review.py`); the ledger retains the initially discovered failures and corrected results.

Migration, entitlement, billing and official-resource contracts remain protected. Build-generated sitemap timestamps are restored before committing; they are not part of the release change. The release SHA is the Git commit containing this package, verified by `backend/scripts/release_candidate_preflight.py --sha <approved-full-SHA>` after commit.
