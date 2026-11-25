"""Progressive entry does not weaken full-profile/evidence requirements."""
from types import SimpleNamespace
import pytest
from backend.tests.test_sprint2_language_preparation import sprint_api
from app.routes import app_routes, profile_routes
from app.models.profile_model import Profile

def identity(**overrides):
    return SimpleNamespace(first_name='Camille',last_name='Synthetic',current_country='Canada',preferred_language='fr',**overrides)

@pytest.mark.parametrize('profile',[None,SimpleNamespace(),identity(age=28)])
def test_entry_does_not_imply_full_profile(profile):
    assert not app_routes.is_profile_complete(profile)
    assert app_routes.is_workspace_ready(profile) == bool(profile and hasattr(profile,'last_name'))

@pytest.mark.parametrize('field',['first_name','last_name','current_country','preferred_language'])
@pytest.mark.parametrize('value',[None,'','   ',123])
def test_real_identity_required(field,value):
    p=identity();setattr(p,field,value)
    assert not app_routes.is_workspace_ready(p)

def test_unsupported_interface_language_not_entry_ready():
    p=identity();p.preferred_language='de'
    assert not app_routes.is_workspace_ready(p)

@pytest.mark.parametrize('language',['en','fr'])
def test_partial_profile_patch_preserves_completed_fields_and_identity(sprint_api,language):
    c,sessions=sprint_api
    c.app.include_router(app_routes.router);c.app.include_router(profile_routes.router)
    with sessions() as db:
        p=db.query(Profile).filter_by(user_id=1).one()
        p.noc_code='13100';p.occupation='Administrative officer';p.education='bachelor';p.age=28
        db.commit()
    response=c.patch('/profiles/me',headers={'X-Test-User':'1'},json=dict(first_name='Camille',last_name='Synthetic',current_country='Canada',preferred_language=language))
    assert response.status_code==200,response.text
    result=c.get('/app/bootstrap',headers={'X-Test-User':'1'})
    assert result.status_code==200,result.text
    assert result.json()['workspace_ready'] is True
    assert result.json()['profile_complete'] is False
    with sessions() as db:
        p=db.query(Profile).filter_by(user_id=1).one()
        assert (p.noc_code,p.occupation,p.education,p.age)==('13100','Administrative officer','bachelor',28)
    assert c.get('/app/bootstrap',headers={'X-Test-User':'2'}).json()['workspace_ready'] is False
