"""Minimum necessary, read-only contextual chat projection. No secondary AI engine."""
from fastapi import HTTPException
from app.models.application_case_model import ApplicationCase
from app.models.profile_model import Profile
from app.core.access_control import get_feature_access_map

WORKSPACES = {'general', 'overview', 'explore', 'assessment', 'learning', 'preparation', 'updates', 'career'}

def build_assistant_context(db, user, workspace, case_id=None):
    if workspace not in WORKSPACES:
        raise HTTPException(422, 'Unsupported workspace')
    if workspace == 'learning' and not get_feature_access_map(user)['language_practice']:
        raise HTTPException(403, 'Existing language-practice entitlement required')
    query = db.query(ApplicationCase).filter(ApplicationCase.owner_user_id == user.id)
    case = query.filter(ApplicationCase.id == case_id).first() if case_id else query.filter(ApplicationCase.is_active.is_(True)).first()
    if case_id is not None and case is None:
        raise HTTPException(404, 'Case not found')
    context = {'workspace': workspace, 'mode': 'educational_explanation_only',
               'actual_and_hypothetical_evidence': 'not supplied; never infer or calculate',
               'approved_current_rule_data': []}
    if case:
        context['case'] = {'application_type': case.application_type, 'source': 'owned_record'}
    # Names, contact details, documents, intake, household and numerical evidence
    # are unnecessary for this bounded assistance. Do not query or send them.
    if workspace in {'career', 'explore'}:
        profile = db.query(Profile).filter(Profile.user_id == user.id).first()
        if profile:
            context['recorded_profile'] = {key: {'value': (getattr(profile, key, None) or '')[:160], 'verified': False}
                for key in ('occupation', 'preferred_province')}
    return context
