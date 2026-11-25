# Sprint 4 — unified application preparation

Implemented locally on `codex/commercial-experience-v2`, parent `a6a0073e6dfcbc4b28fb059590851784e5286a07`. Production baseline `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d` was not accessed or changed. Validation captured 2026-11-25T16:21:18.276347+00:00.

[Open the EN/FR screenshot gallery](gallery.html). All 80 captures are synthetic local evidence; 16 before and 64 after. Viewport widths are 390 and 1440 pixels; original full-page PNG dimensions and fixture conditions are in [screenshots.json](screenshots.json).

## Implemented behavior and route mapping

| Workspace section | Existing destination | Preserved implementation |
|---|---|---|
| Overview | `/self/application` | Case-specific composition of owned profile, context, saved Forms, documents, drafts and selected language evidence |
| Household | `/household` | Canonical SELF, supported member add/edit/archive; no legal family-size inference |
| Case participants | `/applications?case_id=…` | Explicit member participation; serialized case selection; unrelated query parameters retained |
| Forms | `/forms?case_id=…` | Existing definitions, case autosave, validation, preview and package exports; recorded answers take precedence over profile defaults |
| Documents | `/documents?case_id=…` | Actual record library with search, status/category/participant filters, file metadata, existing upload/download/file removal; optional planning tools retained in a disclosure |
| Drafts | `/documents/generator?case_id=…` | Existing six EN/FR generation types and historical unassigned drafts; existing revisioned case editor, review, DOCX, Premium PDF, duplication and owned deletion |
| Review | `/documents/review?case_id=…` | Existing saved-draft checks plus explicit reuse of saved text in the full existing AI review form; reuse does not call the provider |
| Roadmap | `/self/application?case_id=…&preparation=roadmap` | Existing `commandRoadmap` and preparation next-action selector; no competing task engine |
| Retained preparation tools | `/self/application?case_id=…&preparation=tools` | Existing saved preparation and explicit refresh/regeneration; no automatic regeneration on overview arrival |

All 39 App routes and all 23 historical menu targets pass the existing frontend contracts. App routes, shared menu structure and the six connected capabilities remain intact. Contextual links retain the selected case and unrelated query state; document contents/instructions are deliberately not forwarded in section-navigation URLs. Original content-bearing deep links still open through the existing pages.

## Data-source and integrity findings

| Data | Authoritative source | Handling |
|---|---|---|
| Owner/profile | Existing authenticated user and `/profiles/me` | Account-scoped; no model or identity changes |
| Household/participants | `/households/members`, `/application-cases/context`, existing case membership APIs | Household membership differs from selected participants and accompanying status; all counts are organizational |
| Saved answers | `/self/application/saved?case_id=…`, `/self/workspace` | Existing merge/omission protection, debounce cancellation and stale-load checks retained; no silent replacement with profile values |
| Language/assessment | `/language-assessments`, existing assessment context and CRS preparation | Recorded evidence only; hypothetical scenario histories are not copied into preparation |
| Documents | `/self-documents/?matter_type=case_…`, existing family context API | Owned, case-filtered records validated before display; record without `file_name` is not an uploaded file |
| Drafts | `/preparation/cases/…/drafts`, existing `GeneratedDocument` | Same model and nullable case FK; revisioned saves and 409 conflicts retained |
| Activity | Existing saved record timestamps only | No invented activity stream, dates, deadlines, percentages or submission readiness |

PostgreSQL integrity tests verify atomic concurrent initialization, canonical SELF and owner identity, primary applicant consistency, unique case membership, owned household/case associations and safe participant updates. Existing composite foreign keys and uniqueness constraints remain unchanged. No missing relationship required a migration.

The new optional `case_id` generation/review inputs resolve an owned selected case without changing the active case. Paid AI generation can persist to the existing case FK. Free generation retains its existing preview/unassigned-draft behavior and cannot obtain a full case draft through this association. Minimal family context contains IDs, relationships and participation states, not complete household identities or document files.

## Access controls and review

Free retains existing restrictions and can read retained owned case work and delete its own draft. Pro retains paid editing, duplication, case generation/review and DOCX. Premium retains PDF export. The underlying entitlement/store/server checks are reused; Premium purchase availability and Checkout configuration were not changed.

Document library actions operate on the actual selected record ID, including duplicate checklist keys. File removal retains the checklist record. Participant filters use only the existing validated family document-key association; other records remain unassigned. Workspace completion flags are explicitly not verification or official review.

Exports require a transient user review acknowledgement in the UI. The existing Word endpoint accepts bounded optional reviewed text after the same paid/email/owned-case checks, so the UI exports the text the user saw rather than generating unseen replacement text. Existing clients without this optional field keep their prior contract. AI review requires a separate explicit submission; choosing saved text does not send it automatically. No verified-human-review status is persisted by these controls.

Scope boundaries reject late success/error responses after account/case changes. Same-account bootstrap refresh preserves unsaved work and uses the existing access ticket; a new remount trigger that interfered with this was reproduced, removed and retested. Unexpected saved-source 404 responses display Unavailable; only the backend's explicit no-saved-application response means Not started. French document copy now matches the English limitation about unverified mandatory checklists.

## Verified results

| Check | Result |
|---|---|
| Focused backend regressions | 440 passed, 0 failed, 0 skipped; [JUnit evidence](backend-results.xml) |
| Isolated PostgreSQL integrity/security | 16 passed, 0 skipped; [evidence](postgres-results.json) |
| Frontend contracts | 37 passed, including 39 routes and 23 menu targets |
| Latest distinct rendered browser cases | 41 passed, 0 unresolved failures; [sanitized evidence](browser-results.json) |
| Lint | Passed, no warnings |
| Vite production build | Passed locally; no deployment |
| Dashboard | 8 requests across 35 samples; reconfirmed in final EN/FR availability checks |
| Assessment | 6 initial requests; tab changes add no context fetches |

