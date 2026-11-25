# NorthBridgeAI 2.0 — Sprint 5

Implemented locally from `034e8b3b4bd30be8fe350ce3f5651f37b64d1ab3` on `codex/commercial-experience-v2`. No push, deployment, production write, billing change, migration or restricted resource import.

## Visual review

[Open the offline full-resolution gallery](gallery.html). It contains 113 PNGs with actual synthetic fixture conditions, before/after views, EN/FR desktop/mobile, tablet hub layouts and assessment regression evidence. The previews link to unscaled originals. Source hashes and captions are in `screenshots.json`.

## Implemented

- Explore Canada hub and searchable 13-destination directory with original CSS art, settlement references, Québec distinctions and connected career/education/language actions.
- Existing career/NOC research, explicit search, province filtering, listing-versus-reference labels, saved-job server persistence and strict ownership. Unsupported heuristic rankings/wages and automatic job-search POSTs removed.
- Language & Education hub, existing actual-evidence editor, declared qualifications, education/DLI/provider references and separate hypothetical scenario handoffs.
- Existing English/French practice with optional confidence, explicit save, recent session review and honest unavailable states; existing citizenship practice, quizzes and persisted progress.
- Account/late-response boundaries, preserved case-aware shortlists, bilingual nested navigation, responsive grids and keyboard navigation. No competing profile, evidence, quiz or assessment model.

[Design decisions and route/feature mapping](DESIGN-AND-ROUTES.md). [Sources, rights and verification limitations](SOURCES-AND-RIGHTS.md). [Request evidence and Sprint 4 explanation](PERFORMANCE.md).

## Verification

| Scope | Final result |
|---|---|
| Targeted backend (discovery, language, preparation, containment, billing entitlements) | 517 passed, 0 failed |
| Isolated local PostgreSQL household/request-security suite | 16 passed, 0 failed |
| Frontend contracts | 42 passed, 0 failed |
| Final rendered browser suite | 16 passed, 0 failed |
| Lint | Passed |
| Production Vite build | Passed; required for final browser preview startup |
| Historical routes / navigation targets | 39 / 23 retained |
| Dashboard / assessment / preparation requests | 8 / 6 / 8 retained in EN/FR tablet checks |

Final browser coverage includes EN/FR × 390/1440 connected journeys, 768px navigation/focus, actual language evidence explicit selection, optional practice confidence persistence, quiz attempts, Free/Pro/Premium access, saved reference removal, cross-user isolation, delayed success/error responses, malformed/unavailable sources, CRS invalidation and newer-result/case/logout protection. Targeted preparation account-switch regressions also pass. Backend exercises null/zero/100 practice confidence, feed provenance/unsafe URL handling, owned persistence, NOC suggestions and entitlement gates. The existing question bank, selected test conversion rules and scoring engine are unchanged.

Earlier test attempts exposed incorrect new test selectors, one transient local socket reset, and sandbox Node-worker EPERM. Selectors were corrected, child-process access was used for Node, and the final bounded suite was rerun. The final results above are not inferred from those earlier attempts. Sanitized browser results exclude raw environment configuration and authentication data.

## Request comparison

Explore: 11 → 2 requests. Learning: 3 → 3 (historical evidence entry versus new overview; different content). Career initial page: 4 → 2, with research explicitly submitted afterward. Free practice: 3 → 2. Free citizenship: 4 → 3. Timing samples include network idle and screenshot capture and are not a production benchmark. Raw EN/FR measurements and methods are retained.

Sprint 4's preparation net +1 is explained endpoint-by-endpoint in `PERFORMANCE.md`; useful draft/document/language metadata reads remain. No functionality was removed to chase a count.

## Reproduce locally

Run from the worktree root:

```text
.venv\Scripts\python.exe -m pytest backend/tests/test_discovery_learning_sprint5.py backend/tests/test_language_phase1.py backend/tests/test_sprint2_language_preparation.py backend/tests/test_content_containment.py backend/tests/test_billing_entitlements.py -q
```

From `frontend`:

```text
npm test
npm run lint
npm run build
npm run test:e2e:sprint5
```

The browser configuration starts only the synthetic local E2E backend and preview, disables external mail/AI credentials for that process, and uses the existing network allowlist. It redirects the selected historical assessment screenshot to this sprint's evidence directory. No raw JSON reporter with inherited environment is committed. PostgreSQL tests use the existing temporary-database fixtures via `TEST_POSTGRES_ADMIN_URL` pointed only at an isolated local test cluster; no production URL is used.

## Preserved boundaries and review limits

All six connected capabilities and historical URLs remain. Practice never establishes IELTS/CELPIP/PTE/TEF/TCF evidence or CLB/NCLC. User-recorded education is not an ECA result. Official search links are not job postings. DLI designation is not program-level eligibility. Restricted data remains disabled; TCF automated link checking was blocked by the provider, not proven unavailable. No provider rights approval is fabricated.

Premium remains unavailable for purchase and paid Checkout configuration is unchanged. Existing valid entitlements remain enforceable. Production application acceptance, payments and deployment were not repeated. Visual review is still the owner's decision; these local checks do not establish production inventory, production latency, exhaustive assistive-technology compatibility or redistribution permission. The requested ten Sprint 4 consistency/accessibility findings are tracked for Sprints 6–8.

`preservation.json` records baseline and protected official-resource patch hashes. `changed-files.json` and `SHA256SUMS.json` list the implementation/evidence files. Historical Sprint 1–4 evidence is untouched. The local synthetic database is removed after acceptance and the temporary PostgreSQL cluster is stopped.

NORTHBRIDGEAI 2.0 SPRINT 5: READY FOR VISUAL REVIEW
