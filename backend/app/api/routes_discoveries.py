from __future__ import annotations

import json
import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.models import SavedDiscoveryRecord
from app.db.session import get_db
from app.schemas import DiscoveryCreateRequest, DiscoveryResponse

router = APIRouter(prefix="/discoveries", tags=["Saved Discoveries & Expeditions"])


@router.get("", response_model=list[DiscoveryResponse])
def list_discoveries(db: Session = Depends(get_db)):
    rows = db.query(SavedDiscoveryRecord).order_by(SavedDiscoveryRecord.created_at.desc()).limit(50).all()
    return [
        DiscoveryResponse(
            id=r.id,
            title=r.title,
            mode=r.mode,
            notes=r.notes,
            state=json.loads(r.state_json),
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.post("", response_model=DiscoveryResponse, status_code=201)
def save_discovery(req: DiscoveryCreateRequest, db: Session = Depends(get_db)):
    rec = SavedDiscoveryRecord(
        id=f"disc_{uuid.uuid4().hex[:10]}",
        title=req.title,
        mode=req.mode,
        notes=req.notes,
        state_json=json.dumps(req.state),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return DiscoveryResponse(
        id=rec.id,
        title=rec.title,
        mode=rec.mode,
        notes=rec.notes,
        state=req.state,
        created_at=rec.created_at,
    )


@router.delete("/{discovery_id}", status_code=204)
def delete_discovery(discovery_id: str, db: Session = Depends(get_db)):
    rec = db.get(SavedDiscoveryRecord, discovery_id)
    if rec is None:
        raise HTTPException(status_code=404, detail="Discovery not found")
    db.delete(rec)
    db.commit()
