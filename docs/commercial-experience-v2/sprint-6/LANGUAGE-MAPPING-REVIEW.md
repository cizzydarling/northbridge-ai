# Language mapping source comparison — 2026-11-25

Source: [IRCC Express Entry language results and conversion tables](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/language-test.html). Source review date: **2026-11-25**. Existing application version: **ircc-language-2026-10-18.v1**. An effective date for the complete mapping version is not established by this comparison and remains unknown.

The existing five conversion tables were compared by ability and band against that page. No discrepancy was established. The initially suspected TCF writing issue was a misreading: the existing array already distinguishes score 6 at NCLC 5 from score 7 at NCLC 6. Additional literal boundary regressions preserve that distinction. No conversion values, mapping version, test dates, saved records, selections or scoring rules were changed.

| Supported test | Edition supported by the existing implementation | Limitations preserved |
|---|---|---|
| IELTS General Training | Original General Training | Academic and One Skill Retake unsupported |
| CELPIP-General | General | Highest published grouped band remains 10+, not invented CLB 11/12 |
| PTE Core | Core | Academic unsupported; all four results required |
| TEF Canada | Previous-score-equivalency column | /699 input unsupported; corrected historical statements require correct reissued values |
| TCF Canada | Canada | Separate ability bands; no practice-to-test conversion |

Tests include existing literal source vectors for all five exams, every lower boundary and immediately preceding representable value, invalid formats, explicit selection, expiry, unsupported versions and downstream conditional CRS handling. New TCF writing vectors check 4, 5, 6, 7, 9, 10, 12, 14 and 16. The unchanged mapping digest is recorded in `mapping-review.json` alongside the source/version comparison.

The prior screenshot's `SOURCE_TRANSCRIBED_PENDING_INDEPENDENT_REVIEW` flag is review metadata, not proof that the mapping arithmetic is wrong. The UI now says the table was compared with the source and that independent review is pending. It **does not** mark a user's test results independently verified. User provenance remains `user_reported`, `independently_verified` remains false, and no rule activation flag becomes `CURRENT_VERIFIED`.

Known limits: this is a source comparison with automated regression evidence, not an independent second-person or legal approval. Unsupported editions/versions, missing results, below-range values and expired records retain their existing restrictions. Conversion uncertainty is not replaced with an AI estimate. No qualifying result or CLB/NCLC level can be created from practice; hypothetical scenarios stay separate.

The official source is referenced, not mirrored as a new dataset. Existing computational tables remain unchanged. [Canada.ca reuse terms](https://www.canada.ca/en/transparency/terms.html) and the prior sprint's source-rights boundaries still apply; accessibility is not a redistribution licence. No restricted official-resource collection was activated.
