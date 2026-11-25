# Target architecture

Baseline: `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d`. Branch: `codex/commercial-experience-v2`. Discovery date: 2026-11-24.

This is a specification, not an implemented redesign. Production public pages were inspected without signing in or submitting data. Signed-in evidence uses isolated local synthetic accounts, English Free and French Pro fixtures. No production customer records, deployments, billing settings or official-resource activation were changed.

## Decision

Retain React/Vite, FastAPI and PostgreSQL as a modular monolith. Build on current domain services, entitlement store and request-scoped computation context. No new microservice, event bus, ORM or database migration is justified by this discovery.

```mermaid
flowchart TD
  Routes[Existing routes + one navigation registry] --> Shell[Journey shell and shared primitives]
  Shell --> Session[Session-scoped workspace read state]
  Session --> Bootstrap[Existing app bootstrap / entitlement verification]
  Session --> Owned[Profile + selected owned case + evidence]
  Shell --> Features[Feature pages and domain hooks]
  Features --> Clients[Typed domain API adapters over existing Axios]
  Clients --> Routers[Existing FastAPI domain routers]
  Routers --> Services[Owned domain services / CRS / AI contract]
  Services --> DB[(Existing SQLAlchemy models)]
```

## State ownership

| Data | Authority | Proposed frontend owner | Invalidation |
| --- | --- | --- | --- |
| Session/token | Auth server + current token epoch | Existing auth bootstrap boundary | Login/logout/password reset/token version |
| Entitlements | Billing access endpoint | Existing entitlementStore only | Existing tickets/events; never optimistic paid access |
| Profile | Owned profile service | Session-scoped profile read adapter | Successful profile/evidence writes, account switch |
| Active case and participation | application_case/household services | Workspace context keyed by user/session/case | Activate/archive/update/household mutation |
| Saved forms/drafts/uploads | Owned domain endpoints | Feature-local mutation state, shared summary reads | Successful mutation and revision conflict |
| CRS | Versioned deterministic backend | Result keyed by evidence/case/ruleset | Any relevant evidence change; stale result visibly invalid |
| Resource data | Provenance-aware adapters | Public source-key/locale cache | Version/freshness change; unavailable never cached as empty |
| AI conversation | Existing owned AI contract | Chat page, explicit context handoff | Account/case switch; no cross-user persistent cache |

Keep storage keys/session guards compatible. Cache keys must include authenticated identity/session epoch, active case, locale where content varies, evidence revision and ruleset where applicable. Never place JWTs, names or private document contents in analytics keys. Clear scoped state atomically on logout/account switch. Cancel or reject late responses. An error must not reuse another user's last successful state.

Start with in-flight deduplication for profile/context within the current session, not a new caching framework. Measure request waterfalls before choosing TTLs. Mutations invalidate explicit domains; do not broadcast every re-render as a user update. Authorization and entitlement checks remain server-side on every protected operation. No response cache makes a paid grant authoritative.

## Read aggregation

First adapt existing dashboard loaders and normalize their states (see DASHBOARD-DATA-CONTRACT). Only add a bounded `/app/overview` endpoint if measured repeated calls justify it. Reuse owned services; review GET initialization side effects first. Parallel independent reads, then verify case/epoch consistency. Partial failures should degrade individual panels, not erase trustworthy facts or show invented zeros. Do not query all document contents to count records.

## Domain boundaries

- Identity/account: authentication, consent, profile and billing account controls.
- Household/cases: ownership, participation, archival, revisions and active selection.
- Evidence/assessment: dated language results, validated inputs, versioned CRS; no AI score authority.
- Preparation: saved forms, case drafts, uploads, generation/review, export; shared metadata instead of duplicate stores.
- Discovery/intelligence: NOC/program references, careers, education, source freshness and honest unavailable states.
- Assistance: existing orchestrator/context builder and chat contract. Consolidate only truly duplicated execution paths after import/use tracing; retained unused helpers are not proof of double execution.

## Errors, performance and observability

Normalize UI errors as unauthenticated, forbidden/locked, validation, conflict, unavailable and unexpected. Preserve backend status semantics and sanitized messages. Add request correlation IDs and bounded durations without PII, prompts, tokens or document contents. Measure navigation-to-useful-content and request counts at desktop/mobile; do not promise an arbitrary percentage improvement. Preserve route splitting, idle prefetch, request-scoped computation reuse and storage ownership checks.

## Rollout boundary

First release is navigation/copy/read-adapter only behind local review; keep URLs and API contracts. Later extract Forms/Documents hooks one domain at a time. No scoring, billing, customer-data migrations, official-data activation or client/agent rewrite. Each future code release needs separate deployment approval. Rollback remains an application-only reversal while preserving server gates and existing subscription management.
