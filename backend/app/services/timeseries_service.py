from __future__ import annotations

import csv
import logging
from functools import lru_cache
from typing import Any

import httpx
import numpy as np

from app.config import get_settings
from app.schemas import (
    ComparisonStatsResponse,
    EpistemicType,
    TimeSeriesPoint,
    TimeSeriesResponse,
)
from app.services.catalog_service import get_layer_by_id
from app.services.gibs_service import load_gibs_capabilities, resolve_gibs_date
from app.services.catalog_service import GIBS_LAYER_MAP
from app.services.raster_engine import (
    compute_netcdf_comparison_stats,
    extract_netcdf_point_timeseries,
)
from app.services.regions_service import get_region_by_id

logger = logging.getLogger(__name__)


def _parse_noaa_gml_csv(filename: str) -> list[TimeSeriesPoint]:
    path = get_settings().cache_dir / filename
    if not path.exists():
        raise FileNotFoundError(f"NOAA GML file missing: {filename}")
    points: list[TimeSeriesPoint] = []
    with open(path, "r", encoding="utf-8") as fp:
        reader = csv.reader(l for l in fp if l.strip() and not l.startswith("#"))
        header = next(reader, None)
        if not header:
            return points
        for row in reader:
            try:
                yr = int(row[0])
                mo = int(row[1])
                avg = float(row[3])
                unc = float(row[4]) if len(row) > 4 and row[4] else None
                if avg < 0:
                    continue
                low = round(avg - unc, 3) if unc is not None and unc >= 0 else None
                high = round(avg + unc, 3) if unc is not None and unc >= 0 else None
                points.append(
                    TimeSeriesPoint(
                        date=f"{yr:04d}-{mo:02d}-01",
                        value=round(avg, 3),
                        uncertainty_low=low,
                        uncertainty_high=high,
                        quality_flag="NOAA GML Verified",
                    )
                )
            except (ValueError, IndexError):
                continue
    return points


@lru_cache(maxsize=2)
def _parse_nsidc_daily_csv(filename: str) -> list[dict[str, Any]]:
    path = get_settings().cache_dir / filename
    if not path.exists():
        raise FileNotFoundError(f"NSIDC file missing: {filename}")
    rows: list[dict[str, Any]] = []
    with open(path, "r", encoding="utf-8") as fp:
        lines = fp.readlines()
    for line in lines[2:]:
        parts = [p.strip() for p in line.split(",")]
        if len(parts) < 4:
            continue
        try:
            yr, mo, dy = int(parts[0]), int(parts[1]), int(parts[2])
            extent = float(parts[3])
            missing = float(parts[4]) if len(parts) > 4 else 0.0
            if extent < 0:
                continue
            rows.append(
                {
                    "date": f"{yr:04d}-{mo:02d}-{dy:02d}",
                    "year": yr,
                    "month": mo,
                    "extent_mkm2": round(extent, 4),
                    "missing_mkm2": round(missing, 4),
                }
            )
        except ValueError:
            continue
    return rows


def _parse_gistemp_global_csv() -> list[TimeSeriesPoint]:
    path = get_settings().cache_dir / "GLB.Ts+dSST.csv"
    if not path.exists():
        raise FileNotFoundError("GLB.Ts+dSST.csv missing")
    points: list[TimeSeriesPoint] = []
    with open(path, "r", encoding="utf-8") as fp:
        lines = fp.readlines()
    for line in lines[2:]:
        parts = [p.strip() for p in line.split(",")]
        if len(parts) < 14:
            continue
        try:
            yr = int(parts[0])
            val = float(parts[13])  # J-D annual mean
            points.append(
                TimeSeriesPoint(
                    date=f"{yr:04d}-01-01",
                    value=round(val, 3),
                    quality_flag="Annual J-D Mean (rel. 1951-1980)",
                )
            )
        except ValueError:
            continue
    return points


_era5_cache: dict[tuple[float, float, str], list[TimeSeriesPoint]] = {}
_era5_client: httpx.AsyncClient | None = None