The first broad browser pass was 38/39; the same-account refresh case failed. The corrected targeted 14-case pass includes that regression, both household languages, both language-to-draft exports, account-response isolation, keyboard navigation and the four EN/FR mobile/desktop preparation journeys. Two new unavailable-source cases close the final error-state check. French journeys were recaptured after the disclosure wording correction. Counts above are distinct cases, not a sum of repeated runs.

Backend coverage includes selected-case generation/review, cross-user denial, invalid identifiers, minimal family context, exact reviewed DOCX content without provider calls, historical drafts, Free previews, Free/Pro/Premium editing/duplication/export/delete gates, file storage, Forms persistence, language preparation, containment and billing contracts. Browser journeys exercise actual local server persistence, uploads/downloads, manual draft creation/editing, DOCX, Premium PDF, Free downgrade/deletion, explicit text reuse without AI submission and account switching.

All browser/server transports are constrained by the existing local network guards. Provider behavior is mocked in targeted backend tests; no live AI-provider or production acceptance is claimed. SQLite browser fixtures preinitialize the second synthetic household because SQLite does not implement PostgreSQL row-lock semantics; production concurrency was tested separately on PostgreSQL.

## Preparation requests and timing

| Surface | Before requests | After requests |
|---|---:|---:|
| overview | 7 | 8 |
| documents | 8 | 8 |
| drafts | 5 / 8 | 8 |
| review | 3 / 4 | 6 |

Same synthetic Free conditions in EN/FR at 390/1440. Overview adds one request while exposing the additional owned sources. Documents retains eight requests; Drafts uses eight versus five to eight before. Review uses six versus three to four before, loading existing case context/drafts/access to provide functional saved-draft review. No new provider or automatic mutation occurs on arrival. [Per-run paths and timings](request-comparison.json) include network-idle and screenshot capture, so they are descriptive local measurements, not a production latency claim.

## Reproduction and review

From the repository root, run the seven backend test modules recorded in `backend-results.xml` with `.venv\Scripts\python.exe -m pytest`. PostgreSQL invariants require `TEST_POSTGRES_ADMIN_URL` pointing to an isolated disposable local test cluster; never use production. From `frontend`: `npm test`, `npm run lint`, `npm run build`, `npm run test:e2e:sprint4`. The bounded Playwright config runs the 41 affected cases using the existing test-only backend, synthetic identities and loopback guards. The historical before-capture script is archived as text so later runs cannot overwrite the frozen baseline.

Browser fixture Pro/Premium grants are local only. Sprint 4 journeys return the account to Free and delete their case draft after testing. The test services and isolated PostgreSQL cluster were stopped. No customer records, billing resources, official snapshots or production systems were used.

The four unapproved official-resource worktree files retain their prior hashes: [preservation evidence](preservation.json). Previous Sprint 3/3.1 visual evidence is retained. The generated sitemap is restored to its baseline before committing.

For a future separately authorized rollout, deploy the matching backend before the frontend. The new frontend's reviewed-text DOCX behavior depends on the matching backend; roll the frontend back before removing that backend support. No migration or data-format conversion is involved. Existing case drafts remain readable through the prior model. Nothing is pushed or deployed by this sprint.

## Exact implementation files

- `backend/app/routes/ai_routes.py`
- `backend/app/routes/document_review_routes.py`
- `backend/app/schemas/document_generator_schema.py`
- `backend/app/schemas/document_review_schema.py`
- `backend/tests/test_preparation_workspace_sprint4.py`
- `frontend/e2e/assessment-workspace.spec.js`
- `frontend/e2e/premium-workspace.spec.js`
- `frontend/e2e/preparation-boundaries.spec.js`
- `frontend/e2e/preparation-source-status.spec.js`
- `frontend/e2e/preparation-workspace.spec.js`
- `frontend/e2e/sprint2.spec.js`
- `frontend/package.json`
- `frontend/playwright.sprint4.config.js`
- `frontend/preparation-workspace.test.mjs`
- `frontend/src/api.js`
- `frontend/src/components/ApplicationContextBanner.jsx`
- `frontend/src/components/AssessmentWorkspace.jsx`
- `frontend/src/components/CaseDraftWorkspace.jsx`
- `frontend/src/components/CrsReadiness.jsx`
- `frontend/src/components/FamilyDocuments.jsx`
- `frontend/src/components/PreparationDocumentLibrary.jsx`
- `frontend/src/components/PreparationNavigation.jsx`
- `frontend/src/components/PreparationScope.jsx`
- `frontend/src/components/PreparationWorkspace.jsx`
- `frontend/src/hooks/useAssessmentContext.js`
- `frontend/src/hooks/useCommandOverview.js`
- `frontend/src/pages/ApplicationCasesPage.jsx`
- `frontend/src/pages/DocumentGeneratorPage.jsx`
- `frontend/src/pages/DocumentReviewPage.jsx`
- `frontend/src/pages/FormsPage.jsx`
- `frontend/src/pages/HouseholdPage.jsx`
- `frontend/src/pages/SelfApplicationPage.jsx`
- `frontend/src/pages/SelfDocumentsPage.jsx`
- `frontend/src/styles/preparation-workspace.css`
- `frontend/src/utils/preparationNextAction.js`
- `frontend/src/utils/preparationWorkspace.js`

The SHA-256 manifest records every changed source/evidence file except the manifest itself. The final local commit SHA is reported in the completion message; its parent is the accepted Sprint 3.1 commit above.

NORTHBRIDGEAI 2.0 SPRINT 4: READY FOR VISUAL REVIEW
