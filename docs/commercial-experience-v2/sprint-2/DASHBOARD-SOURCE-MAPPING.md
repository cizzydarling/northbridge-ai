# Command-centre component-to-source mapping

Baseline: Sprint 1 `85d165f979ad34d49f89fb0469f8979d86a65ca7`. The implementation composes existing authenticated reads in `useCommandOverview`; no backend endpoint, assessment rule, database model or entitlement contract is added.

| Component / indicator | Authoritative existing source | Interpretation and failure behavior |
| --- | --- | --- |
| Welcome | Owned `GET /profiles/me`, first_name | Uses a returned profile only. A profile failure gives a generic welcome; cached identity from another session is never a fallback. |
| Planning workspace | `GET /application-cases/context`: case_id, case.owner_user_id, case.application_type, case.case_title | Validates owned case ID consistency. Labels a **planning workspace**, not a legal objective or eligibility finding. The server can initialize a default PR case; that default is not represented as an explicit user choice. |
| Province of interest | Owned profile preferred_province | User-reported preference, not a recommendation or provincial nomination. Unknown remains an invitation to add information. |
| Profile details | Presence of the same required profile fields used by onboarding | “Details added” is field presence, not verified evidence or immigration readiness. Missing profile response is unavailable, not an incomplete profile. |
| Household participants | context.family_size and existing context ownership | Organizational participants only; no dependency or statutory family-size determination. Visible qualification remains adjacent. |
| Next priority | `normalizePreparationFacts` and existing `preparationTasks` | Uses owned saved Forms/drafts/documents and selected evidence. Unavailable and empty sources are distinct. Saved work/user-selected priorities remain case-scoped. Non-PR workspaces do not prioritize language evidence ahead of relevant reference exploration. |
| Assessment summary | Case type plus selected language-assessment state from `GET /language-assessments` | PR links to existing deterministic assessment. Study/work/visitor/family use their existing relevant workspaces. No score is fabricated or computed on dashboard load. |
| Conditional CRS | Existing `/strategy#assess-my-options`, `POST /assessments/crs` in that workspace | Existing assessment owns ruleset/effective-date/breakdown/withholding. No persisted authoritative current total exists in the overview reads, so dashboard shows no total. AI and saved preparation text cannot supply one. |
| Pathway discovery | Existing program/reference/school/career workspace links chosen by case type | Navigation metadata only, not a fetched recommendation or a pathway count. Availability, freshness and provenance are checked in the destination. No restricted snapshot import or new redistribution. |
| Saved preparation | `GET /self/application/saved?case_id=...` plus `GET /preparation/cases/{id}/drafts` | A confirmed absent saved Form plus a known draft list supports “No preparation saved yet.” A failed read stays unavailable. Saved does not imply complete or submission-ready. |
| Document count | `GET /self-documents/?matter_type=case_{id}`, owner filtering | Counts only returned owned records for the selected case. Failed read is unavailable, never zero. No document contents fetched for summary. |
| Last preparation save | saved Form updated_at only | Display only if returned and parseable. Not a global “last activity” timestamp. |
| Roadmap | `commandRoadmap`: profile presence, available reference link, saved Form/draft state, document list | A four-step planning sequence, not a required immigration checklist. Explicit added/saved/not-started/unavailable states; no percentage, deadline, probability or completion score. |
| AI entry | Existing `/chat` and server-owned AI context | Explicit user navigation only. No automatic provider request, private context in URLs, or AI-authoritative numerical assessment. |
| Plan and feature access | Existing bootstrap + entitlementStore + backend access checks | Not cached in the profile read pool. Valid Free/Pro/Premium access and failed verification behavior remain unchanged. Premium unavailable to purchase; public Checkout remains disabled. |

## Objective coverage and limits

The model supports permanent_residence, study_permit, work_permit, visitor_visa and spousal_sponsorship. Their summaries and research links differ. Permanent residence is not equated with Express Entry; its assessment card explicitly says other PR routes do not use the same ranking.

General exploration is a neutral presentation fallback, not an invented stored case type. Citizenship remains the existing study/quiz/progress/practice workspace, explicitly linked in the dashboard and navigation. There is no citizenship ApplicationCase enum value; no migration or false citizenship-objective fixture is introduced.

New and incomplete-profile users retain the real onboarding gate. Their screenshots show onboarding rather than pretending they reached a personalized dashboard with missing required identity fields. A newly completed profile with no evidence/saved work receives the new-user command-centre state. Partial data-source failures are tested independently without weakening route authorization.
