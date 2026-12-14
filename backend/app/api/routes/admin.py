from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_roles
from app.db.session import get_db
from app.models.audit_log import AuditLog
from app.models.category import ServiceCategory
from app.models.enums import UserRole, VerificationStatus
from app.models.provider import ServiceProvider
from app.models.review import Review
from app.models.user import User
from app.models.verification import VerificationRequest
from app.schemas.admin import AdminStatsResponse, ChartItem, ProviderStatusUpdate
from app.schemas.provider import ProviderResponse
from app.schemas.review import ReviewWithProviderResponse
from app.services.provider_service import serialize_provider
from app.services.rating_service import recalculate_provider_ratings

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/dashboard", response_model=AdminStatsResponse)
def get_admin_dashboard(
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    total_providers = db.query(func.count(ServiceProvider.id)).scalar() or 0
    total_citizens = (
        db.query(func.count(User.id)).filter(User.role == UserRole.CITIZEN).scalar() or 0
    )
    total_verified = (
        db.query(func.count(ServiceProvider.id))
        .filter(ServiceProvider.verification_status == VerificationStatus.VERIFIED)
        .scalar()
        or 0
    )
    pending_verifications = (
        db.query(func.count(VerificationRequest.id))
        .filter(VerificationRequest.status == VerificationStatus.PENDING_VERIFICATION)
        .scalar()
        or 0
    )
    total_reviews = (
        db.query(func.count(Review.id)).filter(Review.is_deleted.is_(False)).scalar() or 0
    )
    avg_platform_rating = float(
        db.query(func.coalesce(func.avg(Review.rating), 0.0))
        .filter(Review.is_deleted.is_(False))
        .scalar()
        or 0.0
    )

    category_rows = (
        db.query(ServiceCategory.name, func.count(ServiceProvider.id))
        .outerjoin(ServiceProvider, ServiceProvider.category_id == ServiceCategory.id)
        .group_by(ServiceCategory.id)
        .order_by(func.count(ServiceProvider.id).desc())
        .all()
    )
    providers_by_category = [ChartItem(name=name, count=int(c)) for name, c in category_rows]

    city_rows = (
        db.query(ServiceProvider.city, func.count(ServiceProvider.id))
        .group_by(ServiceProvider.city)
        .order_by(func.count(ServiceProvider.id).desc())
        .all()
    )
    providers_by_city = [ChartItem(name=city, count=int(c)) for city, c in city_rows]

    ver_rows = (
        db.query(ServiceProvider.verification_status, func.count(ServiceProvider.id))
        .group_by(ServiceProvider.verification_status)
        .all()
    )
    verification_distribution = [
        ChartItem(name=st.value if hasattr(st, "value") else str(st), count=int(c))
        for st, c in ver_rows
    ]

    rating_counts = {i: 0 for i in range(1, 6)}
    rating_rows = (
        db.query(Review.rating, func.count(Review.id))
        .filter(Review.is_deleted.is_(False))
        .group_by(Review.rating)
        .all()
    )
    for star, count in rating_rows:
        if star in rating_counts:
            rating_counts[star] = int(count)
    rating_distribution = [
        ChartItem(name=f"{star} Star", count=rating_counts[star]) for star in range(5, 0, -1)
    ]

    return AdminStatsResponse(
        total_providers=int(total_providers),
        total_citizens=int(total_citizens),
        total_verified_providers=int(total_verified),
        pending_verifications=int(pending_verifications),
        total_reviews=int(total_reviews),
        avg_platform_rating=round(avg_platform_rating, 2),
        providers_by_category=providers_by_category,
        providers_by_city=providers_by_city,
        verification_distribution=verification_distribution,
        rating_distribution=rating_distribution,
    )


@router.get("/providers", response_model=List[ProviderResponse])
def admin_list_providers(
    q: Optional[str] = Query(default=None),
    verification_status: Optional[VerificationStatus] = Query(default=None),
    city: Optional[str] = Query(default=None),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    query = (
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category), joinedload(ServiceProvider.user))
        .order_by(ServiceProvider.created_at.desc())
    )
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                ServiceProvider.business_name.ilike(term),
                ServiceProvider.city.ilike(term),
                ServiceProvider.locality.ilike(term),
            )
        )
    if verification_status is not None:
        query = query.filter(ServiceProvider.verification_status == verification_status)
    if city and city.strip():
        query = query.filter(ServiceProvider.city.ilike(f"%{city.strip()}%"))

    return [serialize_provider(p) for p in query.all()]


@router.patch("/providers/{provider_id}/status", response_model=ProviderResponse)
def admin_update_provider_status(
    provider_id: int,
    payload: ProviderStatusUpdate,
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    provider = (
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category), joinedload(ServiceProvider.user))
        .filter(ServiceProvider.id == provider_id)
        .first()
    )
    if not provider:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service provider not found.",
        )

    if payload.verification_status is not None:
        provider.verification_status = payload.verification_status
    if payload.is_active is not None:
        provider.is_active = payload.is_active

    db.add(
        AuditLog(
            actor_id=current_user.id,
            action="ADMIN_UPDATE_PROVIDER_STATUS",
            target_entity="service_provider",
            target_id=provider.id,
            details=payload.admin_remarks,
        )
    )
    db.commit()
    db.refresh(provider)
    return serialize_provider(provider)


@router.get("/reviews", response_model=List[ReviewWithProviderResponse])
def admin_list_reviews(
    q: Optional[str] = Query(default=None),
    flagged_only: bool = Query(default=False),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Review)
        .options(
            joinedload(Review.citizen),
            joinedload(Review.provider).joinedload(ServiceProvider.category),
        )
        .filter(Review.is_deleted.is_(False))
        .order_by(Review.created_at.desc())
    )
    if flagged_only:
        query = query.filter(Review.is_flagged.is_(True))
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(Review.comment.ilike(term))

    reviews = query.all()
    return [
        ReviewWithProviderResponse(
            id=r.id,
            provider_id=r.provider_id,
            citizen_id=r.citizen_id,
            citizen_name=r.citizen.full_name if r.citizen else "Citizen",
            rating=r.rating,
            comment=r.comment,
            is_flagged=r.is_flagged,
            is_deleted=r.is_deleted,
            created_at=r.created_at,
            updated_at=r.updated_at,
            provider_name=r.provider.business_name if r.provider else "Provider",
            category_name=r.provider.category.name if (r.provider and r.provider.category) else "Service",
            provider_city=r.provider.city if r.provider else "",
        )
        for r in reviews
    ]


@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_review(
    review_id: int,
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    review = db.query(Review).filter(Review.id == review_id, Review.is_deleted.is_(False)).first()
    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found.",
        )

    review.is_deleted = True
    db.flush()
    recalculate_provider_ratings(db, review.provider_id)
    db.add(
        AuditLog(
            actor_id=current_user.id,
            action="ADMIN_DELETE_REVIEW",
            target_entity="review",
            target_id=review.id,
        )
    )
    db.commit()
    return None
