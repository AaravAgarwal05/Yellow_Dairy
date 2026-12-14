from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_roles
from app.db.session import get_db
from app.models.category import ServiceCategory
from app.models.enums import AvailabilityStatus, UserRole, VerificationStatus
from app.models.provider import ServiceProvider
from app.models.user import User
from app.schemas.provider import (
    ProviderCreate,
    ProviderListResponse,
    ProviderResponse,
    ProviderUpdate,
)
from app.services.provider_service import search_providers_query, serialize_provider

router = APIRouter(prefix="/providers", tags=["Providers"])


@router.get("/featured", response_model=List[ProviderResponse])
def get_featured_providers(
    limit: int = Query(default=6, ge=1, le=20),
    db: Session = Depends(get_db),
):
    providers = (
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category), joinedload(ServiceProvider.user))
        .filter(
            ServiceProvider.is_active.is_(True),
            ServiceProvider.verification_status == VerificationStatus.VERIFIED,
        )
        .order_by(ServiceProvider.weighted_score.desc(), ServiceProvider.avg_rating.desc())
        .limit(limit)
        .all()
    )
    return [serialize_provider(p) for p in providers]


@router.get("/search", response_model=ProviderListResponse)
@router.get("", response_model=ProviderListResponse)
def list_or_search_providers(
    q: Optional[str] = Query(default=None),
    category_id: Optional[int] = Query(default=None),
    city: Optional[str] = Query(default=None),
    district: Optional[str] = Query(default=None),
    min_rating: Optional[float] = Query(default=None, ge=0.0, le=5.0),
    verified_only: bool = Query(default=False),
    availability: Optional[AvailabilityStatus] = Query(default=None),
    max_charge: Optional[float] = Query(default=None, ge=0.0),
    latitude: Optional[float] = Query(default=None, ge=-90.0, le=90.0),
    longitude: Optional[float] = Query(default=None, ge=-180.0, le=180.0),
    radius_km: Optional[float] = Query(default=None, gt=0.0, le=1000.0),
    sort_by: str = Query(
        default="highest_rated",
        pattern="^(highest_rated|lowest_charge|verified_first|nearest)$",
    ),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return search_providers_query(
        db=db,
        q=q,
        category_id=category_id,
        city=city,
        district=district,
        min_rating=min_rating,
        verified_only=verified_only,
        availability=availability,
        max_charge=max_charge,
        latitude=latitude,
        longitude=longitude,
        radius_km=radius_km,
        sort_by=sort_by,
        page=page,
        limit=limit,
    )


@router.get("/{provider_id}", response_model=ProviderResponse)
def get_provider(provider_id: int, db: Session = Depends(get_db)):
    provider = (
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category), joinedload(ServiceProvider.user))
        .filter(ServiceProvider.id == provider_id, ServiceProvider.is_active.is_(True))
        .first()
    )
    if not provider:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service provider not found.",
        )
    return serialize_provider(provider)


@router.post("", response_model=ProviderResponse, status_code=status.HTTP_201_CREATED)
def create_provider_profile(
    payload: ProviderCreate,
    current_user: User = Depends(require_roles(UserRole.PROVIDER)),
    db: Session = Depends(get_db),
):
    existing = db.query(ServiceProvider).filter(ServiceProvider.user_id == current_user.id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have a provider profile.",
        )

    category = (
        db.query(ServiceCategory)
        .filter(ServiceCategory.id == payload.category_id, ServiceCategory.is_active.is_(True))
        .first()
    )
    if not category:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid service category selected.",
        )

    provider = ServiceProvider(
        user_id=current_user.id,
        category_id=payload.category_id,
        business_name=payload.business_name.strip(),
        description=payload.description.strip(),
        experience_years=payload.experience_years,
        visiting_charge=payload.visiting_charge,
        phone=payload.phone,
        email=payload.email or current_user.email,
        address=payload.address.strip(),
        locality=payload.locality.strip(),
        city=payload.city.strip(),
        district=payload.district.strip(),
        pincode=payload.pincode.strip(),
        latitude=payload.latitude,
        longitude=payload.longitude,
        working_hours=payload.working_hours.strip(),
        profile_image_url=payload.profile_image_url,
        availability=payload.availability,
        verification_status=VerificationStatus.UNVERIFIED,
        is_active=True,
    )
    db.add(provider)
    db.commit()
    db.refresh(provider)

    provider = (
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category), joinedload(ServiceProvider.user))
        .filter(ServiceProvider.id == provider.id)
        .first()
    )
    return serialize_provider(provider)


@router.patch("/{provider_id}", response_model=ProviderResponse)
def update_provider_profile(
    provider_id: int,
    payload: ProviderUpdate,
    current_user: User = Depends(require_roles(UserRole.PROVIDER)),
    db: Session = Depends(get_db),
):
    provider = db.query(ServiceProvider).filter(ServiceProvider.id == provider_id).first()
    if not provider:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service provider not found.",
        )

    if provider.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own provider profile.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    if "category_id" in update_data:
        category = (
            db.query(ServiceCategory)
            .filter(
                ServiceCategory.id == update_data["category_id"],
                ServiceCategory.is_active.is_(True),
            )
            .first()
        )
        if not category:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid service category selected.",
            )

    for key, value in update_data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(provider, key, value)

    db.commit()
    db.refresh(provider)

    provider = (
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category), joinedload(ServiceProvider.user))
        .filter(ServiceProvider.id == provider.id)
        .first()
    )
    return serialize_provider(provider)
