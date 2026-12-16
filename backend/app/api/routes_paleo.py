from __future__ import annotations

from fastapi import APIRouter, HTTPException, Response

from app.schemas import PaleoLayerSummary, PaleoPeriod, PaleoTimeseriesBundle
from app.services.paleo_service import (
    get_epica_timeseries_bundle,
    get_paleo_coastlines_geojson,
    get_paleo_overlay_features,
    get_paleo_period_by_id,
    get_paleo_periods,
    render_paleo_terrain_tile,
)

router = APIRouter(prefix="/paleo", tags=["Geological & Paleoclimate"])


@router.get("/periods", response_model=list[PaleoPeriod])
def list_paleo_periods():
    return get_paleo_periods()


@router.get("/periods/{period_id}", response_model=PaleoPeriod)
def get_paleo_period(period_id: str):
    p = get_paleo_period_by_id(period_id)
    if p is None:
        raise HTTPException(status_code=404, detail=f"Paleoclimate period '{period_id}' not found")
    return p


@router.get("/layers", response_model=list[dict])
def list_paleo_layers(period_id: str | None = None):
    periods = [get_paleo_period_by_id(period_id)] if period_id else get_paleo_periods()
    out: list[dict] = []
    for p in periods:
        if p is None:
            continue
        for lyr in p.available_layers:
            out.append({"period_id": p.id, "period_name": p.name, "age_label": p.age_label, **lyr.model_dump()})
    return out


@router.get("/periods/{period_id}/coastlines")
def get_period_coastlines(period_id: str):
    try:
        return get_paleo_coastlines_geojson(period_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to retrieve paleogeographic coastlines: {exc}")


@router.get("/periods/{period_id}/overlays")
def get_period_overlays(period_id: str):
    p = get_paleo_period_by_id(period_id)
    if p is None:
        raise HTTPException(status_code=404, detail=f"Paleoclimate period '{period_id}' not found")
    return get_paleo_overlay_features(period_id)


@router.get("/periods/{period_id}/terrain-tiles/{z}/{x}/{y}")
def get_period_terrain_tile(period_id: str, z: int, x: int, y: int):
    try:
        png_bytes = render_paleo_terrain_tile(period_id=period_id, z=z, x=x, y=y)
        return Response(
            content=png_bytes,
            media_type="image/png",
            headers={
                "X-Epistemic-Type": "RECONSTRUCTED",
                "Cache-Control": "public, max-age=86400",
            },
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to generate paleogeographic terrain tile: {exc}")


@router.get("/timeseries", response_model=PaleoTimeseriesBundle)
def get_paleo_timeseries():
    return get_epica_timeseries_bundle()
