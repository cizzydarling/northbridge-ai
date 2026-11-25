# NorthBridgeAI 2.0 Sprint 1 implementation

Branch: `codex/commercial-experience-v2`. Parent/foundation: `cc8027492486f4b3c4f9edf5a4f98893b0870d28`; deployed application baseline remains d7fb60d. This is a local implementation, not a deployment.

## Completed changes

- One translated journey navigation registry and reusable desktop/mobile renderer. Expandable groups, native links, selected nested/hash/query destinations, preserved 39 routes and 23 old menu targets.
- Shared shell location/title component, scoped design tokens, visible focus states, readable wrapping and scrollable groups. Background shell is inert while the mobile modal is open; Escape, focus trap and trigger restoration are preserved.
- Evidence-aware next action: confirmed empty selection, unavailable/invalid selection and selected unusable results are distinct. Known empty profile fields can prompt review. Existing owned-case validation, user choices, saved-work priority and case-specific resume links remain. No CRS/eligibility logic or progress metrics added.
- Shared translated Premium-unavailable notice in affected navigation/dashboard/pricing surfaces. Existing valid access, Pro CAD39/day30, payment controls and billing contracts remain unchanged.

## Design decisions and deliberate limits

Reuse current Layout and stable feature pages. No duplicate Strategy, Settings, Roadmap or Language assessment page. Page context remains in existing CaseHero/ApplicationContextBanner where relevant: the shell adds no context request or new state authority. Existing entitlementStore, auth bootstrap, API client and server authorization remain untouched. No caching rewrite was needed for this sprint; API comparison measures request neutrality rather than claiming deduplication.

Tokens implement the proposed navy, secondary blue, canvas, surface, success and critical palette inside the signed-in shell only. Inter uses the existing/system fallback stack; no external font or component dependency was added. Existing branded display headings and workspace cards were retained. Existing LoadingState/Alert/EmptyState primitives continue to own their respective states; no competing feedback system was introduced.

## Verified tests

- Frontend contracts: **19 passed**, including six new navigation/evidence tests.
- Existing browser regression selection: **38 passed** (Checkout containment EN/FR × Free/Pro/Premium; deterministic CRS EN/FR; responsive workspaces; case/account delayed-response isolation; saved preparation; commercial navigation).
- New shell acceptance: **5 passed** after fixture correction; four EN/FR × desktop/mobile journeys plus valid Free/Pro/Premium and case switching.
- Capture sessions: **4 passed**, 65 current local page captures; **28 before/after pairs** in [gallery.html](gallery.html).
- `npm run lint`: **passed**, zero errors or warnings. `npm run build`: **passed**, 401 modules, 11.74 seconds. No backend or API contract changed, so backend suites were not repeated.

Initial browser run: 42 passed / one failed because the new synthetic paid fixture lacked a current paid period. Corrected the fixture using the existing loopback-only access setup before each paid transition; no application policy change. A preliminary capture run was stopped to correct its public-page readiness selector and avoid treating explanatory “loading” text as an active loading indicator. The final nine-session run passed with zero unexpected results. Initial evidence remains retained outside the repository; failures are not reported as product fixes. The sandbox initially blocked Node test-runner child processes; the authorized local run completed successfully.

## Accessibility and responsive evidence

Keyboard Enter/Space expands/collapses groups; semantic links retain modified-click behavior; active links use aria-current. Mobile checks cover focus wrapping, Escape restoration, session refresh, browser back/forward, hash focus and no viewport overflow at 390px. Existing EN/FR responsive tests cover 320/390/768/1440px, forced colors, reduced motion and skip-to-content. New capture pages all settled without horizontal overflow. Defined token contrast pairs pass 4.5:1: navy/white 16.52, secondary blue/white 6.84, sidebar text/navy 13.40, success/white 4.67, critical/white 6.57; see PRESERVATION-AND-CONTRAST.json. These are static pairs, not a computed-style audit. This is not a screen-reader certification or exhaustive WCAG audit; manual assistive-technology review remains appropriate before deployment.

## Evidence and remaining review

- [Navigation mapping](NAVIGATION-MAPPING.md)
- [API counts](API-REQUEST-COMPARISON.md) and endpoint-level JSON
- [Changed files](CHANGED-FILES.md), [validation](VALIDATION.json), [image hashes](SCREENSHOT-MANIFEST.json)

Capture environment is LOCAL TEST: synthetic EN Free / FR Pro, incomplete evidence, development plan controls, and fixture official resources. External Job Bank iframe is explicitly withheld. No real provider responses, live charges, production customer changes, official imports, push or deployment occurred. Public Checkout remains disabled; payment activation is outside this commit. Full raw reports remain in `C:/Users/sidib/.codex/visualizations/2026/11/08/01a1b8f6-ebe3-70a0-a188-a568d7cd4882/commercial-shell-sprint1-evidence` without printed credentials.

Review navigation labels and before/after gallery, then authorize any later release separately. No new implementation or commercial activation is implied by this review package.
