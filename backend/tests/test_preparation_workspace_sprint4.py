"""Selected-case drafting/review/export. Synthetic local data; provider is replaced."""
from datetime import datetime, timedelta, timezone
from io import BytesIO
from zipfile import ZipFile
import pytest
from backend.tests.test_sprint2_language_preparation import sprint_api
from app.models.user_models import User
from app.models.generated_document_model import GeneratedDocument
from app.routes import ai_routes, document_review_routes, generated_document_routes

A = {"X-Test-User": "1"}
B = {"X-Test-User": "2"}

@pytest.fixture
def preparation_api(sprint_api, monkeypatch):
    client, sessions = sprint_api
    client.app.include_router(ai_routes.router)
    client.app.include_router(document_review_routes.router)
    client.app.include_router(generated_document_routes.router)
    for module in (ai_routes, document_review_routes):
        monkeypatch.setattr(module, "build_strategy", lambda *args, **kwargs: {})
        monkeypatch.setattr(module, "build_user_decision_context", lambda **kwargs: {})
    with sessions() as db:
        user = db.get(User, 1)
        user.email_confirmed_at = datetime.now(timezone.utc)
        db.commit()
    return client, sessions

def cases(client):
    first = client.get('/application-cases/context', headers=A).json()['case_id']
    second = client.post('/application-cases', headers=A, json={'application_type':'study_permit','case_title':'Separate synthetic study case'}).json()['id']
    # Distinct intake markers are never interchanged or modified by generation.
    for cid, kind, marker in [(first,'permanent_residence','SAVED-A'), (second,'study_permit','SAVED-B')]:
        response = client.post('/self/workspace', headers=A, json={'case_id':cid,'matter_type':kind,'intake':{'preparation_note':marker}})
        assert response.status_code == 200, response.text
    client.post(f'/application-cases/{first}/activate', headers=A)
    return first, second

def generated(language):
    return {'title':'Synthetic preparation', 'document_type':'letter_of_explanation', 'language':language,
            'content':'Synthetic text with [MISSING FACT] placeholder. Human review required.', 'disclaimer':'Preparation only.'}

@pytest.mark.parametrize('language', ['en','fr'])
def test_explicit_case_owns_generated_draft_and_minimum_family_context(preparation_api, monkeypatch, language):
    c, sessions = preparation_api
    first, second = cases(c)
    captured=[]
    def generate(**kwargs):
        captured.append(kwargs)
        return generated(language)
    monkeypatch.setattr(ai_routes, 'generate_document_draft', generate)
    response=c.post('/ai/generate-document', headers=A, json={'case_id':second,'document_type':'letter_of_explanation','language':language})
    assert response.status_code==200,response.text
    assert captured[0]['application']['intake_payload']['preparation_note']=='SAVED-B'
    family=captured[0]['application']['family_context']
    assert family['case_id']==second
    assert all(not set(m).intersection({'first_name','last_name','email','date_of_birth','nationality'}) for m in family['members'])
    assert c.get('/application-cases/context',headers=A).json()['case_id']==first  # no implicit activation
    rows=c.get(f'/preparation/cases/{second}/drafts',headers=A).json()
    assert len(rows)==1 and rows[0]['case_id']==second and rows[0]['revision']==1
    assert c.get(f'/preparation/cases/{first}/drafts',headers=A).json()==[]
    assert c.get(f'/preparation/cases/{second}/drafts',headers=B).status_code==404
    assert c.get(f'/self/application/saved?case_id={second}',headers=A).json()['intake_payload']['preparation_note']=='SAVED-B'
    with sessions() as db:
        assert db.query(GeneratedDocument).one().application_case_id==second

@pytest.mark.parametrize('path',['/ai/generate-document','/ai/generate-document/docx','/documents/review'])
def test_foreign_case_rejected_before_provider(preparation_api, monkeypatch, path):
    c,_=preparation_api
    foreign=c.get('/application-cases/context',headers=B).json()['case_id']
    def forbidden(**kwargs):
        pytest.fail('Provider must not receive foreign case data')
    monkeypatch.setattr(ai_routes,'generate_document_draft',forbidden)
    monkeypatch.setattr(document_review_routes,'review_document_with_ai',forbidden)
    response=c.post(path,headers=A,json={'case_id':foreign,'document_type':'letter_of_explanation','content':'Synthetic review text sufficiently long.'})
    assert response.status_code==404,response.text

@pytest.mark.parametrize('invalid',[0,-1,True,'1',1.5])
def test_invalid_case_ids_fail_closed(preparation_api, invalid):
    c,_=preparation_api
    for path in ['/ai/generate-document','/documents/review']:
        assert c.post(path,headers=A,json={'case_id':invalid,'document_type':'letter_of_explanation','content':'Synthetic document text for validation.'}).status_code==422

