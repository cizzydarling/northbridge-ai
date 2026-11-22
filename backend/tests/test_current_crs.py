"""Literal hand-derived November ranking expectations, independent of AI totals."""
from copy import deepcopy
from datetime import date
import json
from pathlib import Path
import pytest
from app.services.current_crs import calculate_current_crs
from backend.tests.test_sprint2_language_preparation import sprint_api

BASE=json.loads((Path(__file__).parents[1]/'app/rules/fixtures/crs_vectors.json').read_text())['vectors'][0]['facts'] | {'has_qualifying_offer':False}
DAY=date(2026,11,22)
SKILLS=('listening','reading','writing','speaking')


@pytest.mark.parametrize('noc,offer,expected', [('00010',50,519),('21231',70,539),('41200',100,569),('13100',0,469)])
def test_new_offer_rows_and_no_old_bonus(noc,offer,expected):
    result=calculate_current_crs(BASE|{'has_qualifying_offer':True,'qualifying_offer_noc':noc,
        'qualifying_offer_requirements_confirmed':True},as_of=DAY)
    assert result['score']==expected
    assert result['labour_market_integration']['selected']==offer
    assert result['maximum_points']==1270


@pytest.mark.parametrize('noc,extra,expected',[('13100',0,509),('00010',20,529),('21231',40,549),('41200',70,579)])
def test_work_length_plus_high_wage_replaces_old_canadian_factor(noc,extra,expected):
    result=calculate_current_crs(BASE|{'canadian_work_years':1,'canadian_work_qualified':True,
        'canadian_work_single_noc':noc},as_of=DAY)
    assert result['score']==expected
    assert result['labour_market_integration']['high_wage_experience']==extra
    assert sum(row['points'] for row in result['breakdown'])==expected


@pytest.mark.parametrize('years,work,expected',[(0,0,569),(1,80,569),(2,93,569),(3,104,573),(4,112,581),(5,120,589)])
def test_better_offer_or_work_never_add_both(years,work,expected):
    facts=BASE|{'canadian_work_years':years,'canadian_work_qualified':True,
        'canadian_work_single_noc':'21231','has_qualifying_offer':True,
        'qualifying_offer_noc':'41200','qualifying_offer_requirements_confirmed':True}
    result=calculate_current_crs(facts,as_of=DAY)
    assert result['score']==expected
    assert result['labour_market_integration']['work_option']==work


@pytest.mark.parametrize('spouse',[False,True])
def test_current_section_caps_and_1270(spouse):
    skills=dict.fromkeys(SKILLS,12)
    facts=BASE|{'education':'doctorate','english':skills,'french':skills,'no_second_language_test':False,
        'canadian_work_years':5,'canadian_work_qualified':True,'canadian_work_single_noc':'41200',
        'provincial_nomination':True,'canadian_education':'three_or_more_years',
        'sibling_in_canada':True,'certificate_of_qualification':True}
    if spouse:
        facts.update(spouse_status='accompanying',spouse_education='doctorate',spouse_education_evidence_current=True,
            spouse_language=skills,spouse_language_evidence_current=True,spouse_canadian_work_years=5,spouse_work_qualified=True)
    result=calculate_current_crs(facts,as_of=DAY)
    assert result['score']==1270
    assert result['section_totals']=={'core':530 if spouse else 570,'spouse':40 if spouse else 0,'transferability':100,'additional':600}


@pytest.mark.parametrize('change',[
    {'has_qualifying_offer':None},
    {'has_qualifying_offer':True},
    {'canadian_work_years':1,'canadian_work_qualified':True},
    {'canadian_work_years':1,'canadian_work_single_noc':'41200'},
    {'canadian_work_years':1,'canadian_work_qualified':True,'canadian_work_single_noc':'99999'},
    {'education_evidence_current':False},
])
def test_missing_unknown_or_unsupported_never_zero_filled(change):
    result=calculate_current_crs(BASE|change,as_of=DAY)
    assert result['score'] is None and result['missing_inputs']


def test_actual_date_normalization_and_overlap_withheld():
    period={'country':'CA','start_date':'2025-11-10','end_date':'2026-11-10','weekly_hours':30.0,
        'noc_code':'41200','paid':True,'authorized':True,'full_time_student':False,'self_employed':False,'duties_match':True,
        'remuneration':'wages_commission','temporary_resident_status':True}
    foreign=period|{'country':'FR','start_date':'2021-01-01','end_date':'2024-01-01'}
    facts=BASE|{'canadian_work_years':1,'canadian_work_qualified':True,'work_periods':[period,foreign]}
    assert calculate_current_crs(facts,as_of=DAY)['score']==579
    facts['work_periods'].append(period|{'noc_code':'21231'})
    assert 'simultaneous_high_wage_requires_review' in calculate_current_crs(facts,as_of=DAY)['missing_inputs']


