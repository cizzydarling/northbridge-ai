from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field


class AIChatMessage(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str = Field(..., min_length=1)


class AIActionItem(BaseModel):
    label: str = Field(..., min_length=1)
    route: Optional[str] = None


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=6000)
    workspace: Literal["general", "overview", "explore", "assessment", "learning", "preparation", "updates", "career"] = "general"
    case_id: Optional[int] = Field(default=None, gt=0)
    language: Literal["en", "fr"] = "en"
    chat_history: Optional[List[AIChatMessage]] = None


class AIChatResponse(BaseModel):
    ai_status: Literal["available", "unavailable", "not_requested"]
    response_mode: Literal["ai", "official_handoff", "product_boundary", "fallback"]
    limitations: List[str] = Field(default_factory=list)
    reply: str = ""
    profile_found: bool = True
    strategy_loaded: bool = True
    language: Literal["en", "fr"] = "en"
    suggested_next_actions: List[AIActionItem] = Field(default_factory=list)
    insights: List[str] = Field(default_factory=list)
    pathways: List[str] = Field(default_factory=list)
    french_advantage: Dict[str, Any] = Field(default_factory=dict)