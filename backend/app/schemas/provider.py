from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator

from app.models.enums import AvailabilityStatus, VerificationStatus
from app.schemas.category import CategoryResponse
from app.utils.geo import INDIAN_PHONE_REGEX, PINCODE_REGEX, normalize_indian_phone


class ProviderBase(BaseModel):
    business_name: str = Field(..., min_length=2, max_length=150)
    category_id: int
    description: str = Field(..., min_length=10, max_length=2000)
    experience_years: int = Field(..., ge=0, le=70)
    visiting_charge: float = Field(..., ge=0, le=100000)
    phone: str = Field(..., min_length=10, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: str = Field(..., min_length=5, max_length=255)
    locality: str = Field(..., min_length=2, max_length=120)
    city: str = Field(..., min_length=2, max_length=100)
    district: str = Field(..., min_length=2, max_length=100)
    state: str = Field(default="MP", min_length=2, max_length=50)
    pincode: str = Field(..., min_length=6, max_length=6)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    working_hours: str = Field(default="9:00 AM - 7:00 PM", min_length=3, max_length=120)
    profile_image_url: Optional[str] = Field(default=None, max_length=500)
    availability: AvailabilityStatus = AvailabilityStatus.AVAILABLE

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        cleaned = v.strip()
        if not INDIAN_PHONE_REGEX.match(cleaned):
            raise ValueError("Phone must be a valid 10-digit Indian mobile number")
        return normalize_indian_phone(cleaned)

    @field_validator("pincode")
    @classmethod
    def validate_pincode(cls, v: str) -> str:
        cleaned = v.strip()
        if not PINCODE_REGEX.match(cleaned):
            raise ValueError("Pincode must be exactly 6 digits")
        return cleaned


class ProviderCreate(ProviderBase):
    pass


class ProviderUpdate(BaseModel):
    business_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    category_id: Optional[int] = None
    description: Optional[str] = Field(default=None, min_length=10, max_length=2000)
    experience_years: Optional[int] = Field(default=None, ge=0, le=70)
    visiting_charge: Optional[float] = Field(default=None, ge=0, le=100000)
    phone: Optional[str] = Field(default=None, min_length=10, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, min_length=5, max_length=255)
    locality: Optional[str] = Field(default=None, min_length=2, max_length=120)
    city: Optional[str] = Field(default=None, min_length=2, max_length=100)
    district: Optional[str] = Field(default=None, min_length=2, max_length=100)
    pincode: Optional[str] = Field(default=None, min_length=6, max_length=6)
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)
    working_hours: Optional[str] = Field(default=None, min_length=3, max_length=120)
    profile_image_url: Optional[str] = Field(default=None, max_length=500)
    availability: Optional[AvailabilityStatus] = None

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        cleaned = v.strip()
        if not INDIAN_PHONE_REGEX.match(cleaned):
            raise ValueError("Phone must be a valid 10-digit Indian mobile number")
        return normalize_indian_phone(cleaned)

    @field_validator("pincode")
    @classmethod
    def validate_pincode(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        cleaned = v.strip()
        if not PINCODE_REGEX.match(cleaned):
            raise ValueError("Pincode must be exactly 6 digits")
        return cleaned


class ProviderAvailabilityUpdate(BaseModel):
    availability: AvailabilityStatus


class ProviderResponse(BaseModel):
    id: int
    provider_code: Optional[str] = None
    user_id: int
    owner_name: Optional[str] = None
    category_id: int
    category: Optional[CategoryResponse] = None
    business_name: str
    description: str
    experience_years: int
    visiting_charge: float
    phone: str
    phone_masked: bool = False
    email: Optional[str] = None
    address: str
    locality: str
    city: str
    district: str
    state: str = "MP"
    pincode: str
    latitude: float
    longitude: float
    working_hours: str
    profile_image_url: Optional[str] = None
    availability: AvailabilityStatus
    verification_status: VerificationStatus
    verified_at: Optional[datetime] = None
    verification_expires_at: Optional[datetime] = None
    avg_rating: float
    review_count: int
    weighted_score: float
    is_active: bool
    distance_km: Optional[float] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ProviderListResponse(BaseModel):
    items: List[ProviderResponse]
    total: int
    page: int
    limit: int
    pages: int


class ProviderDashboardResponse(BaseModel):
    has_profile: bool
    profile_completion_percent: int
    provider: Optional[ProviderResponse] = None
    total_reviews: int = 0
    avg_rating: float = 0.0
