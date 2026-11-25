# NorthBridgeAI 2.0 Sprint 2 — command centre

Local branch: `codex/commercial-experience-v2`. Parent: `85d165f979ad34d49f89fb0469f8979d86a65ca7`. Production baseline remains d7fb60d; this work is not pushed or deployed.

## Delivered

- A new personalized command-centre composition, objective-specific context and discovery, evidence-supported priority, preparation/document facts, roadmap and contextual AI entry.
- Overview plus the six core capabilities immediately visible, shared meaningful icons and secondary tool groups. All 39 route declarations and 23 historical targets preserved; Roadmap is a new anchor only.
- Human EN/FR missing/unavailable/added/review language, without claiming verification, eligibility, official language results or a calculated CRS total.
- A tested session-scoped read coordinator and safer shell/banner refresh behavior. The measured profile burst is coalesced; fresh case validation and the existing entitlement authority remain.
- Repeated shell Upgrade controls removed; no billing contract or payment setting change. [Pricing-layout specification](PRICING-LAYOUT-SPEC.md) only, with mandatory disclosures preserved.

## Review the evidence

- [Before/after full-resolution gallery](gallery.html): **65 pairs**, English/French desktop/mobile and English tablet; new/incomplete profiles, completed profile fields, PR/study/work/visitor/family, Free/valid Pro, navigation, citizenship practice, error and unavailable states. Actual conditions and image hashes are included.
- [Dashboard-to-source mapping](DASHBOARD-SOURCE-MAPPING.md), [context architecture](CONTEXT-ARCHITECTURE.md), [design decisions and deviations](DESIGN-DECISIONS.md).
- [Implemented navigation mapping](NAVIGATION-MAPPING.md): primary capabilities and all secondary destinations in EN/FR.
- [Request counts and readiness timings](REQUESTS-AND-PERFORMANCE.md): 35 normal dashboard samples; request counts [10] → [8]. Median local readiness 1088 → 1055 ms. Timings are observational, not production performance claims.
- [Exact changed files](CHANGED-FILES.md), [validation](VALIDATION.json), [capture conditions](CAPTURE-CONDITIONS.json), [image manifest](SCREENSHOT-MANIFEST.json).

## Tests and limits

**30 frontend contracts passed. The broad suite passed 59 browser functional regressions and 5 capture sessions. After the local mobile developer-panel reposition, 13 targeted functional rechecks and 5 refreshed capture sessions passed. Five baseline capture sessions passed.** Rechecks are not counted as new unique tests. Browser coverage includes all primary capabilities and historical menu targets, desktop/tablet/mobile EN/FR, session/history/hash focus, Free/Pro/Premium and disabled Checkout, profile-write invalidation, delayed-account/profile/context isolation, existing case/Forms races, language evidence and deterministic CRS. New computed contrast checks, accessible-name/heading/touch-target checks, unobstructed primary-link hit testing and accessibility-tree snapshots supplement existing forced-color, reduced-motion, skip-link and focus-trap coverage.

No backend or HTTP contract changed, so no additional backend suite or migration was required. No production customer data, live provider, payment, official import or scheduler was used. Local synthetic accounts use loopback isolation. No new library or external font was introduced. Manual screen-reader verification remains outstanding. Lint passed with zero errors or warnings. The final local production-mode build passed through the Playwright webServer command; see [execution checks](EXECUTION-CHECKS.json) and [frozen source hashes](SOURCE-HASHES.json).

The new tests were established before read optimization. Preliminary visual runs were stopped to fix CSS inheritance and an introduced French encoding issue; final evidence comes from the corrected build. Earlier exploratory/interrupted runs are not counted as passing acceptance. The profile/case authorities, consent terms, scoring rules and billing activation gates were not weakened to obtain passing results.

All raw capture/test tooling remains at `C:/Users/sidib/.codex/visualizations/2026/11/08/01a1b8f6-ebe3-70a0-a188-a568d7cd4882/commercial-command-sprint2-evidence`. No authentication headers, tokens or trace archives are committed in this review package. Review the visual composition and labels before any separate deployment decision.