async def _fetch_open_meteo_era5_monthly(
    lat: float, lon: float, variable_kind: str
) -> list[TimeSeriesPoint]:
    """Fetch real ERA5-Land / ERA5 reanalysis historical monthly aggregation from Open-Meteo (with caching)."""
    global _era5_client
    cache_key = (round(lat, 2), round(lon, 2), variable_kind)
    if cache_key in _era5_cache:
        return _era5_cache[cache_key]

    settings = get_settings()
    daily_var = {
        "temperature": "temperature_2m_mean",
        "precipitation": "precipitation_sum",
        "soil_moisture": "soil_moisture_0_to_7cm_mean",
        "evapotranspiration": "et0_fao_evapotranspiration",
        "snowfall": "snowfall_sum",
    }.get(variable_kind, "temperature_2m_mean")

    params = {
        "latitude": round(lat, 3),
        "longitude": round(lon, 3),
        "start_date": "2015-01-01",
        "end_date": "2025-12-31",
        "daily": daily_var,
        "timezone": "UTC",
    }
    if _era5_client is None or _era5_client.is_closed:
        _era5_client = httpx.AsyncClient(timeout=15.0)
    resp = await _era5_client.get(settings.open_meteo_archive_base, params=params)
    resp.raise_for_status()
    payload = resp.json()

    daily = payload.get("daily", {})
    dates = daily.get("time", [])
    values = daily.get(daily_var, [])
    by_month: dict[str, list[float]] = {}
    for d, v in zip(dates, values):
        if v is None:
            continue
        ym = d[:7] + "-01"
        by_month.setdefault(ym, []).append(float(v))

    points: list[TimeSeriesPoint] = []
    for ym, arr in sorted(by_month.items()):
        agg = sum(arr) if variable_kind in ("precipitation", "snowfall") else (sum(arr) / len(arr))
        points.append(
            TimeSeriesPoint(
                date=ym,
                value=round(agg, 3),
                quality_flag="ERA5 Reanalysis (Open-Meteo)",
            )
        )
    if len(_era5_cache) > 128:
        _era5_cache.clear()
    _era5_cache[cache_key] = points
    return points


