from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, require_roles
from app.core.cache import cache_invalidate_prefix
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.provider import ServiceProvider
from app.models.review import Review
from app.models.user import User
from app.schemas.review import (
    ReviewCreate,
    ReviewReplyCreate,
    ReviewResponse,
    ReviewUpdate,
    ReviewWithProviderResponse,
)
from app.services.provider_service import resolve_provider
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
        tags=review.tags,
        provider_reply=review.provider_reply,
        replied_at=review.replied_at,
        is_flagged=review.is_flagged,
        is_deleted=review.is_deleted,
        created_at=review.created_at,
        updated_at=review.updated_at,
    )


@router.get("/providers/{provider_ref}/reviews", response_model=List[ReviewResponse])
def get_provider_reviews(provider_ref: str, db: Session = Depends(get_db)):
    provider = resolve_provider(db, provider_ref)
    if not provider:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service provider not found.",
        )

    reviews = (
        db.query(Review)
        .options(joinedload(Review.citizen))
        .filter(Review.provider_id == provider.id, Review.is_deleted.is_(False))
        .order_by(Review.created_at.desc())
        .all()
    )
    return [_serialize_review(r) for r in reviews]


@router.post(
    "/providers/{provider_ref}/reviews",
    response_model=ReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_review(
    provider_ref: str,
    payload: ReviewCreate,
    current_user: User = Depends(require_roles(UserRole.CITIZEN)),
    db: Session = Depends(get_db),
):
    provider = resolve_provider(db, provider_ref)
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
            Review.provider_id == provider.id,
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
        provider_id=provider.id,
        citizen_id=current_user.id,
        rating=payload.rating,
        comment=payload.comment.strip(),
        tags=payload.tags.strip() if payload.tags else None,
    )
    db.add(review)
    db.flush()
    recalculate_provider_ratings(db, provider.id)
    db.commit()
    db.refresh(review)
    cache_invalidate_prefix("providers:")
    cache_invalidate_prefix(f"ai:review-summary:{provider.id}")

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
    if payload.tags is not None:
        review.tags = payload.tags.strip() or None

    db.flush()
    recalculate_provider_ratings(db, review.provider_id)
    db.commit()
    db.refresh(review)
    cache_invalidate_prefix("providers:")
    cache_invalidate_prefix(f"ai:review-summary:{review.provider_id}")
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
    cache_invalidate_prefix("providers:")
    cache_invalidate_prefix(f"ai:review-summary:{review.provider_id}")
    return None


@router.patch("/reviews/{review_id}/reply", response_model=ReviewResponse)
def reply_to_review(
    review_id: int,
    payload: ReviewReplyCreate,
    current_user: User = Depends(require_roles(UserRole.PROVIDER)),
    db: Session = Depends(get_db),
):
    review = (
        db.query(Review)
        .options(joinedload(Review.citizen), joinedload(Review.provider))
        .filter(Review.id == review_id, Review.is_deleted.is_(False))
        .first()
    )
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found.")

    if not review.provider or review.provider.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only reply to reviews on your own provider profile.",
        )

    review.provider_reply = payload.provider_reply.strip()
    review.replied_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(review)
    return _serialize_review(review)


@router.post("/reviews/{review_id}/flag", response_model=ReviewResponse)
def flag_review(
    review_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    review = (
        db.query(Review)
        .options(joinedload(Review.citizen))
        .filter(Review.id == review_id, Review.is_deleted.is_(False))
        .first()
    )
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found.")

    review.is_flagged = True
    db.commit()
    db.refresh(review)
    return _serialize_review(review)
