from datetime import datetime, timezone
import math
from typing import List, Optional
from sqlalchemy import case, or_
from sqlalchemy.orm import Session, joinedload

from app.models.category import ServiceCategory
from app.models.enums import AvailabilityStatus, VerificationStatus
from app.models.provider import ServiceProvider
from app.schemas.category import CategoryResponse
from app.schemas.provider import ProviderListResponse, ProviderResponse
from app.utils.geo import build_provider_code_prefix, haversine_km


def generate_unique_provider_code(
    db: Session, state: str, city: str, category_slug: str
) -> str:
    prefix = build_provider_code_prefix(state, city, category_slug)
    existing_codes = {
        row[0]
        for row in db.query(ServiceProvider.provider_code)
        .filter(ServiceProvider.provider_code.like(f"{prefix}-%"))
        .all()
        if row[0]
    }
    seq = len(existing_codes) + 1
    while True:
        candidate = f"{prefix}-{seq:04d}"
        if candidate not in existing_codes:
            return candidate
        seq += 1


def resolve_provider(db: Session, provider_ref: str) -> Optional[ServiceProvider]:
    query = db.query(ServiceProvider).options(
        joinedload(ServiceProvider.category), joinedload(ServiceProvider.user)
    )
    if provider_ref.isdigit():
        return query.filter(
            ServiceProvider.id == int(provider_ref),
            ServiceProvider.is_active.is_(True),
        ).first()
    return query.filter(
        ServiceProvider.provider_code == provider_ref.strip().upper(),
        ServiceProvider.is_active.is_(True),
    ).first()


def mask_phone_number(phone: str) -> str:
    digits = "".join(ch for ch in phone if ch.isdigit())
    if len(digits) >= 10:
        return f"{digits[:2]}XXX-XX{digits[-3:]}"
    return "XX-XXXX-XXXX"


def serialize_provider(
    provider: ServiceProvider,
    distance_km: Optional[float] = None,
    mask_phone: bool = False,
) -> ProviderResponse:
    cat_resp = None
    if provider.category:
        cat_resp = CategoryResponse(
            id=provider.category.id,
            name=provider.category.name,
            slug=provider.category.slug,
            description=provider.category.description,
            icon_name=provider.category.icon_name,
            is_active=provider.category.is_active,
            provider_count=0,
        )

    effective_status = provider.verification_status
    if (
        effective_status == VerificationStatus.VERIFIED
        and provider.verification_expires_at is not None
    ):
        exp = provider.verification_expires_at
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp < datetime.now(timezone.utc):
            effective_status = VerificationStatus.UNVERIFIED

    return ProviderResponse(
        id=provider.id,
        provider_code=provider.provider_code,
        user_id=provider.user_id,
        owner_name=provider.user.full_name if provider.user else None,
        category_id=provider.category_id,
        category=cat_resp,
        business_name=provider.business_name,
        description=provider.description,
        experience_years=provider.experience_years,
        visiting_charge=provider.visiting_charge,
        phone=mask_phone_number(provider.phone) if mask_phone else provider.phone,
        phone_masked=mask_phone,
        email=provider.email,
        address=provider.address,
        locality=provider.locality,
        city=provider.city,
        district=provider.district,
        state=provider.state,
        pincode=provider.pincode,
        latitude=provider.latitude,
        longitude=provider.longitude,
        working_hours=provider.working_hours,
        profile_image_url=provider.profile_image_url,
        availability=provider.availability,
        verification_status=effective_status,
        verified_at=provider.verified_at,
        verification_expires_at=provider.verification_expires_at,
        avg_rating=provider.avg_rating,
        review_count=provider.review_count,
        weighted_score=provider.weighted_score,
        is_active=provider.is_active,
        distance_km=distance_km,
        created_at=provider.created_at,
        updated_at=provider.updated_at,
    )


