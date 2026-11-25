# Sprint 5 — discovery and learning implementation

Baseline: `034e8b3b4bd30be8fe350ce3f5651f37b64d1ab3`, branch `codex/commercial-experience-v2`.
Local implementation only. Production commercial baseline `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d` is untouched.

## Design decisions

Explore is a destination-first workspace that works without a selected immigration objective. Original CSS landscapes, concise cards and regional filters provide a visual entry point without external image downloads. All 13 provinces and territories have direct settlement references and connected career, education and language actions. Regional groupings organize navigation; they do not rank destinations. Québec has an explicit separate-process notice. No living costs, wage estimates, active immigration streams or suitability scores are invented.

Language & Education separates practice, user-recorded education and qualifying language evidence. The hub summarizes only selected server records, dates and recorded usability. Its evidence section embeds the existing editor; historical editor URLs continue working. Explicit selection remains required. Education labels do not establish foreign equivalency, and DLI designation does not establish program-specific PGWP eligibility.

Career research reuses the existing API, NOC lookup, optional configured feed adapter and saved-job model. The previous heuristic demand/wage/score output is no longer executed by the API. Results are official searches or actual configured-feed listings, with explicit kind labels and source availability. Province preference changes ordering, not eligibility. Matching is submitted explicitly, without an automatic career POST during browsing. Unsafe or locationless feed entries cannot become province-specific listings. No provider feed is enabled by this sprint.

Practice reuses existing prompts and server sessions. Confidence is optional and blank by default; an actual zero is retained. Recent history means the last 25 saved sessions, not an all-time completion metric. Learners can start, save, review saved responses and continue practice; no new grading engine or benchmark conversion is introduced. Citizenship reuses the unchanged question bank, answer ordering, submission and progress records. Practice outcomes are labelled as practice, not official test results.

Native links, visible focus styles, wrapped nested navigation, 44px primary controls and responsive grids support keyboard and narrow viewports. Account boundaries use the existing scoped lifecycle component with an optional view key; its default preparation behavior is unchanged. Account-owned requests additionally reject late responses after an identity/token change. Account-owned learning records are not incorrectly discarded when only the active case changes.

## Route and feature map

No App route is added, removed or renamed. The 39-route contract and all 23 historical navigation targets remain intact. The primary Language & Education item gains a presentation-only workspace destination while retaining its historical evidence path.

| Capability | Entry / retained destination | Implementation and ownership |
|---|---|---|
| Explore Canada | `/strategy` | DiscoveryWorkspace; existing profile read only |
| Province/territory discovery | `/strategy?discovery=provinces` | 13 original metadata cards; search/region filters |
| Destination detail | `/strategy?province=QC` and other codes | Settlement references and connected tools; no preference write |
| Career/NOC research | `/career-match` | Existing career API; actual occupation/NOC; Free 2 / entitled 6 locations |
| Province-job discovery | `/province-job-match` | Existing external job-search capability; no embedded remote iframe |
| Saved opportunities | `/career-match/saved` | Existing owned server persistence and deletion; Pro/Premium gates retained |
| Learning hub | `/profile?section=learning` | LearningWorkspace; recorded profile and language records |
| Actual language evidence | `/profile?section=learning&learning=evidence` | Existing StructuredLanguageEvidence editor and selection rules |
| Historical evidence editor | `/profile?section=language#language-evidence` | Preserved; navigation to the learning hub added |
| Education | `/profile?section=learning&learning=education` | Recorded qualifications, ECA references and study preparation |
| English/French practice | `/language-practice?target_language=en` / `fr` | Existing prompts/sessions; Premium entitlement retained, purchase unavailable |
| DLI/institutions | `/official-finders?tab=schools` | Existing validated API and permitted external-reference fallback |
| Test centres | `/official-finders?tab=tests` | Existing filters, pagination, provenance and case shortlists; official provider directories |
| Citizenship | `/citizenship`, `/citizenship/quiz`, `/citizenship/progress` | Existing question bank, modes, answers and persisted attempts |
| Assess My Options / CRS | `/strategy#assess-my-options` | Existing deterministic workspace, withholding and stale-result guards |
| Hypothetical language changes | `/strategy?assessment=simulations#assess-my-options` | Existing simulation; no qualifying evidence mutation |
| Program/settlement references | Existing `/strategy#...` deep links | Legacy sections retained; restricted datasets remain unavailable honestly |
| My Preparation | `/self/application` and existing forms/documents/household/case routes | Preserved; useful 8-request overview retained |
| Immigration Updates | Existing historical navigation destination | Preserved; no imports or refresh jobs |
| AI Assistant | Existing historical navigation destination | Preserved; AI contract/content containment regression suite |

Handoffs retain non-private case/source context while stripping raw private text, prompts and obsolete panel parameters. Existing case-scoped finder shortlists explicitly use the requested case; practice and saved jobs remain account-owned. Browsing, saving practice and filtering destinations do not change authoritative preferences, household records or actual test selections.

## Deliberate limits

No restricted DLI, test-centre, draw or processing-time import; no new scheduler; no live provider query during automated acceptance. External provider country/region selection remains on official directories where the local API has no supported country parameter. No fabricated appointment, address, salary or job count fills that gap. Original source access does not establish redistribution rights.

Premium remains unavailable for purchase. Existing valid Pro/Premium rights continue to be honored. Paid Checkout, billing resources, production, database schemas and AI policies are unchanged.

The ten requested Sprint 4 consistency findings are carried forward in the main commercial-experience backlog for Sprints 6–8. This sprint does not redesign household management, Forms Studio or the document-generation engine.
