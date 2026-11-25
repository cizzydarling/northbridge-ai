from app.services.product_analytics import emit as emit_product_event
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.access_control import build_access_response, has_agent_plan
from app.data.db import get_db
from app.models.profile_model import Profile
from app.models.user_models import User
from app.routes.auth_routes import get_current_user, serialize_user
from app.routes.disclosure_routes import (
    get_missing_required_disclosures,
    required_disclosure_items,
)

router = APIRouter(prefix="/app", tags=["App"])


def is_workspace_ready(profile: Profile | None) -> bool:
    """Entry identity only. Full evidence/profile completeness stays separate."""
    return bool(profile and all(isinstance(getattr(profile, field, None), str) and
        getattr(profile, field).strip() for field in
        ('first_name', 'last_name', 'current_country', 'preferred_language')) and
        profile.preferred_language in {'en', 'fr'})


def is_profile_complete(profile: Profile | None) -> bool:
    if profile is None:
        return False

    required_fields = (
        "first_name",
        "last_name",
        "nationality",
        "current_country",
        "current_city",
        "marital_status",
        "preferred_language",
        "age",
        "education",
        "experience_years",
        "occupation",
        "noc_code",
        "preferred_province",
    )
    fields_complete = all(
        getattr(profile, field, None) not in (None, "") for field in required_fields
    )
    # Language results are optional: not tested is a valid onboarding state.
    return fields_complete


@router.get("/bootstrap")
def get_app_bootstrap(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    is_agent = has_agent_plan(current_user)
    profile = None
    if not is_agent:
        profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()

    profile_exists = is_agent or profile is not None
    profile_complete = is_agent or is_profile_complete(profile)

    missing_disclosures = get_missing_required_disclosures(db, current_user)
    emit_product_event(current_user.id, "workspace_return", plan=current_user.plan,
                       idempotency_key=f"bootstrap:{current_user.id}:" + datetime.now(timezone.utc).date().isoformat())
    if not is_agent and profile_complete and not missing_disclosures:
        emit_product_event(current_user.id, "onboarding_completed", plan=current_user.plan, idempotency_key=current_user.id)

    return {
        "user": serialize_user(current_user),
        "profile_exists": profile_exists,
        "profile_complete": profile_complete,
        "workspace_ready": is_agent or is_workspace_ready(profile),
        "disclosures": {
            "required": required_disclosure_items(),
            "accepted": not missing_disclosures,
            "missing_disclosures": missing_disclosures,
        },
        "access": build_access_response(user=current_user),
    }
