# Sprint 6 — implementation and trust findings

Parent: `8e4ecec56f1d8ac37bc07394d2b0891b8a9c9367`. Branch: `codex/commercial-experience-v2`. Local-only implementation; production commercial baseline `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d` is untouched.

## Shared AI path

The full Assistant and the older contextual copilot cards duplicated request, extraction, error and action code. The copilot called fallback output “Live guidance”; full chat could automatically submit a supplied initial prompt after profile loading and send client history that the server ignored. Both now use `AssistantConversation` / `useAssistant`, existing `/ai/chat`, existing `ai_orchestrator` / `ai_advisor`, and the existing strict `chat_contract` provider schema, owned action enums, unsafe-prose checks and fallback contract. No competing AI engine was added.

The floating nonmodal panel keeps the current page mounted, leaves unsaved forms/practice intact, supports Escape and focus return, and never submits on opening or page load. Suggested questions populate an editable field. Initial full-chat prompts only prefill it. Existing copilot call sites use a bounded editable preparation question rather than legacy embedded strategic instructions. The full Assistant remains `/chat`; all historical routes remain.

| Workspace | Existing entry | Contextual behavior |
|---|---|---|
| Overview | `/dashboard` | Existing next priority plus explicit assistance |
| Explore Canada | `/strategy` | General exploration; optional owned occupation/province projection |
| Assessment | `/strategy#assess-my-options` | Explanations, never provider-owned numeric totals |
| Learning | `/profile?section=learning`, `/language-practice` | Evidence/practice distinction; Premium practice scope enforced server-side |
| Preparation | `/self/application`, existing Forms/Documents | Organization help; no automatic document intake |
| Updates | `/strategy#immigration-updates` | Official reference versus explanation distinction |
| Full Assistant | `/chat` | Explicit question; no automatic profile fetch or conversation replay |

Document generation and document review retain their separate, existing authorization, request schemas, explicit content submission and export/persistence boundaries. Their generic copilot cards share the new UI, but their document operation contracts are not collapsed into general chat. Onboarding/profile assistance uses the same bounded component. No new automatic document or household transfer was added.

## Minimum context and ownership

`assistant_context.build_assistant_context` performs read-only owned queries. It does not call the old eager strategy/career/citizenship builder, seed questions, initialize cases, read documents, read household members or collect intake. The server resolves the current entitlement and either the explicit owned case or the existing active case. A foreign/missing explicit case returns 404; there is no fallback to another case. Invalid explicit frontend case IDs are rejected before transport. Practice scope requires the existing language-practice entitlement, including expiry checks.

The legacy `profile_found` response flag retains an owned ID-only presence check. It does not require sending profile contents to the provider.

The provider receives the question, an allowlisted workspace, an owned application type where available, and—only for career/exploration—bounded user-reported occupation/province strings. It does not receive names, contacts, case titles/IDs, household facts, document bodies, numerical CRS evidence or browser history automatically. These strings and any text the user explicitly supplies remain untrusted data under the existing system containment contract.

Account/token changes, active-case changes, relevant data invalidation, navigation, logout and unmount invalidate in-flight UI delivery. The API interceptor additionally guards chat responses with the existing case/revision boundary. No client-side entitlement is accepted as authority. No new record-writing endpoint or migration is introduced.

## Next-action contract

Dashboard, preparation and detailed roadmap keep `normalizePreparationFacts`, `selectPreparationAction` and existing session/case-scoped priority choices. The preparation profile predicate now reuses `profileState` instead of maintaining a second field list. `languageEvidenceAction` supplies the same missing, unavailable and needs-review actions to preparation and learning. Assessment retains its deterministic evidence-gap presentation and reconciliation; it does not delegate scoring or eligibility to next-action ranking. Learning projects its already loaded evidence into the shared action, adding no requests. There is no new task engine, deadline, progress percentage or automatic preference write.

## Career screenshot investigation

The quoted Ontario 98 / Nova Scotia 80 image is the **before** capture at `sprint-5/before/en-1440-career.png`, not the corrected Sprint 5 after state. Its synthetic account used recorded experience of three years. The old service at `034e8b3` used static province base weights, occupation-category matches, experience/education/language/preference heuristics and a cap of 98. “High/Moderate” came from score bands. The wage display added the experience adjustment to static ranges: Ontario 25–48 became 28–51; Nova Scotia 21–39 became 24–42. Pathways were the first two names in each hardcoded province list. They were not a current availability or suitability assessment.

Job Bank was an external search/reference destination. The Statistics Canada/Open Government link was labelled as a planned ingestion source in the old code, not evidence that those wages had been imported. The synthetic account and external reference badges did not make these numbers official labour-market data. The separate configured XML feed was optional and entitlement-limited; `premium_locked` meant restriction, not proof of zero vacancies.

Sprint 5 already stopped executing this arithmetic in the API and removed its numeric/ranking/pathway UI. Sprint 6 preserves that correction and adds an explicit methodology disclosure: geographic scope is the labelled province/territory, preferred locations sort first, no wage/demand reference period is verified, and official searches differ from postings. The existing career engine, provisional NOC lookup and owned saved jobs remain. Backend regressions verify the heuristic scorer is not invoked, unsupported values stay unavailable, missing-location postings are not assigned to arbitrary provinces, and saved references retain ownership. Legacy private helpers remain import-compatible; they are not a current-data source or a public recommendation engine.

## Immigration Updates and resource presentation

The historical Updates/processing-time deep links now enter a dedicated workspace. Searchable official-reference cards, historical draw categories, the existing processing explorer and existing versioned program references are separate views. Publication/effective dates are shown only when supplied; reference cards explicitly say when they are unknown. No new announcements, imports, feeds or refresh jobs are created. Official links are the useful fallback; inaccessible data is not “no policy changes.”

`OfficialResourceCard` consolidates duplicated provenance markup. Source state stays visible, dates are localized with explicit UTC where known, unknown time zones remain unknown, and raw timestamps/technical identifiers stay in expandable details. Unsafe source links are not clickable. Finder saved-resource rows use the owned case title and human-readable acquisition date. Retrieval is not eligibility review or proof of current designation. Synthetic fixtures exist only in local tests; production seed/import guards remain unchanged.

## Availability and performance boundaries

`FeatureAvailability` separates current access, required plan, purchase availability and Checkout availability. Career, practice and the citizenship mock lock share it. Premium purchase remains unavailable, public paid Checkout remains disabled, and existing paid access is honored. No price, Stripe setting, model, credential, entitlement definition or usage limit is changed.

Existing usage accounting still records available token usage and marks cost unknown without a measured value. Optional operational logging records only feature enum, status, total operation duration and serialized context byte size; it omits requests, responses, identifiers and exception bodies. No raw payload is logged for this measurement. Provider timeout remains 45 seconds and completion cap 1,800 tokens; the client wait is bounded at 55 seconds. Rapid duplicate submission is guarded in the shared hook. No automatic retries are added.

Browser measurements record request counts by workspace and payload sizes without storing text. Provider-success screenshots are explicitly synthetic mocked responses; real unavailable-state checks run with the local test provider key absent. Mock latency and mock token counts are not production estimates. Genuine provider latency, failure rate, token usage and cost were not measured in this sprint, and no live provider expense was incurred.

See `LANGUAGE-MAPPING-REVIEW.md`, `README.md`, the sanitized result files, and the offline screenshot gallery. The main backlog retains Sprint 7/8 commercial design work; this sprint does not redesign household, forms, documents or agent/client workspaces.
