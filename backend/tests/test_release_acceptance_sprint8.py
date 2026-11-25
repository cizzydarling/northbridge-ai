"""Production-mode denial uses the real billing router and isolated synthetic DB."""
import pytest
from app.models.user_models import User
from app.routes import billing_routes as billing
from backend.tests.test_billing_entitlements import env, headers  # noqa: F401
from unittest.mock import Mock
from types import SimpleNamespace
import json

@pytest.mark.parametrize('environment',['production','staging','', 'prod'])
@pytest.mark.parametrize('plan',['pro','premium','agent_pro','admin'])
def test_production_dev_control_cannot_change_entitlements(env,monkeypatch,environment,plan):
    monkeypatch.setattr(billing,'APP_ENV',environment)
    with env.db() as db:
        before=(db.get(User,1).plan,db.get(User,1).role,db.get(User,1).subscription_status)
    response=env.client.post('/billing/dev/set-plan',headers=headers(),json={
        'plan':plan,'role':'admin','subscription_status':'active','user_id':2})
    assert response.status_code==404
    with env.db() as db:
        assert (db.get(User,1).plan,db.get(User,1).role,db.get(User,1).subscription_status)==before
        assert db.get(User,2).plan=='free'

@pytest.mark.parametrize('path',['/_test/sprint2-access','/_test/reset','/_test/isolation'])
def test_fixture_routes_are_not_billing_application_routes(env,path):
    assert env.client.post(path,headers=headers(),json={'plan':'premium','admin':True}).status_code==404

@pytest.mark.parametrize('language',['en','fr'])
def test_review_preview_cannot_introduce_provider_invented_facts(monkeypatch,language):
    from app.services import document_review_service as service
    client=Mock()
    client.chat.completions.create.return_value=SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps({
        'summary':'Review the dates.','strengths':['Clear wording.'],'concerns':['Dates unknown.'],
        'missing_support':['Source dates.'],'improvement_actions':['Check dates.'],
        'reviewed_document_preview':'I have a doctorate and will return home in 2027.'})))])
    monkeypatch.setattr(service,'get_openai_client',lambda:client)
    source='I keep a dated list of questions.'
    result=service.review_document_with_ai(document_type='letter_of_explanation',content=source,language=language,
        review_depth='standard',additional_context=None,profile=None,strategy=None,decision=None)
    assert result['reviewed_document_preview']==source
    assert 'unverified data' in client.chat.completions.create.call_args.kwargs['messages'][0]['content']

@pytest.mark.parametrize('value,expected',[
    ('Check the source dates.',['Check the source dates.']),
    (['Check dates.','Check dates.','  Review wording.  '],['Check dates.','Review wording.']),
    ({'instruction':'untrusted'},[]),(None,[]),([False,42,{'x':'y'},'Valid finding.'],['Valid finding.'])])
def test_review_findings_never_split_strings_into_characters(value,expected):
    from app.services.document_review_service import _trim_list
    assert _trim_list(value,6)==expected

@pytest.mark.parametrize('text',[
    'The letter is unlikely to satisfy immigration authorities.',
    'Immigration officers will accept this document.',
    'Les autorités accepteront cette lettre.',
    'Ce texte est susceptible d’être approuvé.'])
def test_document_review_cannot_predict_authority_response(text):
    from app.services.content_scope import guard_generated_text
    assert guard_generated_text(text)!=text
