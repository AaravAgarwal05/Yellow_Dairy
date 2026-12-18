from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.cache import cache_get, cache_set
from app.db.session import get_db
from app.models.district import MPDistrict
from app.models.location import IndiaCity, IndiaState

router = APIRouter(prefix="/meta", tags=["Metadata"])


class DistrictResponse(BaseModel):
    id: int
    name: str
    division: str
    center_lat: float
    center_lon: float

    model_config = {"from_attributes": True}


class StateResponse(BaseModel):
    code: str
    name: str

    model_config = {"from_attributes": True}


class CityResponse(BaseModel):
    name: str
    code: str
    state_code: str
    state_name: str
    latitude: float
    longitude: float

    model_config = {"from_attributes": True}


@router.get("/districts", response_model=List[DistrictResponse])
def list_districts(db: Session = Depends(get_db)):
    cached = cache_get("meta:districts")
    if cached is not None:
        return cached
    rows = [
        DistrictResponse.model_validate(d).model_dump()
        for d in db.query(MPDistrict).order_by(MPDistrict.name.asc()).all()
    ]
    cache_set("meta:districts", rows, ttl_seconds=600)
    return rows


@router.get("/states", response_model=List[StateResponse])
def list_states(db: Session = Depends(get_db)):
    cached = cache_get("meta:states")
    if cached is not None:
        return cached
    rows = [
        StateResponse.model_validate(s).model_dump()
        for s in db.query(IndiaState).order_by(IndiaState.name.asc()).all()
    ]
    cache_set("meta:states", rows, ttl_seconds=600)
    return rows


@router.get("/cities", response_model=List[CityResponse])
def list_cities(
    state: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    cache_key = f"meta:cities:{(state or 'all').strip().lower()}"
    cached = cache_get(cache_key)
    if cached is not None:
        return cached

    query = db.query(IndiaCity)
    if state and state.strip():
        target = state.strip()
        query = query.filter(
            or_(
                IndiaCity.state_code.ilike(target),
                IndiaCity.state_name.ilike(target),
            )
        )
    rows = [
        CityResponse.model_validate(c).model_dump()
        for c in query.order_by(IndiaCity.name.asc()).all()
    ]
    cache_set(cache_key, rows, ttl_seconds=600)
    return rows