async def get_layer_timeseries(
    layer_id: str,
    lat: float | None = None,
    lon: float | None = None,
    region_id: str | None = None,
) -> TimeSeriesResponse:
    layer = get_layer_by_id(layer_id)
    if layer is None:
        raise KeyError(f"Layer '{layer_id}' not found")

    region = get_region_by_id(region_id) if region_id else None
    if lat is None or lon is None:
        if region:
            lat, lon = region.center_lat, region.center_lon
        else:
            lat, lon = 0.0, 0.0

    # 1. GISTEMP Surface Temp Anomaly (Real NetCDF + Global CSV)
    if layer_id == "gistemp_surface_temp_anomaly":
        if region_id == "global" or (region_id is None and lat == 0.0 and lon == 0.0):
            pts = _parse_gistemp_global_csv()
            return TimeSeriesResponse(
                layer_id=layer_id,
                region_id="global",
                variable="Global Mean Land-Ocean Surface Temperature Anomaly (J-D Annual)",
                units="°C (rel. 1951–1980)",
                epistemic_type=EpistemicType.OBSERVED,
                source="NASA GISS GISTEMP v4 (GLB.Ts+dSST.csv)",
                actual_observation_range=f"{pts[0].date} to {pts[-1].date}" if pts else "N/A",
                methodology=layer.methodology,
                points=pts,
            )
        raw_pts, rng = extract_netcdf_point_timeseries(layer_id, lat, lon, annual_mean=True)
        pts = [TimeSeriesPoint(date=p["date"], value=p["value"]) for p in raw_pts]
        return TimeSeriesResponse(
            layer_id=layer_id,
            region_id=region_id,
            lat=lat,
            lon=lon,
            variable=f"Local Surface Temperature Anomaly at ({lat:.2f}°, {lon:.2f}°)",
            units="°C (rel. 1951–1980)",
            epistemic_type=EpistemicType.OBSERVED,
            source="NASA GISS GISTEMP v4 2°×2° Gridded NetCDF",
            actual_observation_range=rng,
            methodology="Nearest-grid-cell annual mean extracted directly from GISTEMP v4 NetCDF.",
            points=pts,
        )

    # 2. GPCP Precipitation (Real NetCDF)
    if layer_id == "gpcp_precipitation":
        raw_pts, rng = extract_netcdf_point_timeseries(layer_id, lat, lon, annual_mean=False)
        pts = [TimeSeriesPoint(date=p["date"], value=p["value"]) for p in raw_pts[-180:]]
        return TimeSeriesResponse(
            layer_id=layer_id,
            region_id=region_id,
            lat=lat,
            lon=lon,
            variable=f"Monthly Precipitation Rate at ({lat:.2f}°, {lon:.2f}°)",
            units="mm/day",
            epistemic_type=EpistemicType.OBSERVED,
            source="NOAA PSL GPCP v2.3 NetCDF",
            actual_observation_range=rng,
            methodology="Nearest 2.5° grid cell extracted from GPCP v2.3 monthly NetCDF (last 15 years shown).",
            points=pts,
        )

    # 3. NOAA GML Atmospheric Gases
    if layer_id == "atmospheric_co2":
        pts = _parse_noaa_gml_csv("co2_mm_gl.csv")
        return TimeSeriesResponse(
            layer_id=layer_id,
            region_id="global",
            variable="Global Marine Surface CO₂ Monthly Mean",
            units="ppm",
            epistemic_type=EpistemicType.OBSERVED,
            source="NOAA Global Monitoring Laboratory (co2_mm_gl.csv)",
            actual_observation_range=f"{pts[0].date} to {pts[-1].date}" if pts else "N/A",
            methodology="Globally averaged marine-boundary-layer atmospheric dry-air CO₂ mole fraction with 1σ measurement uncertainty.",
            points=pts,
        )

    if layer_id == "atmospheric_methane":
        pts = _parse_noaa_gml_csv("ch4_mm_gl.csv")
        return TimeSeriesResponse(
            layer_id=layer_id,
            region_id="global",
            variable="Global Marine Surface CH₄ Monthly Mean",
            units="ppb",
            epistemic_type=EpistemicType.OBSERVED,
            source="NOAA Global Monitoring Laboratory (ch4_mm_gl.csv)",
            actual_observation_range=f"{pts[0].date} to {pts[-1].date}" if pts else "N/A",
            methodology="Globally averaged marine-boundary-layer CH₄ dry-air mole fraction with uncertainty band.",
            points=pts,
        )

    if layer_id == "nitrous_oxide_gml":
        pts = _parse_noaa_gml_csv("n2o_mm_gl.csv")
        return TimeSeriesResponse(
            layer_id=layer_id,
            region_id="global",
            variable="Global Marine Surface N₂O Monthly Mean",
            units="ppb",
            epistemic_type=EpistemicType.OBSERVED,
            source="NOAA Global Monitoring Laboratory (n2o_mm_gl.csv)",
            actual_observation_range=f"{pts[0].date} to {pts[-1].date}" if pts else "N/A",
            methodology="Globally averaged marine-boundary-layer N₂O dry-air mole fraction.",
            points=pts,
        )

    # 4. NOAA/NSIDC Sea Ice Index
    if layer_id == "arctic_sea_ice":
        is_south = lat < 0
        fname = "S_seaice_extent_daily_v4.0.csv" if is_south else "N_seaice_extent_daily_v4.0.csv"
        hemi = "Antarctic (Southern Hemisphere)" if is_south else "Arctic (Northern Hemisphere)"
        rows = _parse_nsidc_daily_csv(fname)
        # Monthly September (Arctic min) / Feb (Antarctic min) or monthly mean series
        by_ym: dict[str, list[float]] = {}
        for r in rows:
            by_ym.setdefault(r["date"][:7] + "-01", []).append(r["extent_mkm2"])
        pts = [
            TimeSeriesPoint(
                date=ym,
                value=round(sum(vals) / len(vals), 3),
                quality_flag="NSIDC G02135 v4.0 Monthly Mean",
            )
            for ym, vals in sorted(by_ym.items())
        ][-240:]  # Last 20 years monthly for crisp charting
        return TimeSeriesResponse(
            layer_id=layer_id,
            region_id=region_id,
            lat=lat,
            lon=lon,
            variable=f"{hemi} Sea Ice Extent (Monthly Mean)",
            units="10⁶ km²",
            epistemic_type=EpistemicType.OBSERVED,
            source=f"NOAA / NSIDC Sea Ice Index v4.0 ({fname})",
            actual_observation_range=f"{rows[0]['date']} to {rows[-1]['date']}" if rows else "N/A",
            methodology="Daily satellite passive-microwave sea-ice extent (>=15% concentration area) aggregated to monthly mean.",
            points=pts,
        )

    # 5. Live ERA5 Point Context for Satellite Layers (transparently labelled REANALYSED!)
    era5_map = {
        "land_surface_temp": ("temperature", "ERA5 2m Air Temperature (paired context for LST)", "°C"),
        "soil_moisture_smap": ("soil_moisture", "ERA5-Land Volumetric Soil Water (0–7 cm)", "m³/m³"),
        "snow_cover_modis": ("snowfall", "ERA5-Land Monthly Snowfall Water Equivalent", "cm"),
        "ndvi_modis": ("evapotranspiration", "ERA5-Land Reference Evapotranspiration (Moisture Context)", "mm/day"),
        "evi_modis": ("evapotranspiration", "ERA5-Land Reference Evapotranspiration (Moisture Context)", "mm/day"),
    }
    if layer_id in era5_map:
        var_kind, label, unit = era5_map[layer_id]
        sample_lat, sample_lon = lat, lon
        if region_id == "global" and layer_id == "snow_cover_modis":
            sample_lat, sample_lon = 64.8, -147.7
        elif region_id == "global" and layer_id in ("ndvi_modis", "evi_modis", "soil_moisture_smap"):
            sample_lat, sample_lon = -3.47, -62.21
        try:
            pts = await _fetch_open_meteo_era5_monthly(sample_lat, sample_lon, var_kind)
            return TimeSeriesResponse(
                layer_id=layer_id,
                region_id=region_id,
                lat=sample_lat,
                lon=sample_lon,
                variable=f"{label} at ({sample_lat:.2f}°, {sample_lon:.2f}°)",
                units=unit,
                epistemic_type=EpistemicType.REANALYSED,
                source="ECMWF ERA5 / Open-Meteo Historical Archive (paired with NASA GIBS imagery)",
                actual_observation_range=f"{pts[0].date} to {pts[-1].date}" if pts else "N/A",
                methodology=(
                    "NASA GIBS delivers RGB imagery tiles without raw pixel retrieval; "
                    "this chart queries live ERA5/ERA5-Land reanalysis at your selected coordinate (click anywhere on land to re-sample) and keeps REANALYSED status explicit."
                ),
                points=pts,
            )
        except Exception as exc:
            logger.warning("Open-Meteo ERA5 point lookup failed for %s: %s", layer_id, exc)

    raise ValueError(
        f"Quantitative time-series extraction is not directly available for '{layer_id}' without raw granule/GEE access."
    )


