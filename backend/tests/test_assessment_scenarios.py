"""Detached assumptions never replace actual owned language evidence."""
from copy import deepcopy
from datetime import date
import pytest
from backend.tests.test_current_crs import BASE
from backend.tests.test_sprint2_language_preparation import sprint_api

SKILLS = ('listening', 'reading', 'writing', 'speaking')


@pytest.mark.parametrize('language,expected', [('en', 469), ('fr', 494)])
def test_language_assumptions_are_detached_and_baseline_is_unchanged(sprint_api, language, expected):
    client, _ = sprint_api
    headers = {'X-Test-User': '1'}
    exam = {'language':'en','exam':'ielts_general','edition':'general_training_original',
            'raw_scores':dict(listening=8,reading=7,writing=7,speaking=7)} if language == 'en' else {
            'language':'fr','exam':'tcf_canada','edition':'tcf_canada',
            'raw_scores':dict(listening=523,reading=524,writing=14,speaking=14)}
    record = client.post('/language-assessments', headers=headers, json=exam | {'test_date':date.today().isoformat()})
    assert record.status_code == 201
    assert client.put('/language-assessments/current/'+language,headers=headers,json={'assessment_id':record.json()['id']}).status_code == 200
    before = client.get('/language-assessments',headers=headers).json()
    facts = deepcopy(BASE) | {'first_language':language}
    body = {'baseline':{'ranking_facts':facts},'scenario':{'ranking_facts':facts},
            'assumed_first_language':dict.fromkeys(SKILLS,10)}
    result = client.post('/assessments/crs',headers=headers,json=body)
    assert result.status_code == 200, result.text
    data = result.json()
    assert data['baseline']['score'] == expected
    assert data['scenario']['score'] > expected
    assert data['scenario']['evidence_status'] == 'hypothetical_not_actual_evidence'
    assert data['scenario']['selected_language_evidence'][language]['id'] is None
    assert data['baseline']['selected_language_evidence'][language]['id'] == record.json()['id']
    assert data['writes'] is False
    assert client.get('/language-assessments',headers=headers).json() == before
    ordinary = client.post('/assessments/crs',headers=headers,json={'baseline':{'ranking_facts':facts}}).json()
    assert ordinary['baseline'] == data['baseline']
    assert client.post('/assessments/crs',headers={'X-Test-User':'2'},json=body).json()['baseline']['score'] is None


@pytest.mark.parametrize('assumption', [dict.fromkeys(SKILLS,13),dict.fromkeys(SKILLS,0),{'speaking':'10'}, {'speaking':True}])
def test_invalid_assumptions_rejected(sprint_api,assumption):
    client,_=sprint_api
    assert client.post('/assessments/crs',headers={'X-Test-User':'1'},json={
        'baseline':{'ranking_facts':BASE},'scenario':{'ranking_facts':BASE},'assumed_first_language':assumption}).status_code == 422


def test_missing_language_skill_withholds_scenario_and_assumption_requires_scenario(sprint_api):
    client,_=sprint_api
    body={'baseline':{'ranking_facts':BASE},'assumed_first_language':{'speaking':10}}
    assert client.post('/assessments/crs',headers={'X-Test-User':'1'},json=body).status_code == 422
    body['scenario']={'ranking_facts':BASE}
    data=client.post('/assessments/crs',headers={'X-Test-User':'1'},json=body).json()
    assert data['scenario']['score'] is None and data['score_difference'] is None
    assert data['baseline']['score'] is None
    body['scenario']['ranking_facts']=dict(BASE,first_language=None)
    assert client.post('/assessments/crs',headers={'X-Test-User':'1'},json=body).status_code == 422
