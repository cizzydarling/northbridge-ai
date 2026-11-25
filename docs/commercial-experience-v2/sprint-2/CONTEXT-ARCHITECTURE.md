# Shared read coordination and isolation

## Demonstrated duplication

Sprint 1 captures recorded three `GET /profiles/me` calls on each cold dashboard/profile load. Layout subscribed to every userUpdated event and depended on the entire current-user object; dashboard/profile pages independently loaded the same server resource. Sequential active-case reads were different: overview deliberately rechecked context after its dependent reads to reject a case switch. That safety check is retained.

## Implemented boundary

`createWorkspaceReadPool` is a bounded, memory-only transport coordinator, not a new editable profile store or authorization owner. The existing API client uses it for profile and application-context reads only.

- Scope: exact current token plus current user ID. Scope changes clear entries and reject old success **and error** deliveries.
- Profile: shared in-flight request and at most a two-second successful read snapshot to coalesce the measured initial shell/page burst. Fresh reads bypass settled values. Each consumer receives its own cloned data snapshot.
- Application context: concurrent transport coalescing only. **No context TTL cache.** A sequential read is fresh, preserving overview/assessment/case-switch consistency checks.
- Bound: at most 16 read keys, no localStorage persistence, no entitlement records or new PII analytics.
- Mutations: relevant profile/context keys invalidated before transport and again on successful completion. This prevents a read started during a write from becoming the cached final state. Success events refresh mounted consumers only for the current authenticated session.
- Session lifecycle: login/token change, logout, account storage events, active-case changes and foreground refresh invalidate the appropriate scope. Global foreground invalidation is registered before component listeners, allowing readers to join one fresh request.
- Errors: no cached failure/empty substitution. Invalidated responses use a sanitized STALE_WORKSPACE_READ code; no old response body is exposed.
- Layout: profile identity depends on owner/token rather than object identity. Profile-write and return-to-window refreshes remain. Rendered identity is checked against its captured owner/token before use.
- Context banners: react to context/data/session changes and verify owner. A previous case is hidden while the refreshed context loads.
- Overview: same epoch/token/owner validation and fresh second context read as before. Hash-only Roadmap navigation does not refetch all data. Profile/case mutations and foreground return revalidate the data.

## Preserved authorities

JWT/session invalidation remains in the existing auth client and server. Bootstrap and entitlementStore continue to own verification tickets, unknown/error states and paid-access restoration. No paid state is inferred from profile or browser plan labels. Existing domain services still enforce every operation's owner, case and entitlement requirements. The coordinator changes neither HTTP payloads nor backend routes.

## Regression requirements

`workspace-reads.test.mjs` establishes concurrent sharing, isolated consumer snapshots, TTL expiry, force-fresh reads, sequential fresh context, rapid case invalidation, account switch, logout, failed old responses, write invalidation, error retries and cached-delivery invalidation in the same turn. Browser regressions cover the integrated profile mutation, delayed old-account profile, existing delayed case/saved-work races, session restoration, entitlement plans and logout behavior. Source-specific request counts and readiness timings are compared with the preserved Sprint 1 bundle, without claiming production latency improvements.
