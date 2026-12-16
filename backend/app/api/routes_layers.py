from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query, Response

from app.schemas import (
    ComparisonStatsResponse,
    LayerAvailabilityResponse,
    LayerCategory,
    LayerMetadata,
    TimeSeriesResponse,
)
from app.services.catalog_service import (
    GIBS_LAYER_MAP,
    get_layer_available_dates,
    get_layer_by_id,
    get_layer_catalog,
)
from app.services.gibs_service import fetch_enhanced_gibs_tile, load_gibs_capabilities, resolve_gibs_date
from app.services.integrations_service import compute_gee_ndvi_tile_url
from app.services.raster_engine import (
    render_netcdf_difference_tile,
    render_netcdf_tile,
)
from app.services.timeseries_service import compare_layer_dates, get_layer_timeseries

router = APIRouter(prefix="/layers", tags=["Environmental Layers"])


@router.get("", response_model=list[LayerMetadata])
def list_layers(
    category: LayerCategory | None = None,
    q: str | None = None,
):
    layers = get_layer_catalog()
    if category is not None:
        layers = [l for l in layers if l.category == category]
    if q:
        needle = q.strip().lower()
        layers = [
            l
            for l in layers
            if needle in l.name.lower()
            or needle in l.measurement.lower()
            or needle in l.source.lower()
            or needle in l.id.lower()
        ]
    return layers


@router.get("/{layer_id}", response_model=LayerMetadata)
def get_layer(layer_id: str):
    layer = get_layer_by_id(layer_id)
    if layer is None:
        raise HTTPException(status_code=404, detail=f"Layer '{layer_id}' not found")
    return layer


@router.get("/{layer_id}/availability", response_model=LayerAvailabilityResponse)
def layer_availability(layer_id: str):
    layer = get_layer_by_id(layer_id)
    if layer is None:
        raise HTTPException(status_code=404, detail=f"Layer '{layer_id}' not found")
    dates, cadence_days = get_layer_available_dates(layer_id)
    notes = (
        layer.integration_requirement
        if layer.integration_requirement
        else f"Actual observation coverage: {layer.observation_start} to {layer.observation_end} ({layer.temporal_resolution})."
    )
    return LayerAvailabilityResponse(
        layer_id=layer.id,
        status=layer.status,
        temporal_resolution=layer.temporal_resolution,
        observation_start=layer.observation_start,
        observation_end=layer.observation_end,
        default_date=layer.default_date,
        cadence_days=cadence_days,
        available_dates=dates,
        notes=notes,
    )


@router.get("/{layer_id}/resolve-date")
def resolve_layer_date(layer_id: str, date: str | None = None):
    layer = get_layer_by_id(layer_id)
    if layer is None:
        raise HTTPException(status_code=404, detail=f"Layer '{layer_id}' not found")
    if layer_id in ("gistemp_surface_temp_anomaly", "gpcp_precipitation"):
        dates, _ = get_layer_available_dates(layer_id)
        if not dates:
            raise HTTPException(status_code=503, detail="Dataset dates unavailable")
        target = date or dates[-1]
        if target[:7] + "-01" in dates:
            resolved = target[:7] + "-01"
            return {"layer_id": layer_id, "requested_date": date, "actual_date": resolved, "is_exact": True}
        from app.services.raster_engine import resolve_netcdf_time_index
        _, resolved = resolve_netcdf_time_index(layer_id, target)
        return {"layer_id": layer_id, "requested_date": date, "actual_date": resolved, "is_exact": resolved == date}

    gibs_id = GIBS_LAYER_MAP.get(layer_id)
    if gibs_id:
        spec = load_gibs_capabilities().get(gibs_id)
        if spec:
            resolved, exact = resolve_gibs_date(spec, date)
            return {"layer_id": layer_id, "requested_date": date, "actual_date": resolved, "is_exact": exact}

    return {"layer_id": layer_id, "requested_date": date, "actual_date": layer.default_date, "is_exact": False}


