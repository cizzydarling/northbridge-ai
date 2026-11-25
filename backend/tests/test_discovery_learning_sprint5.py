"""Synthetic discovery/learning contracts; no live feeds, question imports or provider calls."""
from datetime import datetime,timedelta,timezone
import pytest
from backend.tests.test_sprint2_language_preparation import sprint_api
from app.routes import career_match_routes,citizenship_routes
from app.services import career_match_service
from app.models.user_models import User
from app.models.profile_model import Profile
from app.models.citizenship_models import LanguagePracticeSession,CitizenshipQuizAttempt
from app.models.career_match_models import SavedCareerJob

A={'X-Test-User':'1'}
B={'X-Test-User':'2'}
@pytest.fixture
def learning_api(sprint_api,monkeypatch):
 c,sessions=sprint_api
 c.app.include_router(career_match_routes.router)
 c.app.include_router(citizenship_routes.router)
 monkeypatch.setattr(career_match_service,'_load_job_bank_postings',lambda:([],'not_configured',''))
 return c,sessions

def plan(sessions,user_id,value):
 with sessions() as db:
  user=db.get(User,user_id);user.plan=value;user.subscription_status='active';user.subscription_current_period_end=datetime.now(timezone.utc)+timedelta(days=30);db.commit()

@pytest.mark.parametrize('language',['en','fr'])
def test_career_preserves_research_and_all_territories_without_invented_metrics(learning_api,monkeypatch,language):
 c,_=learning_api
 def forbidden(*args,**kwargs):pytest.fail('Unsupported province arithmetic must never run')
 monkeypatch.setattr(career_match_service,'_score_province',forbidden)
 response=c.post('/career-match/match',headers=A,json={'occupation':'Administrative officer','noc_code':'13100','preferred_provinces':['NT','NU','YT'],'language':language})
 assert response.status_code==200,response.text
 data=response.json();assert data['metrics_verified'] is False
 assert {row['province_code'] for row in data['matches'][:3]}=={'NT','NU','YT'}
 assert len(data['matches'])==6
 for match in data['matches']:
  assert match['match_score'] is None
  assert match['demand_level']=='unverified' and match['estimated_wage_range']=='unverified'
  assert match['related_pathway']==''
  assert {link['kind'] for link in match['job_links']}=={'official_search','occupation_reference'}
  assert all(link['url'].startswith('https://') for link in match['job_links'])

def test_unknown_occupation_is_not_replaced_with_a_fabricated_profession(learning_api):
 c,_=learning_api
 response=c.post('/career-match/match',headers=A,json={'use_profile_defaults':False})
 assert response.status_code==200,response.text
 assert response.json()['occupation']=='' and response.json()['matches']==[]

@pytest.mark.parametrize('value,expected',[('free',2),('individual_pro',6),('premium',6)])
def test_existing_career_entitlements_saved_search_ownership_and_deletion(learning_api,value,expected):
 c,sessions=learning_api;plan(sessions,1,value)
 result=c.post('/career-match/match',headers=A,json={'occupation':'Synthetic administrative research','noc_code':'13100'}).json()
 assert len(result['matches'])==expected
 payload={'title':'Synthetic official search','province':'Ontario','occupation':'Synthetic administrative research','job_url':'https://www.jobbank.gc.ca/jobsearch/jobsearch?searchstring=synthetic','source':'Job Bank'}
 saved=c.post('/career-match/saved-jobs',headers=A,json=payload)
 assert saved.status_code==(403 if value=='free' else 200)
 if value=='free':return
 assert c.post('/career-match/saved-jobs',headers=A,json=payload).json()['id']==saved.json()['id']
 plan(sessions,2,'individual_pro')
 assert c.get('/career-match/saved-jobs',headers=B).json()==[]
 assert c.delete('/career-match/saved-jobs/'+str(saved.json()['id']),headers=B).status_code==404
 assert c.delete('/career-match/saved-jobs/'+str(saved.json()['id']),headers=A).status_code==200
 with sessions() as db:assert db.query(SavedCareerJob).count()==0

@pytest.mark.parametrize('language',['en','fr'])
def test_configured_listing_is_distinct_from_search_and_unknown_location_is_not_assigned(learning_api,monkeypatch,language):
 c,sessions=learning_api;plan(sessions,1,'premium')
 monkeypatch.setattr(career_match_service,'_load_job_bank_postings',lambda:([
  {'title':'SYNTHETIC ONLY administrative officer','url':'https://www.jobbank.gc.ca/jobsearch/jobposting/synthetic-only','description':'Synthetic local test feed','province_code':'ON','noc_code':'13100','employer':'Synthetic employer'},
  {'title':'SYNTHETIC unknown location','url':'https://www.jobbank.gc.ca/jobsearch/jobposting/unknown-synthetic-only','description':'Synthetic admin','province_code':'','noc_code':'13100'}],'live',''))
 result=c.post('/career-match/match',headers=A,json={'occupation':'Administrative officer','noc_code':'13100','preferred_provinces':['ON'],'language':language}).json()
 postings=[(match['province_code'],link) for match in result['matches'] for link in match['job_links'] if link['kind']=='posting']
 assert len(postings)==1 and postings[0][0]=='ON'
 assert 'Synthetic employer' in postings[0][1]['title']
 plan(sessions,1,'individual_pro')
 pro=c.post('/career-match/match',headers=A,json={'occupation':'Administrative officer','noc_code':'13100','preferred_provinces':['ON']}).json()
 assert all(link['kind']!='posting' for match in pro['matches'] for link in match['job_links'])

