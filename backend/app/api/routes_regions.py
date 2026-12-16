from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.schemas import RegionSummary
from app.services.regions_service import get_region_by_id, list_regions

router = APIRouter(prefix="/regions", tags=["Geographical Regions"])


@router.get("", response_model=list[RegionSummary])
def get_regions():
    return list_regions()


@router.get("/{region_id}", response_model=RegionSummary)
def get_region(region_id: str):
    r = get_region_by_id(region_id)
    if r is None:
        raise HTTPException(status_code=404, detail=f"Region '{region_id}' not found")
    return r
