from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_roles
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.provider import ServiceProvider
from app.models.user import User
from app.schemas.provider import (
    ProviderAvailabilityUpdate,
    ProviderDashboardResponse,
    ProviderResponse,
)
from app.services.provider_service import serialize_provider

router = APIRouter(prefix="/provider", tags=["Provider Dashboard"])


def _compute_completion(provider: ServiceProvider) -> int:
    fields = [
        provider.business_name,
        provider.description,
        provider.phone,
        provider.address,
        provider.locality,
        provider.city,
        provider.district,
        provider.pincode,
        provider.working_hours,
        provider.profile_image_url,
    ]
    filled = sum(1 for f in fields if f is not None and str(f).strip() != "")
    return int(round((filled / len(fields)) * 100))


@router.get("/dashboard", response_model=ProviderDashboardResponse)
def get_provider_dashboard(
    current_user: User = Depends(require_roles(UserRole.PROVIDER)),
    db: Session = Depends(get_db),
):
    provider = (
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category), joinedload(ServiceProvider.user))
        .filter(ServiceProvider.user_id == current_user.id)
        .first()
    )
    if not provider:
        return ProviderDashboardResponse(
            has_profile=False,
            profile_completion_percent=0,
            provider=None,
            total_reviews=0,
            avg_rating=0.0,
        )

    return ProviderDashboardResponse(
        has_profile=True,
        profile_completion_percent=_compute_completion(provider),
        provider=serialize_provider(provider),
        total_reviews=provider.review_count,
        avg_rating=provider.avg_rating,
    )


@router.patch("/availability", response_model=ProviderResponse)
def update_availability(
    payload: ProviderAvailabilityUpdate,
    current_user: User = Depends(require_roles(UserRole.PROVIDER)),
    db: Session = Depends(get_db),
):
    provider = (
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category), joinedload(ServiceProvider.user))
        .filter(ServiceProvider.user_id == current_user.id)
        .first()
    )
    if not provider:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Please create your provider profile first.",
        )

    provider.availability = payload.availability
    db.commit()
    db.refresh(provider)
    return serialize_provider(provider)