def search_providers_query(
    db: Session,
    q: Optional[str] = None,
    category_id: Optional[int] = None,
    city: Optional[str] = None,
    district: Optional[str] = None,
    state: Optional[str] = None,
    min_rating: Optional[float] = None,
    verified_only: bool = False,
    availability: Optional[AvailabilityStatus] = None,
    max_charge: Optional[float] = None,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    radius_km: Optional[float] = None,
    sort_by: str = "highest_rated",
    page: int = 1,
    limit: int = 12,
    mask_phone: bool = False,
) -> ProviderListResponse:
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

    if city and city.strip():
        query = query.filter(ServiceProvider.city.ilike(f"%{city.strip()}%"))

    if district and district.strip():
        query = query.filter(ServiceProvider.district.ilike(f"%{district.strip()}%"))

    if state and state.strip():
        query = query.filter(ServiceProvider.state.ilike(f"%{state.strip()}%"))

    if min_rating is not None:
        query = query.filter(ServiceProvider.avg_rating >= min_rating)

    if verified_only:
        query = query.filter(ServiceProvider.verification_status == VerificationStatus.VERIFIED)

    if availability is not None:
        query = query.filter(ServiceProvider.availability == availability)

    if max_charge is not None:
        query = query.filter(ServiceProvider.visiting_charge <= max_charge)

    # Apply SQL sorting for non-distance sorts
    if sort_by == "lowest_charge":
        query = query.order_by(ServiceProvider.visiting_charge.asc(), ServiceProvider.weighted_score.desc())
    elif sort_by == "verified_first":
        verified_rank = case(
            (ServiceProvider.verification_status == VerificationStatus.VERIFIED, 0),
            else_=1,
        )
        query = query.order_by(verified_rank.asc(), ServiceProvider.weighted_score.desc())
    else:
        # highest_rated (default) uses weighted_score then avg_rating
        query = query.order_by(ServiceProvider.weighted_score.desc(), ServiceProvider.avg_rating.desc())

    providers: List[ServiceProvider] = query.all()

    # Compute Haversine distance if coordinates are supplied
    has_coords = latitude is not None and longitude is not None
    enriched: List[tuple[ServiceProvider, Optional[float]]] = []
    for p in providers:
        dist = haversine_km(latitude, longitude, p.latitude, p.longitude) if has_coords else None
        if has_coords and radius_km is not None and dist is not None and dist > radius_km:
            continue
        enriched.append((p, dist))

    if sort_by == "nearest" and has_coords:
        enriched.sort(key=lambda item: (item[1] if item[1] is not None else float("inf")))

    total = len(enriched)
    pages = max(1, math.ceil(total / limit)) if total > 0 else 1
    offset = (page - 1) * limit
    sliced = enriched[offset : offset + limit]

    items = [serialize_provider(p, dist, mask_phone=mask_phone) for p, dist in sliced]
    return ProviderListResponse(
        items=items,
        total=total,
        page=page,
        limit=limit,
        pages=pages,
    )


def search_providers_in_bounds(
    db: Session,
    min_lat: float,
    max_lat: float,
    min_lon: float,
    max_lon: float,
    category_id: Optional[int] = None,
    verified_only: bool = False,
    mask_phone: bool = False,
) -> List[ProviderResponse]:
    query = (
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category), joinedload(ServiceProvider.user))
        .filter(
            ServiceProvider.is_active.is_(True),
            ServiceProvider.latitude >= min_lat,
            ServiceProvider.latitude <= max_lat,
            ServiceProvider.longitude >= min_lon,
            ServiceProvider.longitude <= max_lon,
        )
    )
    if category_id is not None:
        query = query.filter(ServiceProvider.category_id == category_id)
    if verified_only:
        query = query.filter(ServiceProvider.verification_status == VerificationStatus.VERIFIED)

    providers = query.order_by(ServiceProvider.weighted_score.desc()).limit(100).all()
    return [serialize_provider(p, mask_phone=mask_phone) for p in providers]
