# Focused pricing-layout specification

Sprint 2 prepares this specification; it does **not** implement a pricing redesign or change commercial terms.

## Observed problem

`frontend/src/pages/PricingPage.jsx` renders the Checkout-disabled notice and the Payment terms section, including the server-provided EN/FR commercial agreement, before the main commercial offer. The Sprint 1 mobile screenshots show several screens of legal prose before plan comparison. The shell also previously repeated Upgrade in its sidebar, header and mobile account panel.

Sprint 2 removes the three repeated shell Upgrade/assistant CTAs. Existing Plan & Billing navigation and account controls remain available. No purchase is enabled and valid paid users retain management access.

## Proposed order for a separate authorized pricing change

1. Short hero: what preparation the platform supports; clear Free/Pro/Premium availability.
2. Visible offer summary: **CAD $39 every 30 days**, automatically renewing until cancellation; not a calendar-month subscription. Premium unavailable for purchase. Checkout-disabled status remains visible.
3. Plan comparison and non-charging exploration. While Checkout is disabled, paid cards continue to render honest unavailable states, not functioning purchase controls.
4. Clearly titled, always-expanded subscription agreement and seller information. Preserve the approved complete EN/FR wording, version, taxes/refunds/cancellation/statutory-rights qualifications, support and seller-status disclosures. No ellipsis, hidden accordion, dismissible notice or tiny-text workaround.
5. Consent and any future payment action only **after** all mandatory disclosures and applicable approval gates. Moving the offer above the agreement must never permit a charge without the full agreement and affirmative versioned consent.
6. Existing subscription management, receipts and cancellation remain reachable for valid paid subscribers independently of new-purchase availability.

Keep the legal reading column around 65–75 characters, body text at least the normal readable product size, and sufficient paragraph spacing. On mobile use a single column with clear headings and an anchor to the agreement; an anchor supplements rather than hides mandatory text. Review seller/receipt/contract consistency without editing approved wording in a layout patch.

## Files and acceptance for that later change

Limit implementation to PricingPage composition and existing scoped styles; no billing routes, Stripe resources, consent versions or migrations. Preserve the existing PaidAction gates and Premium early rejection. Reuse the server commercial terms instead of maintaining a second agreement copy.

Tests: EN/FR mobile and desktop offer visible before long prose; full agreement still present and readable; CAD3900/day30 unchanged; no Premium purchase button; no network Checkout request while disabled; existing plan/portal/cancellation controls preserved; versioned consent cannot be bypassed by direct links, altered local flags or keyboard interaction. Legal/commercial review is required for any wording change; a layout implementation does not imply payment-activation authorization.