@pytest.mark.parametrize('target',['en','fr'])
@pytest.mark.parametrize('score',[None,0,100])
def test_practice_persistence_never_updates_qualifying_evidence_or_profile(learning_api,target,score):
 c,sessions=learning_api;plan(sessions,1,'premium')
 evidence=c.get('/language-assessments',headers=A).json()
 with sessions() as db:
  p=db.query(Profile).filter_by(user_id=1).one();before=(p.language_score,p.english_language_score,p.french_language_score,p.education)
 prompts=c.get('/citizenship/language-prompts?language='+target,headers=A)
 assert prompts.status_code==200 and prompts.json()['prompts']
 saved=c.post('/citizenship/language-sessions',headers=A,json={'target_language':target,'practice_type':'citizenship_conversation','prompt':prompts.json()['prompts'][0],'response_text':'Synthetic practice response only.','self_score':score})
 assert saved.status_code==200,saved.text
 assert saved.json()['self_score']==score and saved.json()['user_id']==1
 assert c.get('/citizenship/language-sessions',headers=A).json()[0]['id']==saved.json()['id']
 plan(sessions,2,'premium');assert c.get('/citizenship/language-sessions',headers=B).json()==[]
 assert c.get('/language-assessments',headers=A).json()==evidence
 with sessions() as db:
  p=db.query(Profile).filter_by(user_id=1).one();assert (p.language_score,p.english_language_score,p.french_language_score,p.education)==before

@pytest.mark.parametrize('value',['free','individual_pro','premium'])
def test_citizenship_attempts_are_owned_practice_and_do_not_become_language_evidence(learning_api,value):
 c,sessions=learning_api;plan(sessions,1,value)
 before=c.get('/language-assessments',headers=A).json()
 questions=c.get('/citizenship/questions?limit=1&language=fr',headers=A).json();assert len(questions)==1
 result=c.post('/citizenship/quiz-attempts',headers=A,json={'language':'fr','mode':'practice','answers':[{'question_id':questions[0]['id'],'selected_option_index':0,'option_order':questions[0]['option_order']}]})
 assert result.status_code==200,result.text
 assert (result.json()['attempt_id'] is not None)==(value!='free')
 assert result.json()['total_questions']==1 and result.json()['score_percent'] in [0,100]
 assert c.get('/language-assessments',headers=A).json()==before
 plan(sessions,2,'individual_pro');assert c.get('/citizenship/progress',headers=B).json()['attempts_count']==0
 with sessions() as db:
  assert db.query(CitizenshipQuizAttempt).filter_by(user_id=1).count()==(0 if value=='free' else 1)
  assert db.query(LanguagePracticeSession).count()==0

def test_free_and_pro_practice_and_mock_gates_remain_enforced(learning_api):
 c,sessions=learning_api
 for value in ['free','individual_pro']:
  plan(sessions,1,value)
  assert c.get('/citizenship/language-prompts',headers=A).status_code==403
  assert c.get('/citizenship/language-sessions',headers=A).status_code==403
  assert c.post('/citizenship/language-sessions',headers=A,json={'prompt':'Synthetic','response_text':'Synthetic'}).status_code==403
  assert c.get('/citizenship/questions?mode=mock',headers=A).status_code==403

@pytest.mark.parametrize('url',['','javascript:alert(1)','https://user:password@example.invalid/job'])
def test_feed_missing_or_unsafe_urls_are_not_replaced_with_fake_posting_links(url):
    xml=('<jobs><job><title>Synthetic only</title><url>'+url+'</url><provincecode>ON</provincecode></job></jobs>').encode()
    assert career_match_service._parse_job_bank_xml(xml)==[]

def test_feed_failures_do_not_disclose_internal_details(learning_api,monkeypatch):
    c,sessions=learning_api;plan(sessions,1,'premium')
    monkeypatch.setattr(career_match_service,'_load_job_bank_postings',lambda:([],'failed','synthetic-private-feed-detail'))
    response=c.post('/career-match/match',headers=A,json={'occupation':'Synthetic officer','noc_code':'13100'})
    assert response.status_code==200
    assert 'synthetic-private-feed-detail' not in response.text
    assert all(match['live_data_status']=='failed' for match in response.json()['matches'])
