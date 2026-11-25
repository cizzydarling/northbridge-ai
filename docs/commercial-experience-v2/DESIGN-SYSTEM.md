# Design system specification

Baseline: `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d`. Branch: `codex/commercial-experience-v2`. Discovery date: 2026-11-24.

This is a specification, not an implemented redesign. Production public pages were inspected without signing in or submitting data. Signed-in evidence uses isolated local synthetic accounts, English Free and French Pro fixtures. No production customer records, deployments, billing settings or official-resource activation were changed.

## Current styles, before proposed changes

`frontend/src/index.css` declares navy #0B1F3A, action #1D4ED8, canvas #F8FAFC, white, success #166534, critical #B91C1C, muted #475569, border #CBD5E1, 8px controls and 12px cards. It also contains legacy Tailwind-composed input/button/card classes.

`styles/premium-workspace.css` adds navy/slate, gold #D9B878, ivory #F7F6F2, teal #247C79/#206F6D and Georgia workspace headings. Screenshot review confirms serif headings against sans-serif body/controls. The existing Inter stack declaration alone does not establish that a downloadable Inter asset is installed on every device. Audit computed fonts before delivery.

Existing accessibility includes skip links, focus-visible styles, mobile focus trapping, Escape and restore focus, minimum touch controls, reduced-motion and forced-color handling. Preserve and test these; do not replace them with visually similar inaccessible controls.

## Proposed token foundation (requires design approval)

| Token | Proposal | Role |
| --- | --- | --- |
| brand.primary | #0B1F3A | Navigation, strong text, primary action |
| brand.secondary | #315D8B | Secondary emphasis and links |
| surface.canvas | #F4F7FB | Workspace canvas |
| surface.card | #FFFFFF | Reading and form surface |
| status.success | #16836B | Success indicator, paired with text/icon |
| status.critical | #B42318 | Error/status, paired with text/icon |
| brand.accent | Existing gold, restrained | Optional continuity, never sole status signal |

These are proposals, not changes already applied. Test actual text/background pairs for WCAG AA (4.5:1 normal text, 3:1 large text and essential UI indicators). Do not assume white text on every success/accent color passes. Focus rings must contrast with both navy and white; use a two-color outline if necessary.

## Component contract

| Primitive | Required specification |
| --- | --- |
| Typography | Inter/system sans for UI; 14/16px body, line height 1.5; 24/32/40px heading scale; decide deliberately whether branded serif display headings remain. No forced global replacement in sprint one. |
| Spacing | 4/8/12/16/24/32/48px scale; 16px mobile page padding, 24–32px desktop; avoid page-specific near-duplicates. |
| Grid | Reuse 1180px content max; one column mobile, optional two-column content at sufficient width. Align current 900/1024px shell/content breakpoints after visual tests. Test 320/390/768/1024/1440px and 200% zoom. |
| Page header | Breadcrumb/group, single meaningful h1, short purpose, explicit case selector/context, at most one primary action. |
| Card | Heading, facts/status, optional action; no decorative score meters without data. Separate loading, no records and unavailable. |
| Buttons | Primary/secondary/tertiary/destructive variants, 44px touch target, pending state; links remain links. Preserve double-submit protection. |
| Inputs | Persistent label, help and field error via aria-describedby; EN/FR length tolerance; no placeholder-only label. |
| Tabs | Same-domain workspaces, URL/query state; keyboard arrows/Home/End, selected semantics, deep-link restoration. Links styled as tabs when navigating routes. |
| Navigation | One registry for desktop/mobile; semantic links, selected route/hash, collapsible groups retaining feature access; drawer trap/close/restore. |
| Tables | Header associations, readable stacked mobile rows or labelled scroll container; never clip actions. |
| Dialog/drawer | Labelled title, correct modal semantics, initial focus, trap, Escape except explicit critical operation, restore trigger focus. |
| Status | Recorded, missing, withheld, unavailable, locked, stale and saved-draft with text/icon. No red/green-only semantics. |
| Loading | Stable skeleton dimensions, aria-busy, bounded wait and retry; no empty-count flash. |
| Empty | Explain no saved records and relevant next action; do not imply source outage or failed eligibility. |
| Error | Preserve entered data, sanitized cause, retry/support route, conflict resolution; no stack traces. |

## EN/FR terminology ownership

Adopt one feature-key registry progressively; retain current 672-key parity and migrate inline/premium copy without deleting legal versioned text. Suggested pairs: Overview/Vue d’ensemble; Evidence/Éléments justificatifs; Saved draft/Brouillon enregistré; Estimate/Estimation; Unavailable/Indisponible; Not confirmed/Non confirmé. Product/legal review must resolve terminology before broad copy replacement. Practice scores never become official language-test evidence. Case membership never becomes a certified legal family-size claim.

## Verification

Visual snapshots EN/FR Free/Pro/locked Premium at desktop/mobile; keyboard-only auth→navigation→case→forms→logout; screen-reader headings/labels/live error announcements; contrast and focus checks; long French names/errors; reduced motion and forced colors. Screenshot viewport overflow checks passed only for the sampled 1440×1000 and 390×844 captures, not an accessibility certification.
