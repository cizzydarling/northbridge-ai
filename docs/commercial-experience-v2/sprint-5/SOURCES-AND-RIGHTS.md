# Sprint 5 — sources, availability and reuse boundaries

Reviewed 2026-11-25. This is an implementation provenance record, not a grant of permission or a legal approval. The UI uses original descriptions, common geographic identifiers and outbound references. No external photography, maps, logos, question banks or official datasets were collected for redistribution.

| Surface | Authoritative reference | Availability and permitted implementation |
|---|---|---|
| 13 provinces/territories | [IRCC settlement directory](https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/provinces-territories.html) | Directory and all 13 destination links opened successfully. Store only names/codes, original navigation grouping and links; no copied settlement descriptions or statistics. |
| Provincial immigration references | [IRCC PNP overview](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees.html) | Official overview distinguishes Québec and Nunavut from PNP. No claim that every province/territory has a currently available stream. |
| Québec | [Québec immigration](https://www.quebec.ca/en/immigration), [choosing Québec](https://www.quebec.ca/en/immigration/permanent/choose-quebec) | External references; separate-process notice. No program availability inferred. |
| Language settlement | [IRCC language skills](https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/language-skills.html) | Outbound reference only. Existing evidence conversions, dates and limitations are unchanged. |
| Credential assessment | [IRCC ECA](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/education-assessment.html) | Canonical verified URL; no equivalency inference from profile education. |
| DLI | [IRCC designated institutions](https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/prepare/designated-learning-institutions-list.html), [PGWP eligibility](https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation/eligibility.html), existing school API | Authorized available records retain their provenance. Empty, stale and unavailable states remain distinct; unapproved redistribution/imports remain disabled. External designation is separate from exact program/PGWP rules. |
| NOC context | Existing repository NOC lookup and suggestion service | Existing classification data and service reused unchanged. Suggestions are marked as suggestions; no new dataset, classification authority or reuse permission is asserted. |
| Job research | [Job Bank](https://www.jobbank.gc.ca/), existing occupational reference links | User-opened search/occupational links. No automatic iframe, scraping, invented posting, wage or employer. Optional pre-existing configured XML adapter is preserved but not enabled. |
| CELPIP | [Official location/date directory](https://www.celpip.ca/take-celpip/find-a-test-date/) | Verified provider directory. Its dynamic initial empty state is not evidence of no locations. No appointment data copied. |
| IELTS | [Official test centres](https://ielts.org/test-centres) | Verified outbound directory. No centre addresses/prices copied. |
| PTE | [Official test centres and fees](https://www.pearsonpte.com/test-centers-and-fees/) | Corrected canonical directory. User must choose the relevant test, including PTE Core where applicable; not all PTE products qualify for the same purpose. |
| TEF | [Official approved-centre directory](https://www.lefrancaisdesaffaires.fr/candidat/trouver-un-centre-agree/) | Verified provider directory. No copied address/schedule dataset. |
| TCF | [France Éducation international examination centres](https://www.france-education-international.fr/centres-d-examen/carte) | Automated verification returned ERR-BOT-403. Retain the human-facing official link; do not claim it is broken, live-verified, empty or licensed for redistribution. No bypass attempted. |
| Citizenship | [IRCC citizenship test](https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/test.html) | External study/test reference. Existing repository question bank, prompts and recorded attempts are unchanged; no new third-party educational material copied. |
| Draws/processing times | Existing IRCC references and guarded APIs | Unapproved activation, import and refresh work remains excluded. No replacement source introduced. |

## Reuse evidence and restrictions

[Canada.ca terms](https://www.canada.ca/en/transparency/terms.html) distinguish non-commercial reproduction from commercial redistribution, which generally requires prior written permission unless otherwise specified. Third-party content and official symbols have additional exclusions. An accessible URL therefore does not authorize commercial copying. This sprint links to source pages and uses original interface copy; it does not activate a data licence or assert approval for restricted datasets.

[IELTS copyright and trade mark statement](https://ielts.org/legal/ielts-copyright-and-trade-mark-statement) restricts republishing/commercial use without permission. No IELTS imagery or content dataset is copied.

[Job Bank job-seeker terms](https://www.jobbank.gc.ca/termsofuse-seeker.xhtml) restrict automated access, including scraping and AI tools. These terms are not a feed redistribution licence. No new feed configuration or scraper is added. Any future live-feed activation requires its own explicit source authorization, permitted access method and retention review; a working XML endpoint alone is insufficient. The existing adapter is exercised only with synthetic XML in tests.

Provider directories are external references, not licences for redistribution. Appointment availability, fees, schedules and locations are not invented or imported. Original CSS landscapes are authored locally with no external dependencies or image rights required. Existing citizenship material is preserved, not newly certified as legally cleared.

## Destination link inventory

All links share the verified prefix `https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/provinces-territories/` and `.html` suffix:

| Code | Slug |
|---|---|
| AB | alberta |
| BC | british-columbia |
| MB | manitoba |
| NB | new-brunswick |
| NL | newfoundland-labrador |
| NT | northwest-territories |
| NS | nova-scotia |
| NU | nunavut |
| ON | ontario |
| PE | prince-edward-island |
| QC | quebec |
| SK | saskatchewan |
| YT | yukon |

Automated browser acceptance blocks external network destinations and uses local synthetic accounts. Source-link verification was separate and read-only; fixture screenshots do not establish real provider inventory, production records or appointment availability.
