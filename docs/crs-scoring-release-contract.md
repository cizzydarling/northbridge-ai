# CRS scoring and scenario preparation release contract

## November 22 local recovery candidate (supersedes numerical status below)

`current_crs.py` implements conditional deterministic ranking for supported
November 3/17 declarations, using the unchanged literal-tested factor tables and
the controlling Instructions sections 8–30 reviewed November 22. Section 8(2)
sets the overall cap at 1270; core maxima are 570 without an accompanying spouse
and 530 with one. Labour market integration replaces the old Canadian-work
factor with max(work-length + qualifying high-wage experience, qualifying offer).
It never adds both options. Transferability continues to use work duration.

The current high-wage source was compared against every stored code: all 31/89/66
codes in the three levels match. The list is based on 2023–2025 data, effective
November 3. Personal salary does not classify an occupation. Current-list estimates
are not a substitute for the occupation list locked at an actual invitation.

Public assessment replaces client language benchmarks with owned selected current
tests. Unknown offer claims and Canadian occupation evidence withhold the score.
The simple UI declaration covers all claimed Canadian work in one NOC; mixed
histories require dated work periods through the typed contract. Simultaneous
Canadian histories remain review-required because the controlling subsection
15.1(9) and the explanatory changes page need specialist reconciliation for that
case. Unsupported exceptional histories remain withheld, never zero-filled.

Qualified work/offer declarations must reflect the November 17 extension for
NOC 41200 non-wage remuneration from a Canadian entity, in addition to the current
medical-service exceptions and ordinary wage/commission requirements. The engine
does not infer these qualifications, validate an employer or make an officer's
genuineness decision. NOC 41201's removal from the researcher category concerns
program/category eligibility; it is not a blanket loss of CRS work points.

Outputs are explicitly conditional estimates based on declared qualifying
evidence, not government-certified individual scores or immigration decisions.
No independent human sign-off is claimed. Earlier offline/pending rules registry
entries remain historical review artifacts. The new candidate is not deployed.
Saved preparation still stores facts, never scores; paid scenario persistence
remains gated and existing Free saving/account ownership are unchanged.

Local tests contain literal expected totals and factor/cap boundaries, EN/FR API
evidence ownership and detached scenarios; browser evidence is recorded separately
in the November 22 release artifacts. Future updates require a new source review
and regression evidence, not an automatic date-triggered rules activation.

## Scope and release status

This package completes local deterministic review and evidence contracts. It does
not activate numerical CRS, amend existing entitlements, or make an immigration
eligibility/invitation decision. The public assessment total and every factor's
points remain null. The retained heuristic calculators are not used.

The pre-November candidate applies from 2025-03-25 through 2026-11-02. Its existing
literal source vectors and the new hand-derived work examples are local accuracy
evidence, not a signed independent human release. November 3 selects a separate
candidate marked UNDER_REVIEW, with no guessed overall cap. The NOC occupation
list has an immutable version and digest; personal salary is not a classification.
Dates, fixtures and operator environment variables cannot authorize either release.

## Authoritative evidence and inputs

`RankingFacts` is strict and rejects unknown fields, coercion and invalid ranges.
Unknown differs from explicit zero/no. Four language skills must be present for
each claimed language. Owned selected language assessments and their current
mapping/expiry replace any client-declared benchmarks during public review.
Legacy aggregate profile language values cannot become accepted test evidence.
Profile age/recognized education may fill missing declarations without modifying
Profile; explicit what-if inputs remain detached preparation.

Work periods use the application's finite country-code vocabulary, a known
five-digit NOC, paid/duties declarations and ISO calendar dates with an exclusive
end. Canadian periods additionally require explicit authorization, student and
self-employment answers. Unsupported exceptions and unknown qualifications
withhold the review candidate; genuine nonqualifying periods contribute zero.
Future periods and contrary aggregate-year declarations cannot be silently fixed.

The bounded endpoint sweep clips periods to the ten-year CRS window and caps
concurrent credit at 30 hours per week using exact fractions. Complete-year credit
requires hours, equivalent duration and the applicable calendar anniversary.
Concurrent Canadian/foreign periods are review-required, not optimistically
classified. Canadian work evidence is not automatically CEC eligibility evidence;
program-specific windows and exceptional public policies require separate review.

## Deterministic calculation and independent acceptance

The local candidate returns named factors, section totals, explicit cap adjustments,
table digest, evidence provenance and its rule version. Transferability combines
are capped at 50 and the section at 100; additional points at 600 under the old
rules. The full old-rule total is capped by its reconciled 1200-point structure.
No old job-offer bonus is resurrected. Future LMI fixture arithmetic selects the
better work/offer alternative and never adds both or adds work length twice.
Complete amended instructions, spouse/factor/nomination interactions, occupation
list lock, exceptional qualification and the revised total cap remain November
release gates. A source publication date is not a legal effective date.

Expected test results are literal independently derived arithmetic, not values
generated by calling the same implementation. Every age/language/education/work
threshold, spouse mode, section cap, immediately-below boundary and unsupported
case must pass before a separate independent numerical release decision.

## Saved preparation and scenario ownership

The existing Free facts GET/PUT remains available with its revision contract.
New scenarios are bounded to ten distinct identifiers and 80-character titles.
The explicit persistence service requires a currently entitled individual Pro,
owns the case, locks the owner and checks a separate scenario revision. It stores
facts/source versions and language-evidence references, never a numerical score.

Scenarios live in `crs_preparation.scenario_preparation`, a separate nested
namespace inside the existing server-protected Forms key. This avoids adding an
unprotected root key which legacy Forms replacement could erase. Free fact saves
preserve scenario revisions, and scenario saves preserve facts and all Forms keys.
Reads do not create workspace records. Atomic owner-lock/CAS tests run on isolated
PostgreSQL 16/18; a stale writer receives 409 without replacing a winning save.

Both public scenario operations remain behind the hard false
`SCENARIO_PREPARATION_RELEASED` gate. This is not an environment-variable switch.
Local service tests prove implementation behavior without releasing paid access.
No existing user plans, entitlement checks or billing implementation are changed.

## Sources and boundaries

- [IRCC CRS criteria](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/crs-criteria.html)
- [Current Ministerial Instructions](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system/current.html)
- [Announced November changes](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/changes.html)
- [Official occupation source](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/high-wage.html)

Checked 2026-10-30. Exact source-reuse rights for bulk commercial redistribution
are not established by this local package. No source dataset import, production
migration, scheduler, numerical activation, checkout or automatic rules activation
is authorized. Publication and deployment remain separate owner decisions.