def compare_layer_dates(
    layer_id: str,
    date_a: str,
    date_b: str,
    region_id: str | None = None,
) -> ComparisonStatsResponse:
    layer = get_layer_by_id(layer_id)
    if layer is None:
        raise KeyError(f"Layer '{layer_id}' not found")

    region = get_region_by_id(region_id) if region_id else None
    bbox = region.bbox if region else None

    # 1. Quantitative NetCDF comparison (GISTEMP & GPCP)
    if layer_id in ("gistemp_surface_temp_anomaly", "gpcp_precipitation"):
        stats = compute_netcdf_comparison_stats(layer_id, date_a, date_b, bbox=bbox)
        return ComparisonStatsResponse(
            layer_id=layer_id,
            date_a=date_a,
            actual_date_a=stats["actual_date_a"],
            date_b=date_b,
            actual_date_b=stats["actual_date_b"],
            units=layer.units,
            epistemic_type=layer.epistemic_type,
            supports_numerical_difference=True,
            mean_a=stats["mean_a"],
            mean_b=stats["mean_b"],
            absolute_change=stats["absolute_change"],
            percent_change=stats["percent_change"],
            min_delta=stats["min_delta"],
            max_delta=stats["max_delta"],
            difference_tile_url_template=(
                f"/api/v1/layers/{layer_id}/diff-tiles/{{z}}/{{x}}/{{y}}?date_a={stats['actual_date_a']}&date_b={stats['actual_date_b']}"
            ),
            notes=(
                f"Cosine-latitude area-weighted comparison computed directly from {layer.source} NetCDF grids "
                f"for region '{region.name if region else 'Global'}'."
            ),
        )

    # 2. Sea Ice real NSIDC daily extent comparison
    if layer_id == "arctic_sea_ice":
        is_south = bool(region and region.center_lat < 0)
        fname = "S_seaice_extent_daily_v4.0.csv" if is_south else "N_seaice_extent_daily_v4.0.csv"
        rows = _parse_nsidc_daily_csv(fname)
        def _nearest_row(target: str) -> dict[str, Any]:
            return min(rows, key=lambda r: abs(int(r["date"].replace("-", "")) - int(target.replace("-", ""))))

        ra = _nearest_row(date_a)
        rb = _nearest_row(date_b)
        ext_a_km2 = ra["extent_mkm2"] * 1_000_000.0
        ext_b_km2 = rb["extent_mkm2"] * 1_000_000.0
        diff_km2 = ext_b_km2 - ext_a_km2
        pct = (diff_km2 / ext_a_km2 * 100.0) if ext_a_km2 > 0 else None

        gibs_spec = load_gibs_capabilities().get(GIBS_LAYER_MAP["arctic_sea_ice"])
        gibs_a = resolve_gibs_date(gibs_spec, date_a)[0] if gibs_spec else ra["date"]
        gibs_b = resolve_gibs_date(gibs_spec, date_b)[0] if gibs_spec else rb["date"]

        return ComparisonStatsResponse(
            layer_id=layer_id,
            date_a=date_a,
            actual_date_a=gibs_a,
            date_b=date_b,
            actual_date_b=gibs_b,
            units="10⁶ km²",
            epistemic_type=EpistemicType.OBSERVED,
            supports_numerical_difference=False,
            mean_a=round(ra["extent_mkm2"], 3),
            mean_b=round(rb["extent_mkm2"], 3),
            absolute_change=round(rb["extent_mkm2"] - ra["extent_mkm2"], 3),
            percent_change=round(pct, 2) if pct is not None else None,
            area_metric_label=f"{'Antarctic' if is_south else 'Arctic'} Total Sea Ice Extent (NSIDC {ra['date']} vs {rb['date']})",
            area_a_km2=round(ext_a_km2, 0),
            area_b_km2=round(ext_b_km2, 0),
            area_change_km2=round(diff_km2, 0),
            area_change_pct=round(pct, 2) if pct is not None else None,
            notes=(
                f"Side-by-side NASA GIBS sea-ice imagery paired with exact NOAA/NSIDC v4.0 hemisphere extent "
                f"({ra['date']}: {ra['extent_mkm2']:.3f}M km² vs {rb['date']}: {rb['extent_mkm2']:.3f}M km²)."
            ),
        )

    # 3. GIBS Imagery-only side-by-side comparison (snaps to real observation dates!)
    gibs_id = GIBS_LAYER_MAP.get(layer_id)
    if gibs_id:
        spec = load_gibs_capabilities().get(gibs_id)
        act_a = resolve_gibs_date(spec, date_a)[0] if spec else date_a
        act_b = resolve_gibs_date(spec, date_b)[0] if spec else date_b
        return ComparisonStatsResponse(
            layer_id=layer_id,
            date_a=date_a,
            actual_date_a=act_a,
            date_b=date_b,
            actual_date_b=act_b,
            units=layer.units,
            epistemic_type=layer.epistemic_type,
            supports_numerical_difference=False,
            notes=(
                f"NASA GIBS delivers pre-rendered RGB satellite tiles for {act_a} and {act_b}; "
                "use the side-by-side / split-globe comparator visually. Raw pixel subtraction requires GEE or raw granule downloads."
            ),
        )

    raise ValueError(f"Comparison not supported for layer '{layer_id}'.")
