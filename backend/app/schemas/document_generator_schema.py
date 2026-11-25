from typing import Any, Dict, Literal, Optional
from pydantic import BaseModel, Field, model_validator


DocumentType = Literal[
    "letter_of_explanation",
    "study_plan",
    "client_submission_notes",
    "travel_history_explanation",
    "proof_of_funds_explanation",
    "relationship_explanation",
]


class DocumentSections(BaseModel):
    intro: Optional[str] = None
    body: Optional[str] = None
    conclusion: Optional[str] = None


class DocumentMeta(BaseModel):
    tone: Optional[str] = None
    mode: Optional[str] = None
    pathway: Optional[str] = None


class DocumentGeneratorRequest(BaseModel):
    draft_scope: Literal["case", "standalone"] = "case"
    case_id: Optional[int] = Field(default=None, gt=0, strict=True)
    document_type: DocumentType
    language: Literal["en", "fr"] = "en"
    tone: Literal["professional", "formal", "clear"] = "professional"
    additional_instructions: Optional[str] = None
    pathway: Optional[str] = None
    context_overrides: Optional[Dict[str, Any]] = Field(default_factory=dict)
    mode: Optional[str] = "generate"
    # Explicit reviewed text is used only by the existing DOCX export action.
    reviewed_content: Optional[str] = Field(default=None, min_length=1, max_length=50000)
    reviewed_title: Optional[str] = Field(default=None, min_length=1, max_length=160)

    @model_validator(mode="after")
    def explicit_standalone_has_no_case(self):
        if self.draft_scope == "standalone" and self.case_id is not None:
            raise ValueError("A standalone draft cannot specify a case")
        return self


class DocumentGeneratorResponse(BaseModel):
    document_id: Optional[int] = Field(default=None, gt=0)
    title: str
    document_type: DocumentType
    language: Literal["en", "fr"]
    content: str
    sections: Optional[DocumentSections] = None
    meta: Optional[DocumentMeta] = None
    disclaimer: str
    is_premium: bool = False
    locked: bool = False
    upgrade_reason: Optional[str] = None
