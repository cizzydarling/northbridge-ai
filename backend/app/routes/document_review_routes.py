from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.access_control import has_individual_pro
from app.data.db import get_db
from app.models.profile_model import Profile
from app.models.self_application_model import SelfApplication
from app.models.user_models import User
from app.routes.auth_routes import get_current_user
from app.schemas.document_review_schema import (
    DocumentReviewRequest,
    DocumentReviewResponse,
)
from app.services.decision_engine import build_user_decision_context
from app.services.document_review_service import review_document_with_ai
from app.services.strategy_service import build_strategy
from app.services.household_service import resolve_application_context, context_snapshot

router = APIRouter(prefix="/documents", tags=["Document Review"])


def _normalize_language(language: str | None) -> str:
    value = (language or "en").strip().lower()
    return "fr" if value == "fr" else "en"


def _t(en: str, fr: str, language: str) -> str:
    return fr if _normalize_language(language) == "fr" else en


def _build_preview(review_result: dict, language: str) -> dict:
    return {
        **review_result,
        "concerns": review_result.get("concerns", [])[:2],
        "missing_support": review_result.get("missing_support", [])[:2],
        "improvement_actions": review_result.get("improvement_actions", [])[:2],
        "is_premium": False,
        "locked": True,
        "upgrade_reason": _t(
            "Pro provides the full preparation review for clarity and organization; it does not establish eligibility or submission readiness.",
            "Pro donne accès à la révision de préparation complète pour la clarté et l’organisation; elle ne confirme ni l’admissibilité ni la préparation au dépôt.",
            language,
        ),
    }


@router.post("/review", response_model=DocumentReviewResponse)
def review_document(
    payload: DocumentReviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    language = _normalize_language(payload.language)
    is_premium = has_individual_pro(current_user)

    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found.")

    context = resolve_application_context(db, current_user, payload.case_id)
    application = context.application

    strategy = build_strategy(profile, language=language, household_members=context.members, application_case=context.case)

    decision = build_user_decision_context(
        strategy=strategy,
        eligibility=(application.eligibility_result if application else None),
        forms_assistant=(application.forms_result if application else None),
        checklist=(application.checklist_result if application else None),
        language=language,
    )

    result = review_document_with_ai(
        document_type=payload.document_type,
        content=payload.content,
        language=language,
        review_depth=payload.review_depth,
        additional_context=payload.additional_context,
        profile=profile,
        strategy=strategy,
        decision=decision,
    )

    if is_premium:
        return {
            **result,
            "is_premium": True,
            "locked": False,
            "upgrade_reason": None,
        }

    return _build_preview(result, language)