# NorthBridgeAI 2.0 architecture foundation

Baseline: `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d`. Branch: `codex/commercial-experience-v2`. Discovery date: 2026-11-24.

This is a specification, not an implemented redesign. Production public pages were inspected without signing in or submitting data. Signed-in evidence uses isolated local synthetic accounts, English Free and French Pro fixtures. No production customer records, deployments, billing settings or official-resource activation were changed.

1. [CURRENT-ARCHITECTURE](CURRENT-ARCHITECTURE.md)
2. [FEATURE-INVENTORY](FEATURE-INVENTORY.md)
3. [ROUTE-MAPPING](ROUTE-MAPPING.md)
4. [TARGET-ARCHITECTURE](TARGET-ARCHITECTURE.md)
5. [DESIGN-SYSTEM](DESIGN-SYSTEM.md)
6. [USER-JOURNEYS](USER-JOURNEYS.md)
7. [DASHBOARD-DATA-CONTRACT](DASHBOARD-DATA-CONTRACT.md)
8. [COMMERCIAL-EXPERIENCE-BACKLOG](COMMERCIAL-EXPERIENCE-BACKLOG.md)
9. [REGRESSION-PROTECTION-PLAN](REGRESSION-PROTECTION-PLAN.md)

10. [Current-state screenshot evidence](SCREENSHOT-EVIDENCE.md) and [labelled gallery](screenshots/gallery.html).

Supporting contracts: [source inventory](inventory.json), [actual local OpenAPI](mounted-openapi.json). These describe baseline source and synthetic runtime, not refreshed production infrastructure.

Recommendation: implement the bounded first sprint in COMMERCIAL-EXPERIENCE-BACKLOG: shared navigation registry, evidence-aware next action and honest commercial lock messaging; profile/context read dedup only after race and request-count characterization. No scoring, billing activation, migration or official-resource work is bundled. No confirmed P0 was established; proposed P1 work is product improvement, not a production failure claim.

This phase changes documentation only. No deployment, live billing change, source import or customer write was performed.

## Sprint 1 implementation

The foundation above describes the discovery baseline. The subsequent local application-shell implementation is documented in [Sprint 1](sprint-1/README.md), including the implemented navigation mapping, before/after gallery, tests and API request comparison. Production remains unchanged.

## Sprint 2 command centre

The next local implementation is documented in [Sprint 2](sprint-2/README.md): the command-centre dashboard, visible primary capabilities, shared read coordination, objective/source mapping, full-resolution visual comparisons, and focused pricing-layout specification. No production publication or billing activation is implied.
