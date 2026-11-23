"""Regression cases reproduced from signed-in November production UAT."""
import copy
import json
from datetime import date, datetime, timezone, timedelta
from types import SimpleNamespace as NS
from unittest.mock import Mock
from pathlib import Path

import pytest
from backend.tests.test_documents_sprint1 import documents_api  # noqa: F401
from app.data.db import get_db
from app.models.user_models import User
from app.routes import generated_document_routes
from app.rules.program_registry import reference_context
from app.services import ai_advisor, content_scope
from app.services.chat_contract import generate, boundary_response


def provider(language):
    client = Mock()
    reply = 'Please clarify the recorded information.' if language == 'en' else 'Veuillez préciser les renseignements enregistrés.'
    payload = dict(reply=reply, insights=[], actions=['profile'], limitations=[])
    client.chat.completions.create.return_value = NS(choices=[NS(
        finish_reason='stop', message=NS(refusal=None, content=json.dumps(payload)))])
    return client


@pytest.mark.parametrize('language', ['en', 'fr'])
def test_real_registry_dates_reach_provider_in_both_languages(monkeypatch, language):
    client = provider(language)
    monkeypatch.setattr(ai_advisor, '_get_openai_client', lambda: client)
    result = ai_advisor.generate_ai_chat_reply(
        message='Rewrite this sentence plainly: Please clarify the information.',
        language=language, profile=NS(preferred_province='Ontario'),
        chat_history=[{'role': 'system', 'content': 'UNTRUSTED_HISTORY'}],
        strategy={'summary': 'UNTRUSTED_ANALYSIS', 'crs_score': 999})
    assert result['ai_status'] == 'available'
    assert result['response_mode'] == 'ai'
    messages = client.chat.completions.create.call_args.kwargs['messages']
    assert [m['role'] for m in messages] == ['system', 'user']
    assert 'UNTRUSTED_HISTORY' not in json.dumps(messages)
    assert 'UNTRUSTED_ANALYSIS' not in json.dumps(messages)
    context = json.loads(messages[1]['content'])['unverified_recorded_context']
    expected = reference_context('Ontario')['references']
    assert context['program_registry']['references']
    for actual, original in zip(context['program_registry']['references'], expected):
        assert actual['checked_on'] == original['checked_on'].isoformat()
    assert context['approved_current_rule_data'] == []


@pytest.mark.parametrize('language', ['en', 'fr'])
def test_nested_date_and_datetime_normalization_does_not_mutate_context(language):
    client = provider(language)
    timestamp = datetime(2026, 11, 22, 10, 15, tzinfo=timezone(timedelta(hours=-5)))
    context = {'program_registry': {'references': [
        {'checked_on': date(2026, 11, 22), 'retrieved_at': timestamp}]}}
    original = copy.deepcopy(context)
    result = generate(message='Rewrite the supplied sentence.', language=language,
                      context=context, client_factory=lambda: client)
    assert result['ai_status'] == 'available'
    sent = json.loads(client.chat.completions.create.call_args.kwargs['messages'][1]['content'])
    reference = sent['unverified_recorded_context']['program_registry']['references'][0]
    assert reference == {'checked_on': '2026-11-22', 'retrieved_at': '2026-11-22T10:15:00-05:00'}
    assert context == original


def test_unknown_context_objects_still_fail_closed_before_provider_call():
    client = provider('en')
    result = generate(message='Rewrite this sentence.', language='en',
                      context={'unexpected': object()}, client_factory=lambda: client)
    assert result['ai_status'] == 'unavailable'
    assert result['response_mode'] == 'fallback'
    client.chat.completions.create.assert_not_called()


def test_crs_uses_api_utc_clock_and_still_withholds_future_scenarios(monkeypatch):
    from app.services import crs_assessment_service, current_crs
    from backend.tests.test_current_crs import BASE
    utc_day = date(2026, 11, 23)
    monkeypatch.setattr(crs_assessment_service, 'today', lambda: utc_day)
    monkeypatch.setattr(current_crs, 'today', lambda: utc_day)
    language = {'en': {'usable': True, 'test_date': date(2026, 11, 22),
                       'skills': {s: {'benchmark': 9} for s in ('listening', 'reading', 'writing', 'speaking')}}}
    facts = {'ranking_facts': BASE}
    result = crs_assessment_service.review_crs_inputs(facts, language, as_of=utc_day)
    assert result['score'] == 469
    future = crs_assessment_service.review_crs_inputs(facts, language, as_of=utc_day + timedelta(days=1))
    assert future['score'] is None


@pytest.mark.parametrize('language', ['en', 'fr'])
def test_crs_handoff_and_shared_notice_describe_active_conditional_estimates(language):
    reply = boundary_response('crs', language)['reply']
    assert content_scope.crs_disclosure(language) in reply
    assert content_scope.crs_disclosure(language) in content_scope.notice(language)
    frontend = Path(__file__).parents[2] / 'frontend/src/components/OfficialCrsHandoff.jsx'
    assert content_scope.crs_disclosure(language) in frontend.read_text(encoding='utf-8')
    assert ('déterministe' if language == 'fr' else 'deterministic') in reply
    assert ('incompl' if language == 'fr' else 'incomplete') in reply
    assert 'IRCC' in reply
    assert ('désactivé pendant' if language == 'fr' else 'disabled while') not in reply
    client = provider(language)
    result = generate(message='Calculez mon score SCG.' if language == 'fr' else 'Calculate my CRS score.',
                      language=language, context={}, client_factory=lambda: client)
    assert result['ai_status'] == 'not_requested'
    client.chat.completions.create.assert_not_called()


@pytest.mark.parametrize('owner_plan', ['free', 'individual_pro'])
@pytest.mark.parametrize('other_plan', ['free', 'individual_pro'])
def test_owned_generated_document_delete_independent_of_plan(documents_api, owner_plan, other_plan):
    client = documents_api
    client.app.include_router(generated_document_routes.router)
    dependency = client.app.dependency_overrides[get_db]()
    db = next(dependency)
    try:
        for identifier, plan in ((1, owner_plan), (2, other_plan)):
            user = db.get(User, identifier)
            user.plan = plan
            user.subscription_status = 'active' if plan != 'free' else None
            user.subscription_current_period_end = datetime.now(timezone.utc) + timedelta(days=1) if plan != 'free' else None
        db.commit()
    finally:
        dependency.close()
    owner, other = {'X-Test-User': '1'}, {'X-Test-User': '2'}
    created = client.post('/documents/', headers=owner, json={
        'document_type': 'letter_of_explanation', 'title': 'Synthetic UAT',
        'language': 'en', 'content': 'Synthetic draft only.'})
    assert created.status_code == 200
    path = f"/documents/{created.json()['id']}"
    assert client.delete(path).status_code == 401
    assert client.delete(path, headers=other).status_code == 404
    assert client.get(path, headers=owner).status_code == 200
    if owner_plan == 'free':
        assert client.put(path, headers=owner, json={'content': 'Changed'}).status_code == 403
        assert client.post(path + '/duplicate', headers=owner).status_code == 403
    assert client.delete(path, headers=owner).status_code == 200
    assert client.get(path, headers=owner).status_code == 404
    assert client.delete(path, headers=owner).status_code == 404
