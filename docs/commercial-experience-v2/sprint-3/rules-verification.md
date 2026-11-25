# CRS source verification — 2026-11-25

Read-only review; no scoring rule or occupation constant changed in Sprint 3. These sources establish current ranking rules, not individual eligibility or legal advice.

| Official source | Verified point | Existing implementation |
|---|---|---|
| [IRCC change notice](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/changes.html) | November 3 introduces Labour Market Integration; November 17 changes specified researcher remuneration treatment | Existing date dispatch and remuneration checks in `current_crs.py` |
| [Controlling instructions, dated November 17](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system/current.html) | Sections 15–15.2 compare work and qualifying-offer options; qualification and remuneration restrictions remain | Existing maximum selection, caps, work normalization and unsupported-case withholding |
| [IRCC high-wage list](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/high-wage.html) | November 3 list, using 2023–2025 data; occupation-level classification rather than the person's salary; ITA-date lock | Read-only set comparison: level 3: 31/31, level 2: 89/89, level 1: 66/66; no missing/extra codes |
| [CRS criteria](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/crs-criteria.html) | Current ranking factor structure | Existing factor engine and literal fixture tests retained |

The 1,270 maximum is derived from section maxima, not a claim that the instruction page literally prints that total. The Labour Market Integration component takes the greater eligible option rather than adding work and offer points. The researcher category change concerning NOC 41201 is not a general eligibility-engine activation.

Verification method: official pages opened through the web tool on November 25. The full high-wage table was compared read-only with existing constants; only aggregate comparison evidence is included here. An independent direct-HTTP collection attempt timed out for all four URLs. That failure is recorded separately and is not reported as a successful downloaded/hash-verified source bundle. No new official-resource snapshot was created or redistributed in the application.

Existing literal regression tests cover November 3/17 date boundaries, remuneration restrictions, offer/work maximum selection, caps, incomplete evidence, overlap withholding and EN/FR selected-language scenarios. No unverified rule change was activated. Older retained review-candidate metadata is not substituted for the active service's returned version and policy.
