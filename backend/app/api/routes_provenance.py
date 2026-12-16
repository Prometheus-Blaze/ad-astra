from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.schemas import ProvenanceRecord
from app.services.catalog_service import get_provenance_record

router = APIRouter(prefix="/provenance", tags=["Scientific Provenance"])


@router.get("/{dataset_id}", response_model=ProvenanceRecord)
def get_provenance(dataset_id: str):
    rec = get_provenance_record(dataset_id)
    if rec is None:
        raise HTTPException(status_code=404, detail=f"Provenance record '{dataset_id}' not found")
    return rec
