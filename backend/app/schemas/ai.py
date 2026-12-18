from typing import Literal, Optional
from pydantic import BaseModel, Field


class SmartSearchRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=300)


class SmartSearchResponse(BaseModel):
    category_id: Optional[int] = None
    category_name: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    locality: Optional[str] = None
    max_charge: Optional[float] = None
    verified_only: bool = False
    keywords: Optional[str] = None
    source: str = "ollama"


class ReviewInsightsResponse(BaseModel):
    provider_id: int
    review_count: int
    summary: str
    key_strengths: list[str] = Field(default_factory=list)
    recurring_feedback: list[str] = Field(default_factory=list)
    positive_pct: int = 0
    neutral_pct: int = 0
    negative_pct: int = 0
    source: str = "ollama"


class IssueTriageRequest(BaseModel):
    issue: str = Field(..., min_length=3, max_length=400)


class IssueTriageResponse(BaseModel):
    recommended_category_id: Optional[int] = None
    recommended_category_name: Optional[str] = None
    urgency: Literal["LOW", "MEDIUM", "HIGH"] = "MEDIUM"
    safety_tips: list[str] = Field(default_factory=list)
    summary: str
    disclaimer: str = "For immediate life-threatening emergencies (fire, gas leak, shock), call 112 immediately."
    source: str = "ollama"
