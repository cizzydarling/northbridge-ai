"""Explicit standalone generation must not import case facts or acquire a case."""
import pytest
from backend.tests.test_sprint2_language_preparation import sprint_api
from backend.tests.test_preparation_workspace_sprint4 import preparation_api, cases, generated, A, B
from app.routes import ai_routes
from app.models.generated_document_model import GeneratedDocument

TYPES=['letter_of_explanation','study_plan','client_submission_notes','travel_history_explanation','proof_of_funds_explanation','relationship_explanation']

@pytest.mark.parametrize('language',['en','fr'])
@pytest.mark.parametrize('document_type',TYPES)
@pytest.mark.parametrize('headers,owner',[(A,1),(B,2)])
def test_standalone_all_types_are_unassigned_without_case_or_family_facts(preparation_api,monkeypatch,language,document_type,headers,owner):
    c,sessions=preparation_api;cases(c);seen=[]
    def generate(**kwargs):
        seen.append(kwargs);return {**generated(language),'document_type':document_type}
    monkeypatch.setattr(ai_routes,'generate_document_draft',generate)
    monkeypatch.setattr(ai_routes,'resolve_application_context',lambda *args,**kwargs:pytest.fail('Standalone must not resolve a case'))
    response=c.post('/ai/generate-document',headers=headers,json={'draft_scope':'standalone','case_id':None,'document_type':document_type,'language':language,'additional_instructions':'Synthetic user-supplied facts only'})
    assert response.status_code==200,response.text
    assert seen[0]['application']=={'family_context':{},'matter_type':None,'intake_payload':{}}
    with sessions() as db:
        saved=db.query(GeneratedDocument).filter_by(user_id=owner).one()
        assert saved.application_case_id is None
        assert response.json()['document_id']==saved.id
        document_id=saved.id
    assert response.json()['locked']==(owner==2)
    changed=c.put(f'/documents/{document_id}',headers=headers,json={'content':'Synthetic edited source text.'})
    assert changed.status_code==(200 if owner==1 else 403)

@pytest.mark.parametrize('path',['/ai/generate-document','/ai/generate-document/docx'])
@pytest.mark.parametrize('case_kind',['owned','foreign'])
def test_contradictory_standalone_case_is_rejected_before_provider(preparation_api,monkeypatch,path,case_kind):
    c,_=preparation_api;cid=c.get('/application-cases/context',headers=A if case_kind=='owned' else B).json()['case_id']
    monkeypatch.setattr(ai_routes,'generate_document_draft',lambda **kwargs:pytest.fail('Contradictory scope must fail validation'))
    assert c.post(path,headers=A,json={'draft_scope':'standalone','case_id':cid,'document_type':'study_plan'}).status_code==422

@pytest.mark.parametrize('language',['en','fr'])
def test_reviewed_standalone_docx_keeps_paid_guard_and_never_resolves_case(preparation_api,monkeypatch,language):
    c,_=preparation_api
    monkeypatch.setattr(ai_routes,'resolve_application_context',lambda *args,**kwargs:pytest.fail('Standalone export must not resolve case'))
    data={'draft_scope':'standalone','document_type':'study_plan','language':language,'reviewed_content':'Synthetic reviewed text only.'}
    response=c.post('/ai/generate-document/docx',headers=A,json=data)
    assert response.status_code==200,response.text
    assert response.content.startswith(b'PK')
    assert c.post('/ai/generate-document/docx',headers=B,json=data).status_code==403
