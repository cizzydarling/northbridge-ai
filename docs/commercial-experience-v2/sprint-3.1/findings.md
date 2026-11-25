# Sprint 3.1 — focused commercial intelligence refinements

Parent: `8053635c59f8d6fc5f0c86a65b0040fc88e67d44`. Branch: `codex/commercial-experience-v2`. Local implementation only.

## Profile and declaration investigation

The Sprint 3 screenshots intentionally preserve two different synthetic records. `commandAccount` creates the general profile with age 28/bachelor. The assessment fixture separately saves age 29/master, an explicit current-credential qualification declaration, four-skill language evidence and the remaining ranking facts. The deterministic result uses the saved ranking declarations and server-selected language evidence: 469 EN / 494 FR. It does not calculate from the general profile's bachelor credential. This was not evidence of a stale-account or case integration defect.

Independent CRS declarations remain legitimate: matching general fields is not proof that a credential qualifies, and differences are not automatically errors. The interface now identifies the differences, shows which values were used and links directly to the affected declarations. No profile or qualification flag is synchronized automatically.

The service adds an input-evidence envelope identifying resolved declarations, selected-language provenance and age/education origins. Profile fallback is labelled and does not supply a missing credential-qualification declaration. Full resolved declarations and work normalization are available in a secondary section. A fingerprint now includes resolved fallback inputs, calculation date and rule version, avoiding identical fingerprints for meaningfully different calculations. The resolved declaration snapshot is distinguished from subsequent date-based work normalization.

After calculation, the client rereads the declaration revision before publishing the result. A concurrent edit discards the stale calculation. This adds one bounded read per explicit calculation, not per workspace entry. Beginning a new calculation clears the shared prior result. Existing mutation, ownership, case, session and entitlement invalidation remain in force; no automatic recalculation or profile writes were added.

## Strategy investigation and inventory

The current `build_strategy` deliberately returns `informational_only`, empty recommendations/strengths/weaknesses/next steps and `ai_status=not_requested`. `build_strategy_payload` immediately returns an allowlisted preparation payload for every plan. The analytical PDF route returns 410. The historical ranking, probability and narrative code below those containment boundaries is not the active customer contract. These safeguards predate Sprint 3 and remain untouched.

The unavailable analytical result is therefore not explained by the fixture, a missing AI key, a new integration regression or merely a Free-plan lock. Missing evidence separately withholds CRS. Actual paid editing, drafting, generation and document exports retain their independent server rules. No paid entitlement or AI containment has been weakened.

| Available output | Existing authority | Current destinations |
|---|---|---|
| Recorded occupation, duties, education and profile facts | `/profiles/me` | Overview, NOC, Strategy planning brief; Profile review |
| Conditional ranking, evidence gaps, rule version and component totals | `/assessments/crs` and owned declarations | CRS, Simulations and current Strategy findings |
| Case, household and participation context | `/application-cases/context`, `/self/strategy` | Shared compact context; Household and case switching |
| Jurisdiction and dated program references | `/program-registry?browse=true`, strategy registry context | Eligibility and Pathways explorer; Strategy reference links |
| Optional family evidence organization | `/self/strategy` family-document output | Strategy service output, case-filtered; applicability remains unverified |
| Saved Forms, documents and drafting | Existing preparation services and pages | Case-scoped Forms, Documents and generator destinations |
| General explanation | Existing `/ai/chat` contract | Contextual explanation and Assistant; no AI score or best-pathway selector |
| Analytical pathway ranking, approval prediction and Strategy PDF | Intentionally withheld/410 | Honest unavailability explanation; not restored or sold as an upgrade |

The planning brief presents current recorded information, deterministic findings, hypothetical comparison status, evidence questions and execution links. The existing strategy service's jurisdiction/household/family output is surfaced rather than discarded after a generic “loaded” message. Risk explanations are bounded questions about evidence, classification and intake, not computed personal approval risks or a competing strategy engine.

## Presentation refinements

- Primary CRS card: conditional estimate, authoritative maximum, evidence status, date/version and data-backed component bars. Bars explicitly represent contribution to the actual total, not progress toward component maxima. Missing evidence remains visible; zero and unknown stay distinct.
- Simulations: baseline/hypothetical/difference, changed assumptions, component differences and explicit actual-profile preservation. No difference appears without two supported totals. Advanced inputs and technical details remain accessible.
- Discovery: existing server search/jurisdiction filters, derived program-type filter, six compact references at a time with Show more, native expandable requirements and source provenance. Every reference remains discoverable. Review dates and unverified intake are retained; search results are not eligibility matches.
- NOC: recorded occupation/code/duties, separate suggestion, official reference, explicit lack of a supported confirmation field and Career matching. Heuristic similarity is explained without presenting a percentage as classification probability. The recorded code is never replaced.
- Shared context: reusable compact case/objective/household/review/switching component; no context provider or extra request. Skip-to-content remains a real keyboard link and is displayed through `:focus-visible`.

## Official rule evidence, checked 2026-11-25

[IRCC's change notice](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/changes.html) confirms November 3 Labour Market Integration changes and the November 17 non-wage remuneration change for NOC 41200. The separate NOC 41201 category change is not a general eligibility-engine activation.

[Current controlling instructions](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system/current.html), dated November 17, explicitly state 1,270 in section 8(2). The allocation reconciles as 570 + 100 + 600 without an accompanying spouse, or 530 + 40 + 100 + 600 with one. Sections 15–15.2 compare eligible work and offer options instead of adding both. Remuneration qualification restrictions remain applicable.

Correction to the earlier Sprint 3 evidence note: its statement that the instructions did not literally print the total was incorrect. The current source explicitly states it. The arithmetic and engine maximum were already consistent; no scoring correction or rule activation was required.

[IRCC's high-wage reference](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/high-wage.html) remains the existing November 3 occupation-list authority. The previous read-only set comparison matched 31/89/66 codes by level. This sprint changes no occupation constants, effective-date dispatch or scoring tables. Existing literal November 3/17 boundaries, remuneration, cap, withholding and EN/FR tests were rerun.

## Previously skipped security test

The skip came from `test_strategy_request_security.py::test_strategy_context_auth_entitlements_and_ownership_are_fresh`: no `TEST_POSTGRES_ADMIN_URL` was supplied. It covers commercially relevant fresh JWT/token-version checks, cross-case ownership and subscription activation/unpaid transitions. A skip does not disable those functions, but it left a real regression-coverage gap.

The test was executed successfully on a new disposable PostgreSQL 18 cluster listening only on loopback port 56531, using synthetic fixtures. The fixture migrated and dropped its own random `nbai_rehearsal_*` database. The cluster was stopped afterward. No production database, backup, customer records or credentials were used. Result: **1 passed**, closing the original skip.

## Boundaries and rollback

App routes, historical navigation registry, six capabilities, numerical CRS engines/rule constants, billing, migrations and official-resource activation are unchanged. No push, deployment, Stripe action, production write or restricted resource import occurred. Derived response metadata and client presentation require no migration. Reverting the local commit restores the prior presentation; no customer-data rollback is needed.

The next owner action is visual review of the gallery. Personalized advice, unverified eligibility, intake claims and approval predictions remain withheld by design.
