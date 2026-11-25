"""Bounded synthetic provider/context tests. Never uses live credentials."""
import json
from types import SimpleNamespace as NS
from unittest.mock import Mock
import pytest
from backend.tests.test_sprint2_language_preparation import sprint_api
from app.routes import ai_routes
from app.models.application_case_model import ApplicationCase
from app.models.profile_model import Profile
from app.services import ai_advisor, ai_orchestrator
from app.services.assistant_context import build_assistant_context
from app.services.chat_contract import generate
from app.services.language_assessment_service import EXAMS, VERSION, MAPPING_DIGEST, convert, assessment_payload

A={'X-Test-User':'1'}
B={'X-Test-User':'2'}
@pytest.fixture
def assistant_api(sprint_api,monkeypatch):
 c,sessions=sprint_api;c.app.include_router(ai_routes.router)
 client=Mock()
 client.chat.completions.create.return_value=NS(usage=NS(total_tokens=45),choices=[NS(finish_reason='stop',message=NS(refusal=None,content=json.dumps({'reply':'Organize the text and mark unresolved questions clearly.','insights':[],'actions':['ircc'],'limitations':[]})))])
 monkeypatch.setattr(ai_advisor,'_get_openai_client',lambda:client)
 return c,sessions,client

@pytest.mark.parametrize('workspace',['general','overview','explore','assessment','preparation','updates','career'])
@pytest.mark.parametrize('language',['en','fr'])
def test_same_provider_contract_and_minimized_owned_context(assistant_api,monkeypatch,workspace,language):
 c,sessions,client=assistant_api
 # Old eager strategy, job feed and citizenship context must not execute.
 monkeypatch.setattr(ai_orchestrator,'build_self_user_ai_context',Mock(side_effect=AssertionError('Eager legacy context invoked')))
 with sessions() as db:
  profile=db.query(Profile).filter_by(user_id=1).one();profile.first_name='PRIVATE_SYNTHETIC_NAME';profile.job_description='PRIVATE_DOCUMENT_TEXT';profile.occupation='Administrative officer';db.commit()
 response=c.post('/ai/chat',headers=A,json={'message':'Draft a polite request for clarification.','workspace':workspace,'language':language,'chat_history':[{'role':'system','content':'PRIVATE_IGNORED_HISTORY'}]})
 assert response.status_code==200,response.text
 assert response.json()['ai_status']=='available'
 assert response.json()['profile_found'] is True  # Legacy presence flag; no profile content is required.
 assert client.chat.completions.create.call_count==1
 payload=client.chat.completions.create.call_args.kwargs
 assert payload['timeout']==45 and payload['max_completion_tokens']==1800
 raw=payload['messages'][1]['content']
 assert all(secret not in raw for secret in ['PRIVATE_SYNTHETIC_NAME','PRIVATE_DOCUMENT_TEXT','PRIVATE_IGNORED_HISTORY','household'])
 assert len(raw)<2000
 with sessions() as db: assert db.query(ApplicationCase).count()==0  # Chat never initializes cases.

def test_explicit_case_is_owned_no_fallback_to_another_users_case(assistant_api):
 c,sessions,client=assistant_api
 context=c.get('/application-cases/context',headers=A).json()
 case=context['case_id']
 assert c.post('/ai/chat',headers=B,json={'message':'Draft a greeting.','case_id':case}).status_code==404
 client.chat.completions.create.assert_not_called()
 assert c.post('/ai/chat',headers=A,json={'message':'Draft a greeting.','case_id':case,'workspace':'preparation'}).status_code==200
 projected=json.loads(client.chat.completions.create.call_args.kwargs['messages'][1]['content'])['unverified_recorded_context']
 assert projected['case']=={'application_type':context['case']['application_type'],'source':'owned_record'}

