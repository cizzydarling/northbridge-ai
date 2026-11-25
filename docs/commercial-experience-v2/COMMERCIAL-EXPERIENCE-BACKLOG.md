# Commercial experience backlog

Baseline: `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d`. Branch: `codex/commercial-experience-v2`. Discovery date: 2026-11-24.

This is a specification, not an implemented redesign. Production public pages were inspected without signing in or submitting data. Signed-in evidence uses isolated local synthetic accounts, English Free and French Pro fixtures. No production customer records, deployments, billing settings or official-resource activation were changed.

No confirmed P0 was established. Intentional unavailable simulator/resources and disabled Checkout are containment, not defects to bypass. Priority describes future product work, not authorization to implement or deploy. S: focused change; M: several coordinated surfaces; L: staged feature refactor. Estimates require implementation discovery.

## P1-01: Navigation overload

- **Verified problem:** 22 ordinary entries and repeated strategy destinations in Layout/captures.
- **Solution:** Single journey registry; grouped navigation, preserve all old URLs and anchors.
- **Routes/files:** App.jsx; Layout.jsx; locales; /dashboard, /strategy*, all nav routes.
- **Dependencies:** Route mapping and EN/FR labels.
- **Complexity:** M.
- **Regression risk:** Hidden feature/deep-link regression.
- **Acceptance:** All 39 declarations and 23 destinations mapped; same mobile/desktop reachability.
- **Required tests:** Route matrix, keyboard drawer, hash/query/back links.

## P1-02: Next-action evidence priority

- **Verified problem:** Dashboard shows language not confirmed but resource availability next.
- **Solution:** Explain known evidence gaps and prioritize actionable ones without treating unknown as missing.
- **Routes/files:** preparationNextAction.js; SelfDashboardPage; /dashboard.
- **Dependencies:** Dashboard DTO semantics.
- **Complexity:** S.
- **Regression risk:** Unsupported eligibility implication.
- **Acceptance:** Known missing/review evidence links to editor; unavailable read never becomes absent.
- **Required tests:** Normalizer unit cases, EN/FR dashboard, withheld CRS unchanged.

## P1-03: Profile/context read fragmentation

- **Verified problem:** Layout, page and context banner have independent fetch paths.
- **Solution:** Session-scoped in-flight dedup and explicit invalidation over existing API.
- **Routes/files:** api.js; Layout; ApplicationContextBanner; activeCase; dashboard.
- **Dependencies:** Measured waterfall and token/case epoch guards.
- **Complexity:** M.
- **Regression risk:** Cross-account stale data / auth regression.
- **Acceptance:** One shared in-flight read per identical scope; switching rejects late results.
- **Required tests:** Request-count characterization, account/case race and logout tests.

## P1-04: Premium purchase expectations

- **Verified problem:** Premium feature locks coexist with Premium unavailable.
- **Solution:** Consistent unavailable-for-purchase copy, preserve existing grants and gates.
- **Routes/files:** UpgradePrompt/Modal; PricingPage; featureAccess; language/career routes.
- **Dependencies:** Commercial baseline unchanged.
- **Complexity:** S.
- **Regression risk:** Accidentally removing paid access or enabling payment.
- **Acceptance:** No Premium purchase CTA; Pro day/30 and disabled Checkout unchanged.
- **Required tests:** Free/Pro/Premium fixture UI; checkout-scope and billing tests.

## P1-05: Preparation task fragmentation

- **Verified problem:** Forms, documents, saved work and generation have distinct entry points.
- **Solution:** Shared Preparation tab/header and resume metadata, keep domain pages.
- **Routes/files:** FormsPage; SelfDocumentsPage; SelfApplicationPage; CaseDraftWorkspace.
- **Dependencies:** Navigation registry + case context.
- **Complexity:** M.
- **Regression risk:** Wrong-case mutation / lost drafts.
- **Acceptance:** Each old route opens correct tab; revision and unsaved-change behavior retained.
- **Required tests:** Save/edit/duplicate/export/deletion ownership regressions.

## P1-06: Language/education discovery

- **Verified problem:** Evidence, schools, tests and practice spread across groups.
- **Solution:** Shared language/education landing section using existing links, not new assessment logic.
- **Routes/files:** Profile; OfficialFinders; LanguagePractice; Citizenship*.
- **Dependencies:** Approved terminology.
- **Complexity:** M.
- **Regression risk:** Practice mistaken for official test evidence.
- **Acceptance:** Every feature remains explicit; practice and evidence clearly distinguished.
- **Required tests:** EN/FR navigation, date validity, locked practice.

## P1-07: State/error semantics

- **Verified problem:** Feature-local loading/errors and counts lack one contract.
- **Solution:** Shared state primitives with missing/withheld/unavailable/locked distinctions.
- **Routes/files:** ui/Feedback; OfficialResourceCard; dashboard and finders.
- **Dependencies:** DTO states.
- **Complexity:** M.
- **Regression risk:** Source outage displayed as empty success.
- **Acceptance:** Each state has distinct copy/action; no unsupported zeros.
- **Required tests:** 503/403/409/empty fixtures and retry tests.

