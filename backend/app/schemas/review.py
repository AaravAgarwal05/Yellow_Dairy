from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class ReviewCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    comment: str = Field(..., min_length=3, max_length=500)
    tags: Optional[str] = Field(default=None, max_length=255)


class ReviewUpdate(BaseModel):
    rating: Optional[int] = Field(default=None, ge=1, le=5)
    comment: Optional[str] = Field(default=None, min_length=3, max_length=500)
    tags: Optional[str] = Field(default=None, max_length=255)


class ReviewReplyCreate(BaseModel):
    provider_reply: str = Field(..., min_length=2, max_length=500)


class ReviewResponse(BaseModel):
    id: int
    provider_id: int
    citizen_id: int
    citizen_name: str
    rating: int
    comment: str
    tags: Optional[str] = None
    provider_reply: Optional[str] = None
    replied_at: Optional[datetime] = None
    is_flagged: bool
    is_deleted: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ReviewWithProviderResponse(ReviewResponse):
    provider_name: str
    category_name: str
    provider_city: str
