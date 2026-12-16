from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session

from app.config import IS_VERCEL
from app.db.models import ScenarioRunRecord
from app.db.session import SessionLocal, get_db, init_db
from app.schemas import ScenarioCreateRequest, ScenarioStatusResponse
from app.services.climate_model_service import BASELINE_PATHWAY_META, run_fair_climate_scenario
from app.services.raster_engine import render_pattern_scaled_warming_tile

router = APIRouter(prefix="/scenarios", tags=["Climate Scenario Laboratory (FaIR)"])


def _execute_scenario_job(scenario_id: str, req_data: dict) -> None:
    init_db()
    db = SessionLocal()
    try:
        rec = db.get(ScenarioRunRecord, scenario_id)
        if not rec:
            return
        rec.status = "running"
        db.commit()

        req = ScenarioCreateRequest(**req_data)
        results = run_fair_climate_scenario(req)
        rec.results_json = json.dumps(results)
        rec.status = "completed"
        rec.completed_at = datetime.now(timezone.utc)
        db.commit()
    except Exception as exc:
        rec = db.get(ScenarioRunRecord, scenario_id)
        if rec:
            rec.status = "failed"
            rec.error_message = str(exc)
            rec.completed_at = datetime.now(timezone.utc)
            db.commit()
    finally:
        db.close()


@router.get("/pathways")
def list_baseline_pathways():
    return [
        {"id": k, "label": v["label"], "description": v["description"]}
        for k, v in BASELINE_PATHWAY_META.items()
    ]


@router.get("", response_model=list[ScenarioStatusResponse])
def list_scenarios(db: Session = Depends(get_db)):
    rows = db.query(ScenarioRunRecord).order_by(ScenarioRunRecord.created_at.desc()).limit(50).all()
    return [
        ScenarioStatusResponse(
            id=r.id,
            name=r.name,
            status=r.status,
            baseline_pathway=r.baseline_pathway,
            start_year=r.start_year,
            target_year=r.target_year,
            end_year=r.end_year,
            parameters=json.loads(r.parameters_json),
            created_at=r.created_at,
            completed_at=r.completed_at,
            error_message=r.error_message,
        )
        for r in rows
    ]


@router.post("", response_model=ScenarioStatusResponse, status_code=201)
def create_scenario(
    req: ScenarioCreateRequest,
    background_tasks: BackgroundTasks,
    sync: bool = Query(default=False, description="Execute synchronously when true; async background job when false."),
    db: Session = Depends(get_db),
):
    if req.target_year <= req.start_year:
        raise HTTPException(status_code=422, detail="target_year must be strictly greater than start_year")
    if req.end_year < req.target_year:
        raise HTTPException(status_code=422, detail="end_year must be greater than or equal to target_year")

    scenario_id = f"scen_{uuid.uuid4().hex[:12]}"
    params = req.model_dump()
    rec = ScenarioRunRecord(
        id=scenario_id,
        name=req.name,
        status="pending",
        baseline_pathway=req.baseline_pathway,
        start_year=req.start_year,
        target_year=req.target_year,
        end_year=req.end_year,
        co2_reduction_pct=req.co2_reduction_pct,
        ch4_reduction_pct=req.ch4_reduction_pct,
        n2o_reduction_pct=req.n2o_reduction_pct,
        forest_restoration_pct=req.forest_restoration_pct,
        deforestation_reduction_pct=req.deforestation_reduction_pct,
        renewable_transition_pct=req.renewable_transition_pct,
        parameters_json=json.dumps(params),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)

    if sync or IS_VERCEL:
        _execute_scenario_job(scenario_id, params)
        db.refresh(rec)
    else:
        background_tasks.add_task(_execute_scenario_job, scenario_id, params)

    parsed_results = json.loads(rec.results_json) if (sync or IS_VERCEL) and rec.results_json else None
    return ScenarioStatusResponse(
        id=rec.id,
        name=rec.name,
        status=rec.status,
        baseline_pathway=rec.baseline_pathway,
        start_year=rec.start_year,
        target_year=rec.target_year,
        end_year=rec.end_year,
        parameters=params,
        created_at=rec.created_at,
        completed_at=rec.completed_at,
        error_message=rec.error_message,
        results=parsed_results,
    )


@router.get("/{scenario_id}", response_model=ScenarioStatusResponse)
def get_scenario_status(scenario_id: str, db: Session = Depends(get_db)):
    rec = db.get(ScenarioRunRecord, scenario_id)
    if rec is None:
        raise HTTPException(status_code=404, detail=f"Scenario '{scenario_id}' not found")
    return ScenarioStatusResponse(
        id=rec.id,
        name=rec.name,
        status=rec.status,
        baseline_pathway=rec.baseline_pathway,
        start_year=rec.start_year,
        target_year=rec.target_year,
        end_year=rec.end_year,
        parameters=json.loads(rec.parameters_json),
        created_at=rec.created_at,
        completed_at=rec.completed_at,
        error_message=rec.error_message,
    )


@router.get("/{scenario_id}/results")
def get_scenario_results(scenario_id: str, db: Session = Depends(get_db)):
    rec = db.get(ScenarioRunRecord, scenario_id)
    if rec is None:
        raise HTTPException(status_code=404, detail=f"Scenario '{scenario_id}' not found")
    if rec.status == "failed":
        raise HTTPException(status_code=500, detail=rec.error_message or "Scenario run failed")
    if rec.status != "completed" or not rec.results_json:
        return {"id": rec.id, "status": rec.status, "results": None}
    return {
        "id": rec.id,
        "name": rec.name,
        "status": rec.status,
        "parameters": json.loads(rec.parameters_json),
        "results": json.loads(rec.results_json),
    }


@router.get("/{scenario_id}/spatial-tiles/{target}/{z}/{x}/{y}")
def get_scenario_spatial_tile(
    scenario_id: str,
    target: str,
    z: int,
    x: int,
    y: int,
    year: int = Query(default=2100),
    palette: str = Query(default="inferno_warm"),
    delta_t: float | None = Query(default=None, ge=-5.0, le=15.0),
    db: Session = Depends(get_db),
):
    """
    Model-informed spatial warming approximation tiles for 'baseline' or 'scenario' globe comparison.
    Pattern-scales FaIR global mean ΔT against observed GISTEMP empirical spatial ratios.
    """
    if target not in ("baseline", "scenario"):
        raise HTTPException(status_code=400, detail="target must be 'baseline' or 'scenario'")
    rec = db.get(ScenarioRunRecord, scenario_id)
    if rec is not None and rec.results_json:
        results = json.loads(rec.results_json)
        years = results["years_timebounds"]
        idx = years.index(year) if year in years else len(years) - 1
        dt = float(results["series"]["temperature_anomaly"][target]["median"][idx])
    elif delta_t is not None:
        dt = float(delta_t)
    else:
        raise HTTPException(status_code=404, detail="Completed scenario results not found")
    png_bytes = render_pattern_scaled_warming_tile(global_delta_t_c=float(dt), z=z, x=x, y=y, palette_id=palette)
    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={
            "X-Model-Approximation": "Pattern-Scaled-From-FaIR-Global-Mean",
            "X-Global-Mean-Delta-T": str(dt),
            "Cache-Control": "public, max-age=3600",
        },
    )
