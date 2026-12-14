from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field

from app.models.enums import VerificationStatus


class VerificationRequestCreate(BaseModel):
    description: str = Field(..., min_length=10, max_length=1000)
    reference_number: Optional[str] = Field(default=None, max_length=100)
    additional_info: Optional[str] = Field(default=None, max_length=1000)


class VerificationDecision(BaseModel):
    status: Literal["VERIFIED", "REJECTED"]
    admin_remarks: Optional[str] = Field(default=None, max_length=500)


class VerificationRequestResponse(BaseModel):
    id: int
    provider_id: int
    provider_name: str
    category_name: str
    city: str
    description: str
    reference_number: Optional[str] = None
    additional_info: Optional[str] = None
    status: VerificationStatus
    admin_remarks: Optional[str] = None
    reviewed_by: Optional[int] = None
    submitted_at: datetime
    reviewed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}
