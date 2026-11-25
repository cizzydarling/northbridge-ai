from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.access_control import ensure_confirmed_email, has_individual_pro
from app.data.db import get_db
from app.models.generated_document_model import GeneratedDocument
from app.models.profile_model import Profile
from app.models.self_application_model import SelfApplication
from app.models.user_models import User
from app.routes.auth_routes import get_current_user
from app.schemas.ai_schema import AIChatRequest, AIChatResponse
from app.schemas.document_generator_schema import (
    DocumentGeneratorRequest,
    DocumentGeneratorResponse,
)
from app.services.ai_orchestrator import ask_self_user_copilot
from app.services.decision_engine import build_user_decision_context
from app.services.document_generator_service import (
    document_filename,
    generate_document_draft,
)
from app.services.docx_export_service import build_generated_document_docx
from app.services.strategy_service import build_strategy
from app.services.household_service import resolve_application_context, context_snapshot

router = APIRouter(prefix="/ai", tags=["AI"])


def _normalize_language(language: str | None) -> str:
    value = (language or "en").strip().lower()
    return "fr" if value == "fr" else "en"


def _t(en: str, fr: str, language: str) -> str:
    return fr if _normalize_language(language) == "fr" else en


def _build_document_preview(result: dict, language: str) -> dict:
    content = (result.get("content") or "").strip()
    paragraphs = [p.strip() for p in content.split("\n\n") if p.strip()]
    preview_content = "\n\n".join(paragraphs[:2]).strip()

    if not preview_content:
        preview_content = content[:700].strip()

    if preview_content and len(preview_content) < len(content):
        preview_content += "\n\n[...]"

    return {
        **result,
        "content": preview_content,
        "is_premium": False,
        "locked": True,
        "upgrade_reason": _t(
            "Upgrade to Premium to unlock the full document draft and Word download.",
            "Passez à Premium pour débloquer le brouillon complet et le téléchargement Word.",
            language,
        ),
    }


def _normalize_actions(actions) -> list:
    if not isinstance(actions, list):
        return []

    normalized = []
    for item in actions[:3]:
        if isinstance(item, dict):
            label = str(item.get("label") or item.get("text") or "").strip()
            route = item.get("route")
            if label:
                normalized.append(
                    {
                        "label": label,
                        "route": route if route else None,
                    }
                )
        elif isinstance(item, str):
            label = item.strip()
            if label:
                normalized.append({"label": label, "route": None})

    return normalized


def _normalize_insights(insights, pathways=None) -> list[str]:
    if isinstance(insights, list):
        cleaned = [str(item).strip() for item in insights if str(item).strip()]
        if cleaned:
            return cleaned[:3]

    if isinstance(pathways, list):
        fallback = [str(item).strip() for item in pathways if str(item).strip()]
        return fallback[:3]

    return []


