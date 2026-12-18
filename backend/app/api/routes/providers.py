from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import case, or_
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_optional_user, require_roles
from app.core.cache import cache_get, cache_invalidate_prefix, cache_set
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
from app.services.provider_service import (
    generate_unique_provider_code,
    resolve_provider,
    search_providers_in_bounds,
    search_providers_query,
    serialize_provider,
)

router = APIRouter(prefix="/providers", tags=["Providers"])


@router.get("/featured", response_model=List[ProviderResponse])
def get_featured_providers(
    limit: int = Query(default=6, ge=1, le=20),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    mask_phone = current_user is None
    cache_key = f"providers:featured:{limit}:masked={mask_phone}"
    cached = cache_get(cache_key)
    if cached is not None:
        return cached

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
    result = [serialize_provider(p, mask_phone=mask_phone).model_dump() for p in providers]
    cache_set(cache_key, result, ttl_seconds=90)
    return result


@router.get("/map-hierarchy", response_model=List[ProviderResponse])
def get_map_hierarchy_providers(
    q: Optional[str] = Query(default=None),
    state: Optional[str] = Query(default=None),
    city: Optional[str] = Query(default=None),
    category_id: Optional[int] = Query(default=None),
    min_rating: Optional[float] = Query(default=None, ge=0.0, le=5.0),
    verified_only: bool = Query(default=False),
    availability: Optional[AvailabilityStatus] = Query(default=None),
    max_charge: Optional[float] = Query(default=None, ge=0.0),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    mask_phone = current_user is None
    verified_rank = case(
        (ServiceProvider.verification_status == VerificationStatus.VERIFIED, 0),
        else_=1,
    )
    query = (
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category), joinedload(ServiceProvider.user))
        .join(ServiceProvider.category)
        .filter(ServiceProvider.is_active.is_(True))
    )
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                ServiceProvider.provider_code.ilike(term),
                ServiceProvider.business_name.ilike(term),
                ServiceProvider.description.ilike(term),
                ServiceProvider.city.ilike(term),
                ServiceProvider.district.ilike(term),
                ServiceProvider.state.ilike(term),
                ServiceProvider.locality.ilike(term),
                ServiceCategory.name.ilike(term),
            )
        )
    if category_id is not None:
        query = query.filter(ServiceProvider.category_id == category_id)
    if min_rating is not None:
        query = query.filter(ServiceProvider.avg_rating >= min_rating)
    if verified_only:
        query = query.filter(ServiceProvider.verification_status == VerificationStatus.VERIFIED)
    if availability is not None:
        query = query.filter(ServiceProvider.availability == availability)
    if max_charge is not None:
        query = query.filter(ServiceProvider.visiting_charge <= max_charge)

    if city and city.strip():
        query = query.filter(ServiceProvider.city.ilike(f"%{city.strip()}%"))
        if state and state.strip():
            query = query.filter(ServiceProvider.state.ilike(f"%{state.strip()}%"))
        providers = (
            query.order_by(
                verified_rank.asc(),
                ServiceProvider.weighted_score.desc(),
                ServiceProvider.avg_rating.desc(),
            )
            .limit(30)
            .all()
        )
        return [serialize_provider(p, mask_phone=mask_phone) for p in providers]

    if state and state.strip():
        query = query.filter(ServiceProvider.state.ilike(f"%{state.strip()}%"))
        all_in_state = query.order_by(
            verified_rank.asc(),
            ServiceProvider.weighted_score.desc(),
            ServiceProvider.avg_rating.desc(),
        ).all()
        seen_cities: set[str] = set()
        picked: List[ServiceProvider] = []
        for p in all_in_state:
            key = p.city.strip().lower()
            if key not in seen_cities:
                seen_cities.add(key)
                picked.append(p)
        return [serialize_provider(p, mask_phone=mask_phone) for p in picked]

    # Default All-India view: 1 highest-rated provider per state
    all_providers = query.order_by(
        verified_rank.asc(),
        ServiceProvider.weighted_score.desc(),
        ServiceProvider.avg_rating.desc(),
    ).all()
    seen_states: set[str] = set()
    picked_states: List[ServiceProvider] = []
    for p in all_providers:
        st_key = (p.state or "MP").strip().upper()
        if st_key not in seen_states:
            seen_states.add(st_key)
            picked_states.append(p)
    return [serialize_provider(p, mask_phone=mask_phone) for p in picked_states]


@router.get("/bounds", response_model=List[ProviderResponse])
def list_providers_in_bounds(
    min_lat: float = Query(..., ge=-90.0, le=90.0),
    max_lat: float = Query(..., ge=-90.0, le=90.0),
    min_lon: float = Query(..., ge=-180.0, le=180.0),
    max_lon: float = Query(..., ge=-180.0, le=180.0),
    category_id: Optional[int] = Query(default=None),
    verified_only: bool = Query(default=False),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    return search_providers_in_bounds(
        db=db,
        min_lat=min_lat,
        max_lat=max_lat,
        min_lon=min_lon,
        max_lon=max_lon,
        category_id=category_id,
        verified_only=verified_only,
        mask_phone=current_user is None,
    )


@router.get("/search", response_model=ProviderListResponse)
@router.get("", response_model=ProviderListResponse)
def list_or_search_providers(
    q: Optional[str] = Query(default=None),
    category_id: Optional[int] = Query(default=None),
    city: Optional[str] = Query(default=None),
    district: Optional[str] = Query(default=None),
    state: Optional[str] = Query(default=None),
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
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    return search_providers_query(
        db=db,
        q=q,
        category_id=category_id,
        city=city,
        district=district,
        state=state,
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
        mask_phone=current_user is None,
    )


@router.get("/{provider_ref}", response_model=ProviderResponse)
def get_provider(
    provider_ref: str,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    provider = resolve_provider(db, provider_ref)
    if not provider:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service provider not found.",
        )
    return serialize_provider(provider, mask_phone=current_user is None)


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

    provider_code = generate_unique_provider_code(
        db=db,
        state=payload.state,
        city=payload.city,
        category_slug=category.slug,
    )
    provider = ServiceProvider(
        provider_code=provider_code,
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
        state=payload.state.strip().upper(),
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
    cache_invalidate_prefix("providers:")
    cache_invalidate_prefix("categories:")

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
