from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.india_locations_data import INDIA_MAJOR_CITIES, INDIA_STATES
from app.db.session import get_db
from app.models.district import MPDistrict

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


class CityResponse(BaseModel):
    name: str
    code: str
    state_code: str
    state_name: str
    latitude: float
    longitude: float


@router.get("/districts", response_model=List[DistrictResponse])
def list_districts(db: Session = Depends(get_db)):
    return db.query(MPDistrict).order_by(MPDistrict.name.asc()).all()


@router.get("/states", response_model=List[StateResponse])
def list_states():
    return [StateResponse(code=code, name=name) for code, name in INDIA_STATES]


@router.get("/cities", response_model=List[CityResponse])
def list_cities(state: Optional[str] = Query(default=None)):
    results = [
        CityResponse(
            name=name,
            code=code,
            state_code=st_code,
            state_name=st_name,
            latitude=lat,
            longitude=lon,
        )
        for name, code, st_code, st_name, lat, lon in INDIA_MAJOR_CITIES
    ]
    if state and state.strip():
        target = state.strip().lower()
        results = [
            c
            for c in results
            if c.state_code.lower() == target or c.state_name.lower() == target
        ]
    return sorted(results, key=lambda c: c.name)