@router.post("/chat", response_model=AIChatResponse)
def chat_with_ai(
    payload: AIChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.services.chat_contract import fallback
    language = _normalize_language(payload.language)
    try:
        result = ask_self_user_copilot(
            db=db, current_user=current_user, message=payload.message.strip(),
            language=language, chat_history=payload.chat_history, fail_silently=True,
            workspace=payload.workspace, case_id=payload.case_id,
        )
        return AIChatResponse(**result)
    except HTTPException:
        raise
    except Exception:
        return AIChatResponse(**fallback(language), language=language,
                              profile_found=False, strategy_loaded=False)


@router.post("/generate-document", response_model=DocumentGeneratorResponse)
def generate_document(
    payload: DocumentGeneratorRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    language = _normalize_language(payload.language)
    is_premium = has_individual_pro(current_user)

    mode = getattr(payload, "mode", "generate")
    if mode in {"confidence", "officer_ready"}:
        raise HTTPException(410, "Predictive confidence and filing-readiness assessments are unavailable.")

    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found.")

    context = None if payload.draft_scope == "standalone" else resolve_application_context(db, current_user, payload.case_id)
    application = context.application if context else None

    strategy = build_strategy(profile, language=language, household_members=context.members if context else None, application_case=context.case if context else None)

    decision = build_user_decision_context(
        strategy=strategy,
        eligibility=(application.eligibility_result if application else None),
        forms_assistant=(application.forms_result if application else None),
        checklist=(application.checklist_result if application else None),
        language=language,
    )

    # =========================
    # MODE: EXPLAIN (WHY THIS WORKS)
    # =========================
    if mode == "explain":
        result = generate_document_draft(
            document_type=payload.document_type,
            language=language,
            tone="analysis",
            additional_instructions=payload.additional_instructions,
            profile=profile,
            application={"family_context": context_snapshot(context) if context else {}},
            decision=decision,
            strategy=strategy,
        )

        return {
            "title": "Explanation",
            "content": result["content"],
            "language": language,
            "is_premium": True,
            "locked": False,
        }

    # =========================
    # MODE: OFFICER READY
    # =========================
    if mode == "officer_ready":
        result = generate_document_draft(
            document_type=payload.document_type,
            language=language,
            tone="professional",
            additional_instructions=payload.additional_instructions,
            profile=profile,
            application={"family_context": context_snapshot(context) if context else {}},
            decision=decision,
            strategy=strategy,
        )

        return {
            **result,
            "is_premium": True,
            "locked": False,
        }

    # =========================
    # MODE: SECTIONS
    # =========================
    if mode == "sections":
        result = generate_document_draft(
            document_type=payload.document_type,
            language=language,
            tone=payload.tone,
            additional_instructions=payload.additional_instructions,
            profile=profile,
            application={"family_context": context_snapshot(context) if context else {}},
            decision=decision,
            strategy=strategy,
        )

        content = result.get("content", "")

        paragraphs = [p.strip() for p in content.split("\n\n") if p.strip()]

        intro = paragraphs[0] if len(paragraphs) > 0 else ""
        body = "\n\n".join(paragraphs[1:-1]) if len(paragraphs) > 2 else ""
        conclusion = paragraphs[-1] if len(paragraphs) > 1 else ""

        return {
            "title": result["title"],
            "content": content,
            "sections": {
                "intro": intro,
                "body": body,
                "conclusion": conclusion,
            },
            "language": language,
            "is_premium": True,
            "locked": False,
        }

    # =========================
    # DEFAULT MODE (EXISTING)
    # =========================
    result = generate_document_draft(
        document_type=payload.document_type,
        language=language,
        tone=payload.tone,
        additional_instructions=payload.additional_instructions,
        profile=profile,
        application={
            "family_context": context_snapshot(context) if context else {},
            "matter_type": application.matter_type if application else None,
            "intake_payload": application.intake_payload if application else {},
        },
        decision=decision,
        strategy=strategy,
        context_overrides=payload.context_overrides,
        mode=mode,
    )

    saved_doc = GeneratedDocument(
        user_id=current_user.id,
        document_type=result["document_type"],
        title=result["title"],
        language=result["language"],
        content=result["content"],
        tone=payload.tone,
        # Persisting a full case draft follows the existing paid case-draft policy.
        # Free generation keeps its historical preview/unassigned-draft behavior.
        application_case_id=context.case.id if context and payload.case_id is not None and is_premium else None,
    )
    db.add(saved_doc)
    db.commit()
    db.refresh(saved_doc)

    if is_premium:
        return {
            **result,
            "document_id": saved_doc.id,
            "is_premium": True,
            "locked": False,
        }

    return {**_build_document_preview(result, language), "document_id": saved_doc.id}


@router.post("/generate-document/docx")
def generate_document_docx(
    payload: DocumentGeneratorRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    language = _normalize_language(payload.language)
    ensure_confirmed_email(current_user)

    if not has_individual_pro(current_user):
        raise HTTPException(
            status_code=403,
            detail=_t(
                "Premium is required to download Word documents.",
                "Le forfait Premium est requis pour télécharger les documents Word.",
                language,
            ),
        )

    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found.")

    context = None if payload.draft_scope == "standalone" else resolve_application_context(db, current_user, payload.case_id)
    application = context.application if context else None

    if payload.reviewed_content is not None:
        docx_bytes = build_generated_document_docx(
            title=payload.reviewed_title or payload.document_type.replace("_", " "),
            content=payload.reviewed_content,
            language=language,
            disclaimer=_t("Preparation draft. Verify all facts and official requirements before use.", "Brouillon de préparation. Vérifiez les faits et les exigences officielles avant utilisation.", language),
        )
        return StreamingResponse(BytesIO(docx_bytes), media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={"Content-Disposition": f'attachment; filename="{document_filename(payload.document_type, language)}"'})

    strategy = build_strategy(profile, language=language, household_members=context.members if context else None, application_case=context.case if context else None)

    decision = build_user_decision_context(
        strategy=strategy,
        eligibility=(application.eligibility_result if application else None),
        forms_assistant=(application.forms_result if application else None),
        checklist=(application.checklist_result if application else None),
        language=language,
    )

    result = generate_document_draft(
        document_type=payload.document_type,
        language=language,
        tone=payload.tone,
        additional_instructions=payload.additional_instructions,
        profile=profile,
        application={
            "family_context": context_snapshot(context) if context else {},
            "matter_type": application.matter_type if application else None,
            "intake_payload": application.intake_payload if application else {},
        },
        decision=decision,
        strategy=strategy,
        context_overrides=payload.context_overrides,
    )

    docx_bytes = build_generated_document_docx(
        title=result["title"],
        content=result["content"],
        language=result["language"],
        disclaimer=result.get("disclaimer"),
    )

    filename = document_filename(payload.document_type, language)

    return StreamingResponse(
        BytesIO(docx_bytes),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        },
    )
