# Sprint 7 design and implementation decisions

Local branch `codex/commercial-experience-v2`, based on accepted Sprint 6 commit `831dc12d831ec6c91f8c112f366d805011448eee`. This is a local commercial-experience candidate, not a production deployment or paid-Checkout approval.

## One visual system

`commercial-system.css` maps the existing application shell and retained feature components to navy `#0B1F3A`, blue `#315D8B`, teal `#245D63`, canvas `#F2F5F9` and white. System-font typography avoids external dependencies. Shared headers, 12px surface radii, 44px controls, visible keyboard focus, accessible native disclosures and native confirmation dialogs replace competing hero styles on touched individual-user surfaces. Reduced-motion and forced-colour preferences remain supported. Agent content is excluded from the new commercial scope.

`CommercialHeader` is reused by Household, Cases, Forms, Writing, Review and Billing. Existing domain components and request contracts remain authoritative. No new profile provider, case model, assessment engine, entitlement system or AI service was introduced. Assessment typography changes through the shared scope; discrepancy, stale-result, breakdown, search, NOC and simulation behavior remains in its tested existing implementation.

## Navigation and compatibility

Overview plus six core workspaces are the primary destinations. Supporting features appear beneath expandable parents. The original 23-target registry and 39 route declarations remain intact, including historical hash/query links. Language evidence is a distinct child label; an active descendant highlights its parent without assigning two current-page links. Existing preparation section links preserve case and unrelated query parameters. Breadcrumbs show the core parent and current tool. Account/profile, billing, support and role-restricted administration remain reachable.

## Progressive entry, not fabricated completeness

Entry requires the user's actual given name, family name, current country and EN/FR preference. `workspace_ready` is an additive bootstrap field. The original 13-field `profile_complete` predicate remains unchanged; deterministic evidence requirements remain unchanged. Older completed profiles are PATCHed only for the four supplied fields. All 18 direct input fields from the old onboarding form remain available in the existing full Profile editor, including NOC suggestions, experience and education.

Seven starting objectives link into existing tools. Five correspond to existing application types. Exploration and citizenship do not create a case in the onboarding action. Case creation remains explicit at Enter workspace and preserves the Household V1 legacy-adoption invariant: the existing case API can adopt a default PR workspace before adding the chosen case. Study/work/family cases become active through the existing API. No schema migration or fake citizenship case is introduced. Objective selection resumes within the browser session; saved identity resumes from the server. Unsaved identity is not advertised as server-persisted. A failed profile read blocks saving and offers Retry.

## Focused preparation

Household cards separate actual names, relationships and case participation. Add/edit controls open on demand. Archive/removal confirmation explains retention without implying physical deletion. Cases have an explicit type/title creation form; participant choices remain explicit, and dependency eligibility is never inferred. Existing ownership/SELF/single-partner relationships remain backend-enforced.

Forms keeps every definition, six package choices, saved answer, omission-protection rule, validation, preview and download operation. Its oversized hero is reduced to application context and a package action. Preparation worksheets remain distinct from official government forms.

The library preserves search/filter/upload/replace/download and record/file distinctions. Removing a file leaves its checklist record; the confirmation supports Escape and returns focus. Authorized household names are resolved through the existing owned-household API; the privacy-minimized AI case snapshot is deliberately not expanded with names. This adds one metadata read to the library route only, not the five budgeted landing workspaces. Unknown names remain explicitly unavailable and raw record IDs stay in details. Generated drafts remain in Writing Studio, not represented as uploads.

Writing Studio separates case-associated and standalone contexts without moving or rebinding drafts. Both editors remain mounted while switching context so in-memory work survives. Existing types, revision saves, deletion, duplication, provider operations and exports retain their guards. The former decorative metric bar is replaced by recorded drafting context, with no invented strength score. Drafting/review assistance opens the same shared dock through an explicit local UI event, without navigating away or invoking AI. Profile's existing shared assistant is retained.

Document Review can explicitly load saved case text, render real deterministic preparation observations and pass text into automated review without automatically sending it. Populated review screenshots are synthetic owned cases and actual local review results; they are not official completeness checks or genuine-provider acceptance.

## Discovery, learning and trustworthy availability

All 13 destinations retain official settlement links and gain original destination-specific research prompts. These are questions to investigate, not factual cost/salary/suitability claims or copied editorial data. Career's original research and save engine remains available. Unsupported scores, wages, demand and personalized pathway recommendations stay suppressed; restoration would require authoritative licensed data, a documented reproducible methodology, independent review, freshness/failure behavior and containment acceptance. See Sprint 6 trust findings for the original heuristic provenance.

Language cards retain recognizable test names, skill conversions and history/selection behavior. Expiry dates are localized. Editions and mapping identifiers move into accessible details; the independent-review-pending warning and user-reported status remain visible. Conversion tables, digest and rule version are unchanged. Practice and education do not become qualifying language evidence or an ECA.

Updates distinguishes disabled historical distribution, temporary failure, stale metadata and empty results. Official links remain reachable on failure. No restricted imports, source substitutions or redistribution were enabled.

Pricing leads with the current plan and preserves the exact recurring amount, existing contract text/version, approval status, consent checkbox conditions, seller/tax disclosures, agreement delivery, receipts, portal and cancellation handlers. The full agreement is next to its visible price/renewal summary in an accessible disclosure, expanded when Checkout is available. Repeated sales panels are removed. Existing Premium rights remain valid while new purchases are unavailable. The feature-to-plan matrix and founder-only packaging proposal do not authorize entitlement changes.

## AI, privacy and input continuity

Full-page and contextual assistance use the same Sprint 6 conversation, minimized context and provider contract. Conversation content scrolls independently from a persistent composer. Desktop docking reserves workspace room at wide widths; narrow screens use a full-height dialog, Escape, focus containment and return to the opener. No message is sent by opening the panel or following a suggestion. Full-page self-links are removed. Context/account/case race protection remains in the existing scope and request hooks. Provider-unavailable is truthful; synthetic successful replies are labelled in evidence.

## Original assets and unchanged boundaries

The public product image is a local capture of the existing Learning interface using a synthetic account. All new destination prompts, CSS artwork and layout are original; there are no stock assets, testimonials, outcome claims, invented counts or official endorsements. Official external references keep their existing attribution/provenance; no reuse permission is inferred from accessibility.

Billing, Stripe, migrations, database schemas, scoring formulas, language tables, restricted source services and customer records are untouched. The unapproved official-resource worktree patch is separately hash-checked. Existing Sprint 1–6 evidence is preserved. Local provider mocks and test-only entitlement grants never represent production purchases.


## Verified standalone correction

Inspection found that the inherited `generateAIDocument` helper always resolved and attached a case. Merely placing that editor under a standalone tab would have mislabeled newly generated records. The request schema now adds `draft_scope` with a backward-compatible `case` default. Explicit `standalone` rejects a simultaneous case ID, omits case/family/intake context, and persists an unassigned draft. The existing generation, section-improvement and reviewed-DOCX requests from the standalone editor declare this scope; the API interceptor preserves it instead of reinserting the URL case ID. Existing case requests, provider containment, preview limits and paid export guards remain unchanged. This is an additive request contract, not a model or migration.

Thirty additional EN/FR backend cases cover all six document types for Free/Pro, contradictory owned/foreign case scope and paid DOCX export. Browser evidence uses actual local no-key fallback generation, not a claimed provider response, and checks null association, unchanged case intake and no case-draft record. The matching backend must precede the frontend in a separately authorized deployment to honor context exclusion.
