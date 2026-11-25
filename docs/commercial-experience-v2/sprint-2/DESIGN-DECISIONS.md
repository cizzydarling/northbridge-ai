# Design decisions and deviations

## Substantial composition change

The dashboard is rebuilt around a personalized welcome, a compact light planning-context strip, one prominent next action, a contextual AI entry, objective-specific assessment/research summaries, preparation facts, a plain-language roadmap and six connected workspace links. The old oversized decorative hero and repeated administrative cards are replaced by a restrained light canvas, sans-serif hierarchy, shared icons and section-level separation. No fabricated progress metric is used to make an empty account appear active.

Overview plus all six core capabilities are always outside expandable groups. Secondary tools retain their original URLs under expandable groups; icons use one shared SVG component. Strategy remains the existing Explore Canada destination with a strategy/reference hint; no duplicate Strategy page. Roadmap is a dashboard anchor, not a new route. Forms, Documents, generator, review, household, cases, careers, citizenship, language practice, admin and resource destinations remain reachable. Local-only development plan controls were moved out of the fixed mobile footer into the scrolling menu so they cannot cover primary capabilities; their functions remain available. Final UI tests verify that all seven primary links are within the viewport and directly hit-testable.

The sidebar, header and mobile account panel no longer repeat Upgrade/assistant controls. Existing Plan & Billing navigation and account controls remain. Premium remains unavailable for purchase; legitimate paid access remains valid. Pricing is not redesigned: the separate pricing-layout specification preserves all mandatory disclosures.

## Evidence and architecture boundaries

Objective-specific views use the five existing planning case types. General exploration is a neutral fallback, citizenship remains practice, and default PR workspace creation is not described as an explicit user decision. No Express Entry score or program recommendation is automatically requested. No new API, migration, assessment rule, AI contract or entitlement source is introduced.

The shared read coordinator is a small bounded transport layer, not a second editable data store. It addresses the demonstrated three-profile-read initial burst. Active case is never TTL cached: the second sequential context check remains fresh. Layout and banners guard session ownership, profile-write notifications and context invalidation. Error/unknown states never become fabricated empty records.

## Visual review corrections

Full-size review found inherited legacy hero/link CSS making new context/AI text low-contrast and expanding a context icon. Explicit scoped selectors now outrank those rules without changing stable feature pages. Computed browser contrast regressions cover the context title, AI heading and AI link in six EN/FR viewport combinations. A separate review found UTF-8 corruption introduced in legacy shell strings during editing; original accents were restored and source/browser encoding checks added. The encoding check was narrowed to permit legitimate French words such as Âge.

Full-resolution desktop, tablet and French mobile views were inspected directly, including viewport-sized captures rather than only gallery thumbnails. The gallery retains original dimensions and opens images at native size. Manual screen-reader testing remains outstanding; automated landmark, accessible-name, heading, touch-target, contrast and keyboard checks are bounded coverage rather than a WCAG certification.
