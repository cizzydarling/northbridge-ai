# Sprint 7 — final commercial experience candidate

Local parent: `831dc12d831ec6c91f8c112f366d805011448eee`. Branch: `codex/commercial-experience-v2`. The final local implementation commit is reported in the completion message and contains this evidence. No push, deployment, production write, migration, live Stripe change or payment attempt occurred.

[Open the curated EN/FR before/after acceptance gallery](gallery.html) · [All 339 full-resolution screenshots](exhaustive-gallery.html) · [Implementation decisions](DESIGN-AND-IMPLEMENTATION.md) · [Verified feature/plan matrix](FEATURE-PLAN-MATRIX.md) · [Founder-only proposal](FOUNDER-PACKAGING-PROPOSAL.md) · [Single Sprint 8 checklist](SPRINT-8-ACCEPTANCE.md).

## Delivered

One scoped navy/light design system, six expandable parent workspaces, modern public/authentication presentation, objective-first onboarding using real identity, focused Household/Cases, compact Forms, named document participants and accessible file-removal confirmation, explicit case/standalone Writing Studio, populated preparation review, original research prompts for all 13 destinations, readable language evidence, shared persistent-composer AI dock and full page, distinct restricted-source states and organized billing disclosures. Existing profile fields, saved work, ownership, calculations, provider privacy and server entitlements remain authoritative.

## Verified local results

| Scope | Passed |
|---|---:|
| Backend regressions / new entry tests | 1046 |
| Additional preparation/file/export regressions | 54 |
| Isolated PostgreSQL invariants/concurrency | 16 |
| Frontend contracts | 49 |
| Final rendered browser cases | 47 |
| Historical routes / navigation targets | 39 / 23 |

Lint and managed production build passed. Dashboard/assessment/preparation/Explore/learning retain **8/6/8/2/3** initial requests in both languages. The document-library route adds one existing authorized-household metadata read for participant names, outside those five budgets. [Measured request evidence](performance.json) and [sanitized final browser outcomes](browser-results.json) avoid credentials/environment dumps. Local durations do not establish production performance.

The browser suite covers EN/FR registration/login/restoration, progressive exploration/study, incomplete and sufficient CRS (469 EN / 494 FR), simulations, multi-person case preparation, saved Forms, actual file/DOCX/PDF operations, Pro/Premium/Free transitions, review observations, account isolation, keyboard/back links, 320/390/768/1440 layouts, shared assistance and unsaved work, source/plan restrictions, provider fallback and mocked success. Current paid entitlements are synthetic local fixtures; there are no Stripe transactions. Source success/stale fixtures are synthetic and labelled. No manual screen-reader or genuine-provider acceptance is claimed.

Before captures are the actual accepted Sprint 6 UI taken before source changes. The Auth baseline is the sign-in screen; separate after screenshots show the registration form. Most comparison pairs use the same complete general-profile Pro condition. Populated review, retained Premium exports, complete CRS and unsaved-work captures use additional synthetic fixtures and are explicitly separate states, not misleading identical-data comparisons.

Intermediate failures/corrections are recorded in `test-summary.json`; acceptance is based on the latest passing outcomes from the bounded run and focused reruns. Numeric scoring and language conversion tables are unchanged, with independent review still pending. Original assets are CSS/editorial prompts and a screenshot of the existing product using synthetic data. No restricted redistribution is activated.

## Reproduce

From this worktree, run the backend modules recorded in the three JUnit XML files with `.venv\Scripts\python.exe -m pytest`. PostgreSQL uses `TEST_POSTGRES_ADMIN_URL` only against a disposable local synthetic cluster, never production. From `frontend`: `npm test`, `npm run lint`, `npm run build`, `npm run test:e2e:sprint7`. The browser config starts only the guarded local test backend and built preview, with provider/mail credentials disabled for that process.

`changed-files.json` and `SHA256SUMS.json` list exact paths/hashes (excluding self-referential manifest files). `preservation.json` verifies historical evidence and the four unapproved official-resource patch hashes. `cleanup.json` records local synthetic cleanup. Agent/client architecture, billing, migrations, scoring, source rights and production configuration are outside this change.

The owner should review the curated gallery next. Software visual acceptance remains separate from production deployment, commercial compliance, genuine-provider testing and live Checkout authorization.

The standalone correction adds only a backward-compatible generation request field. All six document types are covered for Free/Pro in EN/FR. Actual local fallback generation persisted unassigned drafts without importing or modifying selected-case intake. Matching backend-first deployment remains required. See implementation decisions for this verified root cause and correction.