@pytest.mark.parametrize('noc,remuneration,day,allowed',[
    ('41200','canadian_entity_non_wage',date(2026,11,16),False),
    ('41200','canadian_entity_non_wage',date(2026,11,17),True),
    ('41201','canadian_entity_non_wage',date(2026,11,17),False),
    ('31100','publicly_funded_medical',date(2026,11,3),True),
    ('21231','publicly_funded_medical',date(2026,11,17),False),
])
def test_statutory_remuneration_channels_and_effective_boundary(noc,remuneration,day,allowed):
    period={'country':'CA','start_date':'2024-01-01','end_date':'2025-01-01','weekly_hours':30.0,
        'noc_code':noc,'paid':True,'authorized':True,'full_time_student':False,'self_employed':True,
        'duties_match':True,'remuneration':remuneration,'temporary_resident_status':True}
    facts=BASE|{'canadian_work_years':1,'canadian_work_qualified':True,'foreign_work_years':0,'work_periods':[period]}
    result=calculate_current_crs(facts,as_of=day)
    assert (result['score'] is not None) is allowed
    if allowed:
        assert result['score']==529
        for restriction in ({'temporary_resident_status':False},{'full_time_student':True},{'authorized':False}):
            assert calculate_current_crs(facts|{'work_periods':[period|restriction]},as_of=day)['score'] is None


@pytest.mark.parametrize('language,expected',[('en',469),('fr',494)])
def test_owned_language_evidence_and_detached_scenario(sprint_api,language,expected):
    c,sessions=sprint_api
    headers={'X-Test-User':'1'}
    exam = {'language':'en','exam':'ielts_general','edition':'general_training_original',
        'raw_scores':dict(listening=8,reading=7,writing=7,speaking=7)} if language=='en' else {
        'language':'fr','exam':'tcf_canada','edition':'tcf_canada',
        'raw_scores':dict(listening=523,reading=524,writing=14,speaking=14)}
    response=c.post('/language-assessments',headers=headers,json=exam|{'test_date':date.today().isoformat()})
    assert response.status_code==201,response.text
    assert c.put('/language-assessments/current/'+language,headers=headers,json={'assessment_id':response.json()['id']}).status_code==200
    facts=deepcopy(BASE)|{'first_language':language,'english':dict.fromkeys(SKILLS,12),'french':dict.fromkeys(SKILLS,12)}
    result=c.post('/assessments/crs',headers=headers,json={'baseline':{'ranking_facts':facts},
        'scenario':{'ranking_facts':facts|{'age':30}}}).json()
    assert result['baseline']['score']==expected
    assert result['scenario']['score']==expected-5 and result['score_difference']==-5
    assert result['baseline']['numerical_activation'] is True and result['writes'] is False
    foreign=c.post('/assessments/crs',headers={'X-Test-User':'2'},json={'baseline':{'ranking_facts':facts}}).json()
    assert foreign['baseline']['score'] is None
    from app.models.profile_model import Profile
    with sessions() as db:
        assert db.query(Profile).filter_by(user_id=1).one().english_language_score==40


def test_november17_remuneration_survives_public_evidence_pipeline(sprint_api):
    c,_=sprint_api
    headers={'X-Test-User':'1'}
    response=c.post('/language-assessments',headers=headers,json={
        'language':'en','exam':'ielts_general','edition':'general_training_original',
        'test_date':'2026-10-01','raw_scores':dict(listening=8,reading=7,writing=7,speaking=7)})
    assert response.status_code==201
    assert c.put('/language-assessments/current/en',headers=headers,json={'assessment_id':response.json()['id']}).status_code==200
    period={'country':'CA','start_date':'2024-01-01','end_date':'2025-01-01','weekly_hours':30.0,
        'noc_code':'41200','paid':True,'authorized':True,'full_time_student':False,'self_employed':True,
        'duties_match':True,'remuneration':'canadian_entity_non_wage','temporary_resident_status':True}
    facts=BASE|{'canadian_work_years':1,'canadian_work_qualified':True,'foreign_work_years':0,'work_periods':[period]}
    def review(day):
        return c.post('/assessments/crs',headers=headers,json={'baseline':{'ranking_facts':facts},'as_of':day}).json()['baseline']
    assert review('2026-11-16')['score'] is None
    assert review('2026-11-17')['score']==529


def test_language_test_cannot_be_backdated_by_scenario(sprint_api):
    c,_=sprint_api
    headers={'X-Test-User':'1'}
    response=c.post('/language-assessments',headers=headers,json={
        'language':'en','exam':'ielts_general','edition':'general_training_original',
        'test_date':'2026-11-20','raw_scores':dict(listening=8,reading=7,writing=7,speaking=7)})
    assert response.status_code==201
    assert c.put('/language-assessments/current/en',headers=headers,json={'assessment_id':response.json()['id']}).status_code==200
    body={'baseline':{'ranking_facts':BASE},'as_of':'2026-11-17'}
    result=c.post('/assessments/crs',headers=headers,json=body).json()['baseline']
    assert result['score'] is None
    assert 'language_evidence_current_requires_review' in result['missing_inputs']
