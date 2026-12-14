from typing import List, Optional
from pydantic import BaseModel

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