## P1-08: Translation ownership

- **Verified problem:** 672 locale keys match but inline and premium copy remain separate.
- **Solution:** Progressive feature key registry and terminology audit.
- **Routes/files:** locales/en.json; fr.json; premiumWorkspaceCopy; Layout/pages.
- **Dependencies:** EN/FR reviewer.
- **Complexity:** M.
- **Regression risk:** Changed legal meaning / truncated French.
- **Acceptance:** No touched inline customer copy outside registry except versioned legal text.
- **Required tests:** Key parity, rendered FR wrapping, retained consent snapshots.

## P2-09: Mixed component styling

- **Verified problem:** Global classes, Tailwind and premium CSS define overlapping controls.
- **Solution:** Map existing primitives to approved tokens, migrate touched surfaces only.
- **Routes/files:** index.css; premium-workspace.css; ui/*.
- **Dependencies:** Design approval + contrast review.
- **Complexity:** M.
- **Regression risk:** Focus/contrast loss and broad visual churn.
- **Acceptance:** Documented variants and visible focus; no global redesign in first sprint.
- **Required tests:** Visual/keyboard/contrast tests 320–1440px, zoom.

## P2-10: Large feature modules

- **Verified problem:** Forms and Documents contain many local states and mixed responsibilities.
- **Solution:** Extract owned feature hooks/adapters after behavior characterization.
- **Routes/files:** FormsPage; SelfDocumentsPage; api.js.
- **Dependencies:** Preparation journey acceptance.
- **Complexity:** L.
- **Regression risk:** Payload/save/ownership drift.
- **Acceptance:** API payloads and feature gates unchanged; smaller focused units.
- **Required tests:** Existing forms/documents/security suites; HTTP payload parity.

## P2-11: Placeholder roadmap

- **Verified problem:** journey_service immediate organizational return; legacy progress unreachable.
- **Solution:** Recorded task roadmap within Overview using normalized saved facts.
- **Routes/files:** journey_service; PreparationJourney; dashboard.
- **Dependencies:** DTO + evidence-based task rules.
- **Complexity:** M.
- **Regression risk:** Reactivating unsupported progress/eligibility math.
- **Acceptance:** No percentages/probabilities or artificial legal deadlines.
- **Required tests:** Known/unknown task fixtures; containment tests.

## P2-12: Read performance visibility

- **Verified problem:** Potential repeated reads not measured as a production outage.
- **Solution:** Sanitized timing/request-count baselines; aggregator only if justified.
- **Routes/files:** api.js; app_routes; scoped computation context.
- **Dependencies:** Privacy review; local measurement.
- **Complexity:** M.
- **Regression risk:** PII logging / implicit GET writes.
- **Acceptance:** No token/PII analytics; compare before/after request counts.
- **Required tests:** Performance parity + synthetic request waterfall.

## P2-13: Guide and upgrade competition

- **Verified problem:** Header/sidebar upgrade and guide entry points compete with workspace.
- **Solution:** One clear plan entry plus contextual locks; optional task-based guide.
- **Routes/files:** Layout; SOPGuideModal; FeatureGuidePopover.
- **Dependencies:** Journey/navigation design.
- **Complexity:** S.
- **Regression risk:** Hiding paid explanation or required notice.
- **Acceptance:** Guide dismissible/reopenable, pricing reachable, notices untouched.
- **Required tests:** First/return visit EN/FR mobile; focus restoration.


## Safe first implementation sprint

1. Characterize all route/anchor/query destinations and profile/context request counts; preserve baseline fixtures.
2. Implement P1-01 only: registry plus grouped semantic navigation, existing pages and paths unchanged. EN/FR mobile/desktop review.
3. Implement P1-02 and P1-04 as focused normalized-state/copy improvements. No assessment, tax, consent, Stripe or paid-feature rule changes.
4. Prototype P1-03 read dedup behind characterization tests; ship only if identity/case race tests and measured reduction pass. Otherwise defer it without holding the navigation/copy release.

Exit: all destinations reachable, no cross-user/case stale state, existing feature permissions intact, public Checkout still off, Premium still unsold, no migrations/backend scoring changes, no official imports, EN/FR keyboard and screenshot checks approved. Separate owner authorization required before any deployment. Do not bundle the large Forms/Documents extraction or a new overview endpoint into this sprint.


## Sprint 5 carry-forward — local visual review, November 25, 2026

Discovery and learning now compose the existing capabilities. This entry does not authorize deployment, billing activation or official-data redistribution. Keep the following bounded preparation refinements for Sprints 6–8; do not reopen the preparation architecture during Sprint 5.

| Sprint | Refinement | Preservation / acceptance boundary |
| --- | --- | --- |
| 6 | Legacy Household and case-management styling | Preserve SELF, primary applicant, membership and explicit participation. |
| 6 | Forms Studio information density | Keep existing definitions, save/resume, omission protection and export gates. |
| 6 | Consistent Document Generator styling | Preserve every supported type, saved revision and export operation. |
| 6 | Clear case versus standalone drafting context | Keep historical unassigned drafts separate; never silently rebind records. |
| 6 | Participant names where authorized | Resolve only members of the owned case; keep unknown associations explicit. |
| 7 | Consistent upload and file-removal controls | Actual file metadata differs from checklist status; preserve storage ownership. |
| 7 | Shared roadmap presentation | Reuse the existing task selector; no new readiness scores or deadlines. |
| 7 | Mobile information density | Improve touched surfaces without hiding supported actions or disclosures. |
| 7 | French terminology and progressive copy consolidation | Review EN/FR intent and native-control wording; no invented eligibility meaning. |
| 8 | Manual accessibility review | Screen reader, focus order, contrast, zoom and input methods; automated keyboard checks are not a substitute. |

Premium remains unavailable for purchase and paid Checkout remains disabled. Existing valid entitlements remain authoritative.


## Sprint 6 carry-forward — Sprint 7 commercial consistency

Preserve the previously scheduled Sprint 7/8 work. Source and availability corrections are implemented without a broad visual redesign.

- Career Match: finish legacy presentation consistency; no heuristic immigration ranking.
- Province discovery: deeper permitted editorial content, subject to rights review.
- Explore / assessment: reduce legacy overlapping reference workflows while preserving deep links.
- Language practice: improve interaction and prompt readability without adding a new learning engine.
- Official resources: consistent compact cards and saved-case context; retain detailed provenance.
- Mobile: compact information density and drawer usability testing.
- Language evidence: human-readable test names/dates and reviewed-rule versus user-evidence terminology.
- Commercial messaging: extend the shared availability component across remaining legacy purchase prompts.
- Manual screen-reader and keyboard review remains required; automated focus checks are bounded evidence.


## Sprint 7 final disposition — November 25, 2026

This is the final major commercial design implementation, based on Sprint 6 `831dc12`. No deployment, commercial approval or restricted-source activation is implied. See `sprint-7/DESIGN-AND-IMPLEMENTATION.md` and the single `sprint-7/SPRINT-8-ACCEPTANCE.md` checklist.

| Backlog item | Disposition |
|---|---|
| P1-01 Navigation | Implemented: seven top-level destinations, expandable six-workspace support hierarchy, historical 23/39 contracts, active parents and consistent breadcrumbs. |
| P1-02 Next-action evidence priority | Existing shared evidence selector preserved; compact dashboard, no parallel priorities or invented progress. |
| P1-03 Profile/context reads | Existing session-scoped dedup/invalidation preserved; five request budgets retained and remeasured. |
| P1-04 Premium expectations | Shared availability on legacy upgrade notices; new purchases unavailable, retained rights intact; separate founder proposal only. |
| P1-05 Preparation fragmentation | Shared section navigation plus focused case/standalone writing context; saved Forms/draft/export contracts retained. |
| P1-06 Language/education | Existing hub preserved; evidence names, localized expiry and technical details refined; independent-rule review remains a Sprint 8 gate. |
| P1-07 State/error semantics | Disabled draws distinguished from failures and empty results; official fallback links; failed profile read blocks saving. |
| P1-08 Translation | Touched EN/FR controls reviewed together, named participants separated from participation, technical identifiers moved to details. Existing co-located bilingual feature copy retained rather than a broad locale architecture rewrite. Native French editorial acceptance remains Sprint 8. |
| P2-09 Component styling | Implemented shared navy/light tokens, header, controls, cards, confirmation and upload treatment; agent scope excluded. |
| P2-10 Large modules | Focused shared header/confirmation/onboarding components extracted; broad Forms/Documents decomposition intentionally deferred as maintenance, not a release-blocking redesign. |
| P2-11 Roadmap | Existing recorded-task roadmap preserved and compacted; no readiness percentages, inferred eligibility or legal deadlines. |
| P2-12 Read performance | Local bounded counts and sanitized evidence preserved; no unsupported production speed claim. Library adds one owned-household metadata read to show authorized names, outside the five landing budgets. |
| P2-13 Guide/upgrade competition | Existing reopenable guide retained; redundant sales heroes removed, plan account entry and contextual locks remain available. |

All ten Sprint 5 carry-forward rows are disposed: Household/cases, Forms density, Generator consistency, case/standalone separation, authorized participant names, upload/removal, shared roadmap, mobile density and French terminology are implemented locally. Manual accessibility stays in Sprint 8 acceptance, without claiming it passed.

All Sprint 6 carry-forward rows are disposed: career provenance remains suppressed appropriately; original destination research prompts cover all 13 jurisdictions; Explore retains assessment compatibility without another primary implementation; shared language/practice presentation and official resource provenance remain; mobile/dock/composer behavior is tested; language metadata is readable; availability messaging is shared. No new major design sprint is proposed.

Remaining external acceptance is bounded: owner visual review, manual assistive-technology/zoom review, independent rules review, genuine provider measurements, security/performance release acceptance, deployment authorization, commercial/pilot gates and official-source reuse permissions. These are not represented as completed by local screenshots or mocks.
