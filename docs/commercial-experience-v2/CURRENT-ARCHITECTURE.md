# Current architecture

Baseline: `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d`. Branch: `codex/commercial-experience-v2`. Discovery date: 2026-11-24.

This is a specification, not an implemented redesign. Production public pages were inspected without signing in or submitting data. Signed-in evidence uses isolated local synthetic accounts, English Free and French Pro fixtures. No production customer records, deployments, billing settings or official-resource activation were changed.

## Evidence and limits

Inventory: 461 tracked frontend/backend/documentation files; 39 route declarations including fallback; 23 source navigation entries including conditional administration (22 ordinary entries); 115 frontend source modules. FastAPI registers 26 routers. Local OpenAPI exposes 103 paths and 126 HTTP operations with 83 component schemas. Static inspection finds 166 endpoint decorators across route files, including unmounted legacy code: these are not 166 active endpoints. API client has 190 exports, including helpers. There are 34 model tables; Alembic is additional. These are local source/runtime counts, not a new production database audit.

Rendered evidence: 12 production public screenshots and 104 local screenshots, four successful inspection sessions (EN/FR × desktop/mobile). No sampled page had horizontal viewport overflow or an unsettled loading state. This does not certify every interaction, viewport, accessibility requirement or feature. Local screens contain development plan controls; they are not production defects. External Job Bank frames were replaced with an explicitly labelled local capture placeholder; no live job results were simulated. Local official-resource fixtures are synthetic. Real AI, payments, email and production storage were not exercised.

The in-app browser backend was unavailable; captures used a separate headless Chromium process. See SCREENSHOT-EVIDENCE.md and the machine-readable inventory. Previously accepted production/application/sandbox tests are historical supplied evidence, not rerun here.

```mermaid
flowchart LR
  Browser[React / Vite / Router] --> Guard[JWT + BootstrapGate]
  Guard --> Shell[Layout + route pages]
  Shell --> API[api.js Axios client]
  Shell --> Access[entitlementStore + useBillingAccess]
  API --> FastAPI[FastAPI modular monolith]
  FastAPI --> Domains[Owned cases / profiles / language / preparation]
  FastAPI --> CRS[Versioned deterministic CRS]
  FastAPI --> AI[AI contract and scoped context]
  FastAPI --> Integrations[Stripe / email / S3 / official adapters]
  Domains --> PG[(PostgreSQL / SQLAlchemy)]
```

## Frontend ownership and boundaries

- `frontend/src/App.jsx`: lazy page imports, public-only root/auth, protected routes, bootstrap/disclosure/profile gates, route prefetch. `/strategy` and `/strategy/simulator` import PlanningStrategyPage; retained StrategyPage/StrategySimulatorPage files are not the currently mounted pages.
- `components/Layout.jsx`: desktop sidebar, mobile drawer, account menu, locale, feedback, profile refresh and case hash navigation. Mobile focus trapping/Escape/focus restoration already exist. Navigation uses buttons calling navigate rather than semantic links.
- `api.js`: single Axios client, JWT transport, token-specific 401 invalidation, user updates and many feature exports. Preserve late-response protections when extracting modules.
- `entitlementStore.js`, `hooks/useBillingAccess.js`: external store with verification states and request tickets; unknown is not paid. No trusted localStorage paid-plan rehydration. Server remains authoritative.
- Pages own most data in useState/useEffect. Layout, dashboard and case banners can independently fetch profile/context. Bootstrap rechecks on pathname and user email. `saveCurrentUser` emits userUpdated; not every event means profile data changed. Measured optimization is justified; an alleged performance outage is not.
- `utils/activeCase.js` caches selection, not ownership. Server owns selected case. Token/session epochs and per-user/case next-action choices must survive the redesign.
- Shared UI exists in `components/ui/*`, PremiumWorkspacePrimitives and feature cards. Pages still mix shared controls, Tailwind utilities and global CSS classes. FormsPage and SelfDocumentsPage are large stateful feature modules, not reasons to rewrite their business logic.