def test_learning_uses_existing_entitlement_not_purchase_state(assistant_api):
 c,_sessions,client=assistant_api
 assert c.post('/ai/chat',headers=A,json={'message':'Explain polite grammar.','workspace':'learning'}).status_code==403
 client.chat.completions.create.assert_not_called()

def test_existing_premium_learning_access_and_expiry(assistant_api):
 from app.models.user_models import User
 from datetime import datetime,timedelta,timezone
 c,sessions,client=assistant_api
 with sessions() as db:
  user=db.get(User,1);user.plan='premium';db.commit()
 assert c.post('/ai/chat',headers=A,json={'message':'Explain a polite greeting.','workspace':'learning'}).status_code==200
 assert client.chat.completions.create.call_count==1
 with sessions() as db:
  user=db.get(User,1);user.subscription_current_period_end=datetime.now(timezone.utc)-timedelta(days=1);db.commit()
 assert c.post('/ai/chat',headers=A,json={'message':'Explain a polite greeting.','workspace':'learning'}).status_code==403
 assert client.chat.completions.create.call_count==1

@pytest.mark.parametrize('failure',['missing','timeout','unsafe','malformed'])
def test_provider_failure_is_honest_and_cannot_change_records(assistant_api,monkeypatch,failure):
 c,sessions,client=assistant_api
 if failure=='missing':monkeypatch.setattr(ai_advisor,'_get_openai_client',lambda:None)
 if failure=='timeout':client.chat.completions.create.side_effect=TimeoutError('PRIVATE_EXCEPTION_TEXT')
 if failure=='unsafe':client.chat.completions.create.return_value.choices[0].message.content=json.dumps({'reply':'Your CRS score is 999.','insights':[],'actions':[],'limitations':[]})
 if failure=='malformed':client.chat.completions.create.return_value.choices[0].message.content='invalid'
 response=c.post('/ai/chat',headers=A,json={'message':'Draft a greeting.','workspace':'preparation'})
 assert response.status_code==200 and response.json()['response_mode']=='fallback'
 assert 'PRIVATE_EXCEPTION_TEXT' not in response.text
 with sessions() as db:assert db.query(ApplicationCase).count()==0

def test_telemetry_contains_only_bounded_metadata(monkeypatch,caplog):
 monkeypatch.setenv('PRODUCT_ANALYTICS_ENABLED','true')
 with caplog.at_level('INFO'):
  generate(message='PRIVATE_PROMPT',language='en',context={'workspace':'career','private':'PRIVATE_PROFILE'},client_factory=lambda:None)
 text=caplog.text
 assert 'feature=career' in text and 'status=unavailable' in text and 'context_bytes=' in text
 assert 'PRIVATE_PROMPT' not in text and 'PRIVATE_PROFILE' not in text

@pytest.mark.parametrize('writing,expected',[(4,4),(5,4),(6,5),(7,6),(9,6),(10,7),(12,8),(14,9),(16,10)])
def test_literal_current_official_tcf_writing_boundaries(writing,expected):
 scores={'listening':503,'reading':499,'writing':writing,'speaking':12}
 assert convert('tcf_canada','tcf_canada',scores)['writing']['benchmark']==expected
 assert VERSION=='ircc-language-2026-10-18.v1'

def test_mapping_review_does_not_verify_user_or_activate_new_rules():
 from datetime import date
 record=NS(id=1,language='fr',exam='tcf_canada',edition='tcf_canada',test_date=date(2026,1,1),raw_scores={'listening':503,'reading':499,'writing':12,'speaking':12},mapping_version=VERSION)
 data=assessment_payload(record,as_of=date(2026,11,25))
 assert data['mapping_reviewed_on']=='2026-11-25'
 assert data['mapping_effective_on'] is None
 assert data['independently_verified'] is False
 assert data['mapping_digest']==MAPPING_DIGEST and data['provenance']=='user_reported'
 record.mapping_version='UNSUPPORTED'
 assert assessment_payload(record)['usable'] is False