@pytest.mark.parametrize('language',['en','fr'])
def test_review_uses_selected_saved_answers_without_writes(preparation_api,monkeypatch,language):
    c,_=preparation_api
    first,second=cases(c)
    seen=[]
    monkeypatch.setattr(document_review_routes,'build_user_decision_context',lambda **kwargs: seen.append(kwargs) or {})
    monkeypatch.setattr(document_review_routes,'review_document_with_ai',lambda **kwargs: {
        'language':language,'document_type':kwargs['document_type'],'summary':'Automated organization only',
        'strengths':[],'concerns':['Verify facts'],'missing_support':['No evidence verified'],
        'improvement_actions':['Review placeholders'],'reviewed_document_preview':kwargs['content'],'disclaimer':'Not official completeness.'})
    response=c.post('/documents/review',headers=A,json={'case_id':second,'language':language,'document_type':'letter_of_explanation','content':'Synthetic explicit text, not household documents.'})
    assert response.status_code==200,response.text
    assert c.get('/application-cases/context',headers=A).json()['case_id']==first
    assert c.get(f'/preparation/cases/{second}/drafts',headers=A).json()==[]

@pytest.mark.parametrize('plan,allowed',[('free',False),('individual_pro',True),('premium',True)])
def test_reviewed_docx_exports_exact_text_without_ai_and_preserves_entitlements(preparation_api,monkeypatch,plan,allowed):
    c,sessions=preparation_api
    case_id=c.get('/application-cases/context',headers=A).json()['case_id']
    with sessions() as db:
        user=db.get(User,1);user.plan=plan;user.subscription_status='active';user.subscription_current_period_end=datetime.now(timezone.utc)+timedelta(days=30);db.commit()
    def forbidden(**kwargs):pytest.fail('Reviewed export must not regenerate unseen AI text')
    monkeypatch.setattr(ai_routes,'generate_document_draft',forbidden)
    response=c.post('/ai/generate-document/docx',headers=A,json={'case_id':case_id,'document_type':'letter_of_explanation',
        'reviewed_title':'Reviewed synthetic draft','reviewed_content':'EXACT REVIEWED TEXT [MISSING FACT] must remain.'})
    assert response.status_code==(200 if allowed else 403),response.text[:100] if not allowed else ''
    if allowed:
        with ZipFile(BytesIO(response.content)) as archive:
            assert 'EXACT REVIEWED TEXT [MISSING FACT] must remain.' in archive.read('word/document.xml').decode()

def test_historical_unassigned_drafts_are_preserved(preparation_api,monkeypatch):
    c,sessions=preparation_api
    monkeypatch.setattr(ai_routes,'generate_document_draft',lambda **kwargs:generated('en'))
    response=c.post('/ai/generate-document',headers=A,json={'document_type':'letter_of_explanation'})
    assert response.status_code==200,response.text
    with sessions() as db:assert db.query(GeneratedDocument).one().application_case_id is None

@pytest.mark.parametrize('language',['en','fr'])
def test_free_generation_keeps_preview_and_cannot_create_full_case_draft(preparation_api,monkeypatch,language):
    c,sessions=preparation_api
    case_id=c.get('/application-cases/context',headers=B).json()['case_id']
    monkeypatch.setattr(ai_routes,'generate_document_draft',lambda **kwargs:generated(language))
    response=c.post('/ai/generate-document',headers=B,json={'case_id':case_id,'document_type':'letter_of_explanation','language':language})
    assert response.status_code==200,response.text
    assert response.json()['locked'] is True
    assert c.get(f'/preparation/cases/{case_id}/drafts',headers=B).json()==[]
    with sessions() as db:
        assert db.query(GeneratedDocument).one().application_case_id is None

@pytest.mark.parametrize('plan',['free','individual_pro','premium'])
def test_existing_duplicate_delete_and_case_export_policies(preparation_api,plan):
    c,sessions=preparation_api
    first,second=cases(c)
    draft=c.post(f'/preparation/cases/{second}/drafts',headers=A,json={'language':'en'})
    assert draft.status_code==201,draft.text
    original=draft.json()
    with sessions() as db:
        user=db.get(User,1);user.plan=plan;db.commit()
    assert c.get(f'/preparation/cases/{second}/drafts',headers=A).json()[0]['content']==original['content']
    copied=c.post(f"/documents/{original['id']}/duplicate",headers=A)
    assert copied.status_code==(403 if plan=='free' else 200),copied.text
    if plan!='free':
        assert copied.json()['application_case_id']==second
        assert copied.json()['revision']==1
    edited=c.patch(f"/preparation/drafts/{original['id']}",headers=A,json={'revision':original['revision'],'title':'Synthetic edit','content':'Synthetic saved edit'})
    assert edited.status_code==(403 if plan=='free' else 200),edited.text
    assert c.get(f"/preparation/drafts/{original['id']}/export.docx",headers=A).status_code==(403 if plan=='free' else 200)
    assert c.delete(f"/documents/{original['id']}",headers=B).status_code==404
    assert c.delete(f"/documents/{original['id']}",headers=A).status_code==200
    assert c.get(f'/preparation/cases/{first}/drafts',headers=A).json()==[]
