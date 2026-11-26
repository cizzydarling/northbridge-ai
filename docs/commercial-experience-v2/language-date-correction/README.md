# Targeted P1 language-date correction

Baseline: `93fa89e81eb9014bee6f24ea0953274cea3690a4`; branch `codex/commercial-experience-v2`. The replacement candidate is the commit containing this package, with the complete SHA pinned in the external owner handoff after commit. This avoids placing a commit's own hash inside its hashed contents. No publication or deployment is authorized.

## Root cause and correction

The CRS route built selected language evidence using today's usability before resolving requested assessment date. Expired-today evidence therefore could not regain validity for an earlier supported date. The common payload helper also omitted the lower date bound.

The route now resolves one evaluation date and passes it through language_context to the existing assessment_payload helper. Both preparation-workspace consumers pass their resolved current date. Language list/create/select use explicit current dates. No competing service or validity implementation was introduced. Helper usability requires test_date <= as_of < expiry and complete supported raw mappings; unsupported or malformed raw payloads remain unusable. A future_dated status has an EN/FR label. Ownership queries, selection persistence and detached scenario isolation are unchanged.

Before: November20-expiry record evaluated November17 returned no EN/FR score. After: EN469 / FR494, age30 detached scenarios464 /489. On November20 and25 both withhold. Tests cover same-day tests, future records, before-test historical dates, default current evaluation, unsupported mapping, malformed scores, leap-day expiry, list/select ownership and detached benchmark assumptions without saving evidence.

## Evidence and applicability

Targeted:214 backend passed. One final affected-scope backend pass:597 passed. Frontend:49 contracts passed, lint passed, production build passed. Six rendered Chromium checks passed: new future-date EN/FR labels/disabled selection, connected EN/FR assessment journeys at390px and cold/warm workspace request budgets in both languages. No full1162-check rerun or genuine AI call. First the historical regression failed twice against baseline; an intermediate targeted run exposed null raw payload handling and passed after correction. Sandbox spawn EPERM was an execution restriction, resolved by authorized local test execution outside that restriction.

Existing unaffected database/storage, billing/entitlement, AI-provider22-call acceptance, exports, six axe scans and remaining browser journeys are reused, not newly rerun or counted here. Language-date behavior and its status rendering required revalidation and are superseded by this package. The final backend scope includes work normalization, language/profile compatibility, preparation route consumers and production-control guards. Frontend contracts verify39 routes and23 historical navigation targets. Request measurements retain budgets dashboard8, assessment6, preparation8, explore2, learning3 for cold/warm EN/FR. Historical Sprint8 measurements were preserved; new measurements are stored here.

No CRS point table, conversion threshold/edition, NOC membership, rule-review flag, work algorithm, invitation scope, entitlement/price, schema/migration, Stripe or production configuration changed. Model/migration and immutable rule-source diffs were checked empty. Release manifest uses staged Git blob hashes and includes the corrected files; offline preflight must pass on the clean replacement commit.

## Remaining independent reviewer questions

work-normalization-review.json retains contiguous364 days/1560h→0 years versus interrupted364 working days/1560h→1, with complete inputs. The outer first/last anniversary allows gaps to advance elapsed duration; this affects equivalent-time boundary histories, including high-wage duration thresholds. Controlling-rule interpretation of interrupted calendar accumulation, leap conventions and overlap handling remains required. No regulatory conclusion or algorithm correction was invented. If unresolved, propose withholding only ambiguous boundary-dependent numerical totals; no containment was applied and any reduced scope needs separate owner approval.

Independent review of the supported November rule versions, NOC schedule, language conversion/evidence assumptions, spouse/transfer factors and invitation-list limitations remains outstanding. Invitation eligibility is still not assessed; an ITA date-lock requirement flag is not an implemented invitation-date assessment.

## Manual accessibility and release authorization

The existing sprint-8/MANUAL-ACCESSIBILITY.md checklist remains pending for actual EN/FR keyboard, Narrator announcements, focus restoration, mobile and200% zoom. Rendered checks here do not replace manual screen-reader acceptance. No independent sign-off was fabricated. Software remains CONDITIONAL GO, publication/deployment blocked pending outstanding acceptance and explicit authorization of the new exact SHA. Paid activation is separate and remains blocked.

See acceptance-summary.json, targeted-backend-results.xml, final-backend-results.xml, browser-results.json, request captures and the updated sprint-8 deployment/rule-review documents. Exact changed paths are recorded in sprint-8/changed-files.json and external handoff. No merge, push, production change, Stripe operation or payment occurred.
