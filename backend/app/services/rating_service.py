from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.provider import ServiceProvider
from app.models.review import Review


MINIMUM_REVIEWS_THRESHOLD = 5


def recalculate_provider_ratings(db: Session, provider_id: int) -> None:
    """Recalculate avg_rating, review_count, and Bayesian weighted_score for a provider."""
    provider = db.query(ServiceProvider).filter(ServiceProvider.id == provider_id).first()
    if not provider:
        return

    # Provider stats from active (non-deleted) reviews
    stats = (
        db.query(
            func.count(Review.id),
            func.coalesce(func.avg(Review.rating), 0.0),
        )
        .filter(Review.provider_id == provider_id, Review.is_deleted.is_(False))
        .one()
    )
    v = int(stats[0] or 0)
    r = float(stats[1] or 0.0)

    # Platform-wide average rating C
    platform_avg = (
        db.query(func.coalesce(func.avg(Review.rating), 0.0))
        .filter(Review.is_deleted.is_(False))
        .scalar()
    )
    c = float(platform_avg or 0.0)
    m = MINIMUM_REVIEWS_THRESHOLD

    if v == 0:
        weighted = 0.0
    else:
        weighted = (v / (v + m)) * r + (m / (v + m)) * c

    provider.review_count = v
    provider.avg_rating = round(r, 2)
    provider.weighted_score = round(weighted, 3)
    db.flush()
