from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.provider import ServiceProvider
from app.models.review import Review
from app.models.user import User
from app.schemas.review import (
    ReviewCreate,
    ReviewResponse,
    ReviewUpdate,
    ReviewWithProviderResponse,
)
from app.services.rating_service import recalculate_provider_ratings

router = APIRouter(tags=["Reviews"])


def _serialize_review(review: Review) -> ReviewResponse:
    return ReviewResponse(
        id=review.id,
        provider_id=review.provider_id,
        citizen_id=review.citizen_id,
        citizen_name=review.citizen.full_name if review.citizen else "Citizen",
        rating=review.rating,
        comment=review.comment,
        is_flagged=review.is_flagged,
        is_deleted=review.is_deleted,
        created_at=review.created_at,
        updated_at=review.updated_at,
    )


@router.get("/providers/{provider_id}/reviews", response_model=List[ReviewResponse])
def get_provider_reviews(provider_id: int, db: Session = Depends(get_db)):
    provider = (
        db.query(ServiceProvider)
        .filter(ServiceProvider.id == provider_id, ServiceProvider.is_active.is_(True))
        .first()
    )
    if not provider:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service provider not found.",
        )

    reviews = (
        db.query(Review)
        .options(joinedload(Review.citizen))
        .filter(Review.provider_id == provider_id, Review.is_deleted.is_(False))
        .order_by(Review.created_at.desc())
        .all()
    )
    return [_serialize_review(r) for r in reviews]


@router.post(
    "/providers/{provider_id}/reviews",
    response_model=ReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_review(
    provider_id: int,
    payload: ReviewCreate,
    current_user: User = Depends(require_roles(UserRole.CITIZEN)),
    db: Session = Depends(get_db),
):
    provider = (
        db.query(ServiceProvider)
        .filter(ServiceProvider.id == provider_id, ServiceProvider.is_active.is_(True))
        .first()
    )
    if not provider:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service provider not found.",
        )

    if provider.user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot review your own provider profile.",
        )

    existing = (
        db.query(Review)
        .filter(
            Review.provider_id == provider_id,
            Review.citizen_id == current_user.id,
            Review.is_deleted.is_(False),
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already submitted a review for this provider. You can edit your existing review instead.",
        )

    review = Review(
        provider_id=provider_id,
        citizen_id=current_user.id,
        rating=payload.rating,
        comment=payload.comment.strip(),
    )
    db.add(review)
    db.flush()
    recalculate_provider_ratings(db, provider_id)
    db.commit()
    db.refresh(review)

    review = (
        db.query(Review)
        .options(joinedload(Review.citizen))
        .filter(Review.id == review.id)
        .first()
    )
    return _serialize_review(review)


@router.get("/reviews/me", response_model=List[ReviewWithProviderResponse])
def get_my_reviews(
    current_user: User = Depends(require_roles(UserRole.CITIZEN)),
    db: Session = Depends(get_db),
):
    reviews = (
        db.query(Review)
        .options(
            joinedload(Review.citizen),
            joinedload(Review.provider).joinedload(ServiceProvider.category),
        )
        .filter(Review.citizen_id == current_user.id, Review.is_deleted.is_(False))
        .order_by(Review.created_at.desc())
        .all()
    )
    return [
        ReviewWithProviderResponse(
            id=r.id,
            provider_id=r.provider_id,
            citizen_id=r.citizen_id,
            citizen_name=r.citizen.full_name if r.citizen else current_user.full_name,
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


@router.patch("/reviews/{review_id}", response_model=ReviewResponse)
def update_review(
    review_id: int,
    payload: ReviewUpdate,
    current_user: User = Depends(require_roles(UserRole.CITIZEN)),
    db: Session = Depends(get_db),
):
    review = (
        db.query(Review)
        .options(joinedload(Review.citizen))
        .filter(Review.id == review_id, Review.is_deleted.is_(False))
        .first()
    )
    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found.",
        )

    if review.citizen_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own reviews.",
        )

    if payload.rating is not None:
        review.rating = payload.rating
    if payload.comment is not None:
        review.comment = payload.comment.strip()

    db.flush()
    recalculate_provider_ratings(db, review.provider_id)
    db.commit()
    db.refresh(review)
    return _serialize_review(review)


@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    review = (
        db.query(Review)
        .filter(Review.id == review_id, Review.is_deleted.is_(False))
        .first()
    )
    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found.",
        )

    if current_user.role != UserRole.ADMIN and review.citizen_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this review.",
        )

    review.is_deleted = True
    db.flush()
    recalculate_provider_ratings(db, review.provider_id)
    db.commit()
    return None
