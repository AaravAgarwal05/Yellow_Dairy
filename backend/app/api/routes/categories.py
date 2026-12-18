from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.cache import cache_get, cache_set
from app.db.session import get_db
from app.models.category import ServiceCategory
from app.models.provider import ServiceProvider
from app.schemas.category import CategoryResponse

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=List[CategoryResponse])
def list_categories(db: Session = Depends(get_db)):
    cached = cache_get("categories:list")
    if cached is not None:
        return cached

    rows = (
        db.query(
            ServiceCategory,
            func.count(ServiceProvider.id).label("provider_count"),
        )
        .outerjoin(
            ServiceProvider,
            (ServiceProvider.category_id == ServiceCategory.id)
            & (ServiceProvider.is_active.is_(True)),
        )
        .filter(ServiceCategory.is_active.is_(True))
        .group_by(ServiceCategory.id)
        .order_by(ServiceCategory.id.asc())
        .all()
    )

    result = [
        CategoryResponse(
            id=cat.id,
            name=cat.name,
            slug=cat.slug,
            description=cat.description,
            icon_name=cat.icon_name,
            is_active=cat.is_active,
            provider_count=int(count or 0),
        ).model_dump()
        for cat, count in rows
    ]
    cache_set("categories:list", result, ttl_seconds=120)
    return result


@router.get("/{category_id}", response_model=CategoryResponse)
def get_category(category_id: int, db: Session = Depends(get_db)):
    cat = (
        db.query(ServiceCategory)
        .filter(ServiceCategory.id == category_id, ServiceCategory.is_active.is_(True))
        .first()
    )
    if not cat:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service category not found.",
        )

    count = (
        db.query(func.count(ServiceProvider.id))
        .filter(
            ServiceProvider.category_id == cat.id,
            ServiceProvider.is_active.is_(True),
        )
        .scalar()
    )
    return CategoryResponse(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        description=cat.description,
        icon_name=cat.icon_name,
        is_active=cat.is_active,
        provider_count=int(count or 0),
    )
