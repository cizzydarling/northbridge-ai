# Sprint 3 — connected assessment

Local branch: `codex/commercial-experience-v2`. Parent: `b0e353a1fbc37f96a145d046c70f062487301276`.

This change is local only. Production, billing, official-resource imports and migrations are outside this release.

## Route and feature compatibility

`App.jsx` and the 39 route declarations are unchanged. The 23 historical navigation targets remain in the existing registry. The seven primary navigation links (overview plus six capabilities) remain visible. No agent/client workspace changes.

| Existing destination | Behaviour |
|---|---|
| `/strategy#assess-my-options` | Connected assessment overview |
| `/strategy?assessment=overview/eligibility/crs/noc/pathways/simulations/strategy#assess-my-options` | Seven URL-addressable sections; slash-separated values here describe alternatives, not a literal URL |
| `/strategy/simulator` | Detached deterministic comparison, same route and engine |
| `/strategy`, `#processing-times`, `#program-references`, `#immigration-updates`, `#official-resources`, `#study-preparation`, `#saved-preparation` | Existing Explore Canada and direct tools retained |
| `/profile?section=language#language-evidence` | Existing four-skill evidence and selection |
| `/career-match` | Existing career matching |
| `/forms?case_id=…`, `/documents`, `/documents/generator?case_id=…`, `/self/application` | Existing preparation, ownership and export/generation access rules |
| `/household`, `/applications`, `/chat`, `/citizenship/quiz`, `/language-practice`, `/official-finders` | Existing supporting workflows |

Tab links retain unrelated query parameters. Native links support Back/Forward, keyboard navigation, focus indication and `aria-current`. Criteria and pathways reuse `ProgramReferences`; CRS and declarations reuse `CrsReadiness` and `CommercialCrsWorkspace`. No old heuristic eligibility/strategy engine is reactivated.

Study/work/family/visitor objectives receive their existing objective-specific resource link on overview. CRS remains an explicitly optional Express Entry tool for these objectives. Unsupported personal eligibility, intake and recommendation findings remain unavailable.

## Data sources

| Surface | Existing source | Authority and limits |
|---|---|---|
| Case/objective/household | `GET /application-cases/context` | Validate owner and case identity; household size is not qualifying accompanying-spouse evidence |
| Recorded facts/NOC/duties | `GET /profiles/me` | User-entered; recorded code is not independently confirmed |
| Language status | `GET /language-assessments` | Selected owned records; missing, unusable and unavailable remain distinct |
| Ranking declarations | `GET /preparation/cases/{id}/crs-inputs` | Separate saved declarations, which may differ from the profile; revision editor retained |
| Numerical estimates | `POST /assessments/crs` | Server-selected owned language evidence and deterministic `current_crs`; AI totals never used |
| Criteria/PNP | Existing `/program-registry?browse=true` | Dated references, source links, review status and unverified intake; no personal eligibility finding |
| NOC suggestion | Existing `POST /noc/suggest` | Explicit action; heuristic text/duties similarity; never writes profile |
| Strategy | Existing `GET /self/strategy` | Informational containment, existing server entitlement filtering; no competing decision engine |
| Explanation | Existing `POST /ai/chat` | Current authenticated server context and existing contract; general explanation, no AI score or best-pathway selection; fallback labelled |

Overview does not automatically run an assessment, NOC suggestion, strategy or AI request. Program references load only when their section is opened. No restricted data source is imported or enabled.

## Actual and hypothetical separation

Both sides use the existing deterministic service. Age, education, spouse status and scalar Canadian/foreign work-year assumptions are detached copies; date-based work periods take precedence. Qualification flags remain unchanged. Missing spouse or work evidence still withholds the score.

The only backend contract extension is optional `assumed_first_language`, using the existing strict four-skill `Skills` schema. It requires an explicit scenario and declared first language. All four benchmarks are needed for usable hypothetical evidence. The scenario alone receives a deep-copied transient language context with no record ID and `hypothetical_assumption` provenance. The baseline still uses server-selected actual evidence. Returned scenario status explicitly says `hypothetical_not_actual_evidence`.

No test record, language selection, profile, case or saved declaration is changed by comparison. A missing actual baseline prevents a numerical difference even if a hypothetical side is calculable. Future dates and unsupported rule/evidence combinations retain existing withholding. Persistent scenarios and premium analytical exports retain their server release and access gates for every plan.

Changing comparison fields clears the old calculated result and invalidates any pending response. Results are memory-only, not a persisted cache. They are discarded on evidence/context/session/entitlement changes. Navigation alone does not rerun owned reads.

## Context safety

The hook composes the existing API and read pool; it adds no context provider or entitlement authority. It validates context first, loads profile/language/declarations in parallel, then deliberately rereads current context without a TTL cache. Owner, token, generation and component lifetime guard all published results. Case mismatch fails closed.

Profile/household/language/preparation mutation events, active-case events, bootstrap, auth/storage events, focus and visibility invalidate the view. Profile refresh events bypass a settled short profile cache while preserving in-flight sharing. Existing authoritative entitlement-store changes also discard the view. Sub-actions independently check owner/session and reread current case before publishing; unmount cancels display of delayed responses.

## Design decisions

Navy context card, light evidence cards, wrapping native navigation, one contextual primary action and readable data tables. No invented completion percentages, eligibility gauges or approval predictions. The score table compares server-produced section totals and differences. Effective date/version/source are retained, with an accurate conditional-estimate status rather than a generic verification fallback.

The dashboard keeps its existing layout and request composition. Bounded refinements replace generic next-action text with the actual task, and improve missing-language/assessment labels in EN/FR. Premium remains unavailable for purchase and Checkout stays disabled.

## Operational rollback

There are no migrations or data-format writes. Do not deploy or push this sprint without authorization. Local rollback is the parent commit; no production action was taken. Clients omitting the optional scenario field retain the existing API response and behaviour. Reverting the route extension requires reverting the matching scenario UI; saved evidence remains compatible.