## Backend and persistence

`backend/main.py` mounts domain routers. SQLAlchemy/Pydantic and owned query helpers already support a modular monolith. Profile, household, case participation, language evidence, SelfApplication saved forms, GeneratedDocument case/standalone drafts and SelfDocument uploads are separate concepts. Case drafts reuse GeneratedDocument with application_case_id; do not create a duplicate document database for a new workspace.

`household_service.resolve_application_context` can initialize household/self member, adopt legacy preparation and commit on GET. Do not assume an overview aggregation is side-effect-free simply because its HTTP method is GET. Preserve legacy compatibility and characterize this behavior before centralizing reads.

Current bootstrap returns user, profile-exists/complete, disclosure state and access; it is not a full dashboard DTO. Profile completeness is a check of required identity/profile fields, not evidence sufficiency or immigration readiness. Family size in context is organizational membership, not a legal family-size determination.

```mermaid
erDiagram
  USER ||--o| PROFILE : owns
  USER ||--o{ HOUSEHOLD : owns
  HOUSEHOLD ||--o{ HOUSEHOLD_MEMBER : contains
  USER ||--o{ APPLICATION_CASE : owns
  APPLICATION_CASE ||--o{ CASE_MEMBER : participation
  HOUSEHOLD_MEMBER ||--o{ CASE_MEMBER : selected
  USER ||--o{ LANGUAGE_ASSESSMENT : reports
  USER ||--o{ LANGUAGE_SELECTION : selects
  USER ||--o{ SELF_APPLICATION : saves
  APPLICATION_CASE ||--o{ GENERATED_DOCUMENT : scopes
  USER ||--o{ SELF_DOCUMENT : uploads
  USER ||--o{ BILLING_TRANSACTION : records
```

Diagram expresses domain ownership, not a claim that every edge is declared as an ORM relationship or FK. Exact declared relationships and files are in FEATURE-INVENTORY.

## Deterministic assessments and AI

`POST /assessments/crs` computes authoritative application estimates, independent of generated text. Current rules service chooses a version and effective date; missing/ambiguous evidence withholds a score. Saved preparation facts can legitimately contain score=None. Simulator preparation is explicitly unreleased; do not expose old calculators as a shortcut.

Strategy service currently provides informational preparation and program references, not verified eligibility findings. journey_service returns an organizational placeholder before retained unreachable legacy progress logic: do not revive unsupported percentages. `ai_routes` uses ai_orchestrator, owned context and chat_contract JSON/safety boundary. Date normalization, prompt-injection protections and honest provider-unavailable fallback remain required. Request-scoped computation context already reuses work safely; do not replace it with global personal-data caching.

## Integrations, trust and commercial containment

S3/local document storage with ownership locators; OpenAI through a bounded contract; Stripe checkout/webhooks/portal/reconciliation; email receipt/agreement tracking; official-source adapters/snapshots with checksum, provenance and expected-head promotion; NOC taxonomy and external Job Bank frame. Redis/rate-limiting and observability are infrastructure concerns, not a new service split.

Public Checkout stays disabled. Pro remains CAD $39 every 30 days under the commercial baseline; Premium is unavailable to purchase. Preserve signed webhooks, cancellation and existing entitlements even when new purchases are disabled. Official-data redistribution/import/refresh gates remain closed. Agent/client modules are retained outside the individual transformation.

## Verified problems versus hypotheses

Verified: long 22-item individual navigation, multiple labels reaching the same strategy page; serif workspace headings mixed with declared Inter stack; repeated Upgrade entry points; fragmented translation sources despite equal 672-key EN/FR JSON sets; placeholder simulator; dashboard next action can suggest resource availability while language evidence is not confirmed. Screenshots show the latter state, not a numerical assessment failure.

Code-supported risks requiring measurement: redundant profile/context calls, stale standalone context banners, repeated intake editing and inconsistent invalidation. No cross-user leak or P0 outage was established by this discovery. Source duplication does not prove runtime duplication: retained client/legacy pages are explicitly separated in the inventory.