@router.get("/{layer_id}/tiles/{z}/{x}/{y}")
async def get_layer_tile(
    layer_id: str,
    z: int,
    x: int,
    y: int,
    date: str | None = Query(default=None),
    palette: str | None = Query(default=None),
):
    layer = get_layer_by_id(layer_id)
    if layer is None:
        raise HTTPException(status_code=404, detail=f"Layer '{layer_id}' not found")

    if layer.status.value == "integration_required":
        raise HTTPException(
            status_code=503,
            detail=layer.integration_requirement or "External credentials required for this layer.",
        )

    if layer_id in ("gistemp_surface_temp_anomaly", "gpcp_precipitation"):
        try:
            png_bytes, actual_date = render_netcdf_tile(
                layer_id=layer_id, z=z, x=x, y=y, requested_date=date, palette_id=palette
            )
            return Response(
                content=png_bytes,
                media_type="image/png",
                headers={
                    "X-Actual-Observation-Date": actual_date,
                    "Cache-Control": "public, max-age=60, must-revalidate",
                },
            )
        except FileNotFoundError as exc:
            raise HTTPException(status_code=503, detail=str(exc))

    gibs_id = GIBS_LAYER_MAP.get(layer_id)
    if gibs_id:
        try:
            tile_bytes, mime, actual_date = await fetch_enhanced_gibs_tile(
                gibs_id, z, x, y, requested_date=date, palette_id=palette
            )
            return Response(
                content=tile_bytes,
                media_type=mime,
                headers={
                    "X-Actual-Observation-Date": actual_date,
                    "Cache-Control": "public, max-age=60, must-revalidate",
                },
            )
        except FileNotFoundError:
            # Outside GIBS zoom/coverage tile bounds -> 404 for Cesium TileProvider clean handling
            raise HTTPException(status_code=404, detail="Tile not available at this level or coordinate")
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Upstream NASA GIBS error: {exc}")

    if layer_id == "hansen_forest_loss_gee":
        info = compute_gee_ndvi_tile_url("2023-01-01", "2023-12-31")
        raise HTTPException(status_code=503, detail=info["message"])

    raise HTTPException(status_code=404, detail=f"Tile rendering not configured for '{layer_id}'")


@router.get("/{layer_id}/diff-tiles/{z}/{x}/{y}")
def get_layer_diff_tile(
    layer_id: str,
    z: int,
    x: int,
    y: int,
    date_a: str = Query(...),
    date_b: str = Query(...),
    palette: str | None = Query(default=None),
):
    if layer_id not in ("gistemp_surface_temp_anomaly", "gpcp_precipitation"):
        raise HTTPException(
            status_code=400,
            detail=f"Numerical raster difference tiles are supported only for quantitative gridded layers, not '{layer_id}'.",
        )
    try:
        png_bytes, actual_a, actual_b = render_netcdf_difference_tile(
            layer_id=layer_id, z=z, x=x, y=y, date_a=date_a, date_b=date_b, palette_id=palette
        )
        return Response(
            content=png_bytes,
            media_type="image/png",
            headers={
                "X-Actual-Date-A": actual_a,
                "X-Actual-Date-B": actual_b,
                "Cache-Control": "public, max-age=60, must-revalidate",
            },
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@router.get("/{layer_id}/compare", response_model=ComparisonStatsResponse)
def compare_dates(
    layer_id: str,
    date_a: str = Query(...),
    date_b: str = Query(...),
    region_id: str | None = Query(default=None),
):
    try:
        return compare_layer_dates(layer_id=layer_id, date_a=date_a, date_b=date_b, region_id=region_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/{layer_id}/timeseries", response_model=TimeSeriesResponse)
async def layer_timeseries(
    layer_id: str,
    lat: float | None = Query(default=None, ge=-90.0, le=90.0),
    lon: float | None = Query(default=None, ge=-180.0, le=180.0),
    region_id: str | None = Query(default=None),
):
    try:
        return await get_layer_timeseries(layer_id=layer_id, lat=lat, lon=lon, region_id=region_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
