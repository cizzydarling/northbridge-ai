"""Deterministic conditional ranking under Instructions 8–30, reviewed 2026-11-22.

No AI totals, eligibility decision or officer finding. November3 replaces the
Canadian-work core factor by max(work+high-wage,offer), with total cap1270.
November17 expands qualifying remuneration for NOC41200; unsupported work
exceptions and simultaneous high-wage histories are withheld, never guessed.
"""
from datetime import date
from app.services.language_assessment_service import today
from app.rules.crs_versions import CHANGE_DATE, NOC_LIST_DIGEST, noc_level
from app.services.official_crs import (
    RankingFacts, evaluate_candidate, qualified_facts, missing_evidence,
    normalize_work_periods, INSTRUCTIONS,
)

REVIEWED_ON = '2026-11-22'
NOVEMBER17 = date(2026, 11, 17)


def calculate_current_crs(raw, *, as_of):
    facts = raw if isinstance(raw, RankingFacts) else RankingFacts.model_validate(raw)
    if type(as_of) is not date or not CHANGE_DATE <= as_of <= today():
        raise ValueError('Unsupported current CRS evaluation date')
    work_qualification_blockers = []
    if facts.work_periods is not None:
        periods=[]
        for period in facts.work_periods:
            normalized=period
            if period.country=='CA':
                if period.temporary_resident_status is None or period.remuneration is None:
                    work_qualification_blockers.append('canadian_status_and_remuneration')
                medical=(period.noc_code in {'31100','31101','31102'} and
                         period.remuneration=='publicly_funded_medical')
                professor=(as_of >= NOVEMBER17 and period.noc_code=='41200' and
                           period.remuneration=='canadian_entity_non_wage')
                special=medical or professor
                # The special statutory remuneration channels permit these
                # occupations outside ordinary wage/commission employment.
                # Preserve student/authorization/duties restrictions below.
                if special:
                    normalized=period.model_copy(update={'self_employed':False})
                elif period.remuneration not in (None,'wages_commission'):
                    normalized=period.model_copy(update={'paid':False})
                if period.temporary_resident_status is False:
                    normalized=normalized.model_copy(update={'paid':False})
            periods.append(normalized)
        facts=facts.model_copy(update={'work_periods':periods})
    facts, work, blockers = qualified_facts(facts, as_of=as_of)
    blockers += work_qualification_blockers
    missing = missing_evidence(facts) + blockers
    if facts.has_qualifying_offer is None:
        missing.append('has_qualifying_offer')
    offer_points = 0
    if facts.has_qualifying_offer is True:
        if facts.qualifying_offer_requirements_confirmed is not True or not facts.qualifying_offer_noc:
            missing.append('qualifying_offer_requirements')
        else:
            try:
                offer_points = {0:0, 1:50, 2:70, 3:100}[noc_level(facts.qualifying_offer_noc)]
            except ValueError:
                missing.append('qualifying_offer_noc')
    high_wage = 0
    if facts.canadian_work_years:
        if facts.work_periods is not None:
            periods = [p for p in facts.work_periods if p.country == 'CA']
            # s15.1(9) distinguishes simultaneous occupations, while the public
            # changes page describes an aggregate30h cap. Withhold this case.
            ordered = sorted(periods, key=lambda p:p.start_date)
            if any(a.end_date > b.start_date for a,b in zip(ordered, ordered[1:])):
                missing.append('simultaneous_high_wage_requires_review')
            for level, points in ((3,70),(2,40),(1,20)):
                try:
                    subset = [p for p in periods if noc_level(p.noc_code) >= level]
                except ValueError:
                    missing.append('unknown_work_noc')
                    break
                normalized = normalize_work_periods(subset, as_of=as_of)
                missing.extend(normalized['blockers'])
                if normalized['work']['canadian']['completed_years'] >= 1:
                    high_wage = points
                    break
        elif not facts.canadian_work_single_noc:
            missing.append('canadian_work_single_noc_or_periods')
        else:
            try:
                high_wage = {0:0, 1:20, 2:40, 3:70}[noc_level(facts.canadian_work_single_noc)]
            except ValueError:
                missing.append('canadian_work_single_noc_or_periods')
    result = {
        'status':'incomplete', 'score':None, 'breakdown':[],
        'missing_inputs':sorted(set(missing)), 'maximum_points':1270,
        'ruleset_version':'crs-2026-11-17.v1' if as_of >= NOVEMBER17 else 'crs-2026-11-03.v1',
        'source_checked_on':REVIEWED_ON, 'occupation_list_digest':NOC_LIST_DIGEST,
        'program_eligibility':'not_assessed', 'invitation_eligibility':'not_assessed',
        'evidence_status':'conditional_on_declared_qualifying_evidence',
        'work_normalization':work, 'source_url':INSTRUCTIONS,
    }
    if missing:
        return result
    # The unchanged age/education/language/spouse/transfer/additional tables are
    # shared with the independently literal-tested pre-change engine. Strip work
    # periods only after normalization at the actual date; never re-normalize
    # November evidence against a fictional earlier date.
    old = evaluate_candidate(facts.model_copy(update={'work_periods':None}), as_of=date(2026,11,2))
    if old['score'] is None:
        result['missing_inputs'] = old['missing_inputs']
        return result
    factors = old['breakdown']
    canadian = next(row for row in factors if row['factor']=='canadian_work')
    work_points = canadian['points'] + high_wage
    factor = max(work_points, offer_points)
    canadian.update(factor='labour_market_integration', points=factor,
                    maximum=140 if facts.spouse_status=='accompanying' else 150)
    sections = {s:sum(row['points'] for row in factors if row['section']==s)
                for s in ('core','spouse','transferability','additional')}
    assert sections['core'] <= (530 if facts.spouse_status=='accompanying' else 570)
    total = sum(sections.values())
    assert 0 <= total <= 1270
    return {**result, 'status':'calculated', 'score':total, 'breakdown':factors,
            'section_totals':sections, 'labour_market_integration':{
                'work_option':work_points, 'high_wage_experience':high_wage,
                'offer_option':offer_points, 'selected':factor}}
