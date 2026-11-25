# Request-count evidence

Before: baseline `034e8b3`. After: this sprint. Four local samples per surface (EN/FR × 390/1440). Counts include bootstrap and all HTTP methods; raw paths are retained in the before/after JSON.

| Surface | Before requests | After requests | Interpretation |
|---|---|---|---|
| explore | [11] | [2] | No eager processing-time/draw/CRS/registry reads or activity POSTs for browsing. |
| learning | [3] | [3] | Historical evidence entry compared with new overview; both profile + evidence + bootstrap. |
| career | [4] | [2] | No automatic career POST or duplicate billing-access read; explicit search is additional user work. |
| practice | [3] | [2] | Free locked state; no paid history request. Entitled practice legitimately loads prompts/history. |
| citizenship | [4] | [3] | No duplicate billing-access call. Paid progress is requested only with an existing entitlement. |

Detailed timing samples are in `performance-comparison.json`. Local timing includes screenshot work, warm OS caches and varying fixture/network startup; no production speedup claim is made.

## Preserved request budgets

Fresh EN/FR tablet runs verify dashboard 8, assessment 6, preparation overview 8. Exact paths are in `counts-en.json` and `counts-fr.json`.

## Why Sprint 4 added one preparation request

The old seven-call overview read bootstrap, profile, saved forms, billing/access and the case context three times. The eight-call overview adds three useful reads: case draft metadata (`/preparation/cases/{id}/drafts`), owned document metadata (`/self-documents/`) and actual language evidence (`/language-assessments`). It removes the duplicate billing/access request (entitlements already come from bootstrap) and one redundant context read. Three additions minus two removals gives net +1, not a single gratuitous endpoint. Draft counts, uploaded-document availability and language evidence now come from owned records instead of assumptions. These useful reads are retained.

No case IDs or synthetic snapshot counts are performance or immigration predictions.
