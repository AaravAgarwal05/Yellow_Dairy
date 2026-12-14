from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field

from app.models.enums import VerificationStatus


class ChartItem(BaseModel):
    name: str
    count: int


class AdminStatsResponse(BaseModel):
    total_providers: int
    total_citizens: int
    total_verified_providers: int
    pending_verifications: int
    total_reviews: int
    avg_platform_rating: float
    providers_by_category: List[ChartItem]
    providers_by_city: List[ChartItem]
    verification_distribution: List[ChartItem]
    rating_distribution: List[ChartItem]


class ProviderStatusUpdate(BaseModel):
    verification_status: Optional[VerificationStatus] = None
    is_active: Optional[bool] = None
    admin_remarks: Optional[str] = None


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    slug: str = Field(..., min_length=2, max_length=100)
    description: str = Field(default="", max_length=500)
    icon_name: str = Field(default="Wrench", max_length=50)


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon_name: Optional[str] = Field(default=None, max_length=50)
    is_active: Optional[bool] = None


class AuditLogResponse(BaseModel):
    id: int
    actor_id: Optional[int] = None
    action: str
    target_entity: str
    target_id: Optional[int] = None
    details: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}
