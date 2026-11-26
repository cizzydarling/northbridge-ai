"""Fail-closed containment, not a regulatory interpretation or new year formula."""
from datetime import date
import json
from pathlib import Path
import pytest
from app.services.official_crs import normalize_work_periods
from app.services.current_crs import calculate_current_crs
from backend.tests.test_sprint2_language_preparation import sprint_api  # noqa: F401

DAY = date(2026, 11, 22)
BASE = json.loads((Path(__file__).parents[1] / 'app/rules/fixtures/crs_vectors.json').read_text())['vectors'][0]['facts'] | {'has_qualifying_offer': False}


def period(start, end, *, country='CA', noc='21231'):
    return dict(country=country, start_date=start, end_date=end, weekly_hours=30,
                noc_code=noc, paid=True, authorized=True, full_time_student=False,
                self_employed=False, duties_match=True, temporary_resident_status=True,
                remuneration='wages_commission')


def interrupted(country='CA'):
    return [period('2024-01-01', '2024-07-01', country=country),
            period('2025-01-01', '2025-07-02', country=country)]


@pytest.mark.parametrize('country,kind', [('CA', 'canadian'), ('FR', 'foreign')])
def test_interrupted_boundary_keeps_arithmetic_but_requires_review(country, kind):
    contiguous = normalize_work_periods([period('2025-01-01', '2025-12-31', country=country)], as_of=DAY)
    split = normalize_work_periods(interrupted(country), as_of=DAY)
    assert contiguous['work'][kind] == {'credited_hours': 1560.0, 'completed_years': 0}
    assert contiguous['blockers'] == []
    assert split['work'][kind] == {'credited_hours': 1560.0, 'completed_years': 1}
    assert split['blockers'] == [kind + '_work_calendar_boundary_requires_review']


def test_high_wage_subset_cannot_bypass_boundary_with_sufficient_other_work():
    periods = [period('2023-01-01', '2024-01-01', noc='13100'),
               *interrupted(), period('2024-07-01', '2024-07-10', noc='13100')]
    total = normalize_work_periods(periods, as_of=DAY)
    assert total['work']['canadian']['completed_years'] == 2 and total['blockers'] == []
    result = calculate_current_crs(BASE | {'canadian_work_years': 2, 'foreign_work_years': 0,
        'canadian_work_qualified': True, 'work_periods': periods}, as_of=DAY)
    assert result['score'] is None
    assert 'canadian_work_calendar_boundary_requires_review' in result['missing_inputs']


def test_supported_calendar_work_and_plain_baseline_remain_available():
    assert calculate_current_crs(BASE, as_of=DAY)['score'] == 469
    result = calculate_current_crs(BASE | {'canadian_work_years': 1, 'foreign_work_years': 0,
        'canadian_work_qualified': True,
        'work_periods': [period('2024-01-01', '2025-01-01', noc='41200')]}, as_of=DAY)
    assert result['score'] == 529
    enough = normalize_work_periods([period('2024-01-01', '2024-07-02'),
                                    period('2025-01-01', '2025-07-03')], as_of=DAY)
    assert enough['work']['canadian']['completed_years'] == 1 and enough['blockers'] == []


@pytest.mark.parametrize('language', ['en', 'fr'])
def test_owned_public_assessment_withholds_only_boundary_case(sprint_api, language):
    client, _ = sprint_api
    headers = {'X-Test-User': '1'}
    exam = dict(language='en', exam='ielts_general', edition='general_training_original',
                raw_scores=dict(listening=8, reading=7, writing=7, speaking=7)) if language == 'en' else dict(
        language='fr', exam='tcf_canada', edition='tcf_canada',
        raw_scores=dict(listening=523, reading=524, writing=14, speaking=14))
    created = client.post('/language-assessments', headers=headers, json=exam | {'test_date': '2026-10-01'})
    assert created.status_code == 201
    assert client.put('/language-assessments/current/' + language, headers=headers,
                      json={'assessment_id': created.json()['id']}).status_code == 200
    facts = BASE | {'first_language': language, 'canadian_work_years': 1,
                    'foreign_work_years': 0, 'canadian_work_qualified': True, 'work_periods': interrupted()}
    response = client.post('/assessments/crs', headers=headers,
                           json={'as_of': DAY.isoformat(), 'baseline': {'ranking_facts': facts}})
    assert response.status_code == 200
    result = response.json()
    assert not result['writes'] and not result['baseline']['numerical_activation']
    assert result['baseline']['score'] is None
    assert 'canadian_work_calendar_boundary_requires_review' in result['baseline']['missing_inputs']
