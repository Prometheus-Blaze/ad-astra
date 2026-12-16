from __future__ import annotations

import asyncio
import io
import logging
import re
import xml.etree.ElementTree as ET
from collections import OrderedDict
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from functools import lru_cache
from pathlib import Path
from typing import Any

import httpx
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

from app.config import IS_VERCEL, get_settings
from app.services.data_bootstrap import download_file_if_missing
from app.services.raster_engine import PALETTES, build_palette_lut

logger = logging.getLogger(__name__)

WMTS_NS = {
    "wmts": "http://www.opengis.net/wmts/1.0",
    "ows": "http://www.opengis.net/ows/1.1",
}


@dataclass
class GibsTimeRange:
    start: date
    end: date
    cadence_days: int
    cadence_iso: str


@dataclass
class GibsLayerSpec:
    identifier: str
    title: str
    format_mime: str
    extension: str
    tile_matrix_set: str
    max_zoom: int
    default_date: str | None
    time_ranges: list[GibsTimeRange]
    resource_template: str
    observation_start: str | None
    observation_end: str | None
    cadence_days: int | None
    temporal_resolution: str


def _parse_iso_period_days(period_str: str) -> tuple[int, str]:
    m = re.match(r"^P(\d+)([DWMY])$", period_str)
    if not m:
        return 1, period_str
    n = int(m.group(1))
    unit = m.group(2)
    if unit == "D":
        return n, f"{n}-day" if n > 1 else "Daily"
    if unit == "W":
        return n * 7, f"{n}-week"
    if unit == "M":
        return n * 30, "Monthly" if n == 1 else f"{n}-month"
    if unit == "Y":
        return n * 365, "Annual" if n == 1 else f"{n}-year"
    return 1, period_str


def _parse_max_zoom(tms: str) -> int:
    m = re.search(r"Level(\d+)", tms)
    if m:
        return int(m.group(1))
    return 8


def _parse_date_prefix(val: str) -> date | None:
    try:
        return datetime.strptime(val[:10], "%Y-%m-%d").date()
    except ValueError:
        return None


@lru_cache(maxsize=1)
def load_gibs_capabilities() -> dict[str, GibsLayerSpec]:
    settings = get_settings()
    caps_path = settings.cache_dir / "gibs_capabilities_3857.xml"
    xml_source: Any = None
    if caps_path.exists() and caps_path.stat().st_size > 1024:
        xml_source = caps_path
    else:
        try:
            r = httpx.get(
                f"{settings.nasa_gibs_wmts_base}/epsg3857/best/1.0.0/WMTSCapabilities.xml",
                timeout=30.0,
                follow_redirects=True,
            )
            r.raise_for_status()
            if IS_VERCEL:
                # Parse directly in memory on ephemeral serverless containers (saves 6.2 MB /tmp)
                xml_source = io.BytesIO(r.content)
            else:
                try:
                    caps_path.write_text(r.text, encoding="utf-8")
                    xml_source = caps_path
                except OSError:
                    xml_source = io.BytesIO(r.content)
        except Exception as exc:
            logger.warning("Unable to load NASA GIBS WMTSCapabilities: %s", exc)
            return {}

    specs: dict[str, GibsLayerSpec] = {}
    layer_tag = f"{{{WMTS_NS['wmts']}}}Layer"
    for _event, layer in ET.iterparse(xml_source, events=("end",)):
        if layer.tag != layer_tag:
            continue
        ident_el = layer.find("ows:Identifier", WMTS_NS)
        if ident_el is None or not ident_el.text:
            layer.clear()
            continue
        ident = ident_el.text.strip()
        title_el = layer.find("ows:Title", WMTS_NS)
        title = title_el.text.strip() if title_el is not None and title_el.text else ident

        fmts = [el.text.strip() for el in layer.findall("wmts:Format", WMTS_NS) if el.text]
        fmt = fmts[0] if fmts else "image/png"
        ext = "jpg" if "jpeg" in fmt or "jpg" in fmt else "png"

        tms_list = [
            el.text.strip()
            for el in layer.findall("wmts:TileMatrixSetLink/wmts:TileMatrixSet", WMTS_NS)
            if el.text
        ]
        tms = tms_list[0] if tms_list else "GoogleMapsCompatible_Level7"
        max_zoom = _parse_max_zoom(tms)

        res_el = layer.find("wmts:ResourceURL", WMTS_NS)
        tmpl = (
            res_el.attrib.get("template", "")
            if res_el is not None
            else f"{settings.nasa_gibs_wmts_base}/epsg3857/best/{ident}/default/{{Time}}/{{TileMatrixSet}}/{{TileMatrix}}/{{TileRow}}/{{TileCol}}.{ext}"
        )

        dim = layer.find("wmts:Dimension", WMTS_NS)
        default_date = None
        ranges: list[GibsTimeRange] = []
        if dim is not None:
            def_el = dim.find("wmts:Default", WMTS_NS)
            if def_el is not None and def_el.text:
                default_date = def_el.text.strip()[:10]
            for val_el in dim.findall("wmts:Value", WMTS_NS):
                if not val_el.text:
                    continue
                parts = val_el.text.strip().split("/")
                if len(parts) == 3:
                    d_s = _parse_date_prefix(parts[0])
                    d_e = _parse_date_prefix(parts[1])
                    if d_s and d_e:
                        days, label = _parse_iso_period_days(parts[2])
                        ranges.append(
                            GibsTimeRange(
                                start=d_s,
                                end=d_e,
                                cadence_days=days,
                                cadence_iso=parts[2],
                            )
                        )

        obs_start = min((r.start for r in ranges), default=None)
        obs_end = max((r.end for r in ranges), default=None)
        main_cadence = ranges[-1].cadence_days if ranges else None
        if ranges:
            _, res_label = _parse_iso_period_days(ranges[-1].cadence_iso)
        else:
            res_label = "Static"

        specs[ident] = GibsLayerSpec(
            identifier=ident,
            title=title,
            format_mime=fmt,
            extension=ext,
            tile_matrix_set=tms,
            max_zoom=max_zoom,
            default_date=default_date,
            time_ranges=ranges,
            resource_template=tmpl,
            observation_start=obs_start.isoformat() if obs_start else None,
            observation_end=obs_end.isoformat() if obs_end else None,
            cadence_days=main_cadence,
            temporal_resolution=res_label,
        )
        layer.clear()
    return specs


def resolve_gibs_date(spec: GibsLayerSpec, target_date_str: str | None) -> tuple[str, bool]:
    """
    Resolve a requested YYYY-MM-DD date to the nearest valid GIBS observation date
    within the layer's actual documented time ranges.
    Returns (resolved_date_iso, is_exact).
    """
    if not spec.time_ranges:
        return spec.default_date or "default", True

    target = _parse_date_prefix(target_date_str) if target_date_str else None
    if target is None:
        return spec.default_date or spec.time_ranges[-1].end.isoformat(), True

    # Find closest valid observation date across all ranges
    best_date: date | None = None
    best_diff = 10**9

    for tr in spec.time_ranges:
        if target < tr.start:
            cand = tr.start
        elif target > tr.end:
            cand = tr.end
        else:
            if tr.cadence_iso == "P1M":
                cand = date(target.year, target.month, 1)
                if cand < tr.start:
                    cand = tr.start
                if cand > tr.end:
                    cand = tr.end
            elif tr.cadence_iso == "P1Y":
                cand = date(target.year, 1, 1)
                if cand < tr.start:
                    cand = tr.start
                if cand > tr.end:
                    cand = tr.end
            else:
                step = max(1, tr.cadence_days)
                offset = (target - tr.start).days
                snapped = round(offset / step) * step
                cand = tr.start + timedelta(days=snapped)
                if cand > tr.end:
                    cand = tr.start + timedelta(days=((tr.end - tr.start).days // step) * step)
        diff = abs((cand - target).days)
        if diff < best_diff:
            best_diff = diff
            best_date = cand
            if diff == 0:
                return cand.isoformat(), True

    resolved = best_date.isoformat() if best_date else (spec.default_date or "default")
    return resolved, (best_diff == 0)


def enumerate_gibs_dates(spec: GibsLayerSpec, limit: int = 240) -> list[str]:
    """Generate clean representative available observation dates across the layer's range."""
    if not spec.time_ranges:
        return [spec.default_date] if spec.default_date else []

    obs_start = min(r.start for r in spec.time_ranges)
    obs_end = max(r.end for r in spec.time_ranges)
    cadence = spec.time_ranges[-1].cadence_iso

    dates: list[str] = []
    if cadence == "P1Y":
        for yr in range(obs_start.year, obs_end.year + 1):
            d = date(yr, 1, 1)
            if obs_start <= d <= obs_end:
                dates.append(d.isoformat())
    elif cadence == "P1M":
        cur = date(obs_start.year, obs_start.month, 1)
        while cur <= obs_end:
            if cur >= obs_start:
                dates.append(cur.isoformat())
            if cur.month == 12:
                cur = date(cur.year + 1, 1, 1)
            else:
                cur = date(cur.year, cur.month + 1, 1)
    else:
        # Step by exact cadence if short, or sample evenly at cadence multiples while preserving end
        step_days = max(1, spec.time_ranges[-1].cadence_days)
        total_days = max(1, (obs_end - obs_start).days)
        stride_steps = max(1, (total_days // step_days) // limit)
        stride_days = step_days * stride_steps
        cur = obs_start
        while cur <= obs_end:
            resolved, _ = resolve_gibs_date(spec, cur.isoformat())
            if not dates or dates[-1] != resolved:
                dates.append(resolved)
            cur += timedelta(days=stride_days)
        end_resolved, _ = resolve_gibs_date(spec, obs_end.isoformat())
        if not dates or dates[-1] != end_resolved:
            dates.append(end_resolved)

    return dates


_shared_gibs_client: httpx.AsyncClient | None = None


def _get_gibs_client() -> httpx.AsyncClient:
    global _shared_gibs_client
    if _shared_gibs_client is None or _shared_gibs_client.is_closed:
        _shared_gibs_client = httpx.AsyncClient(
            timeout=20.0,
            follow_redirects=True,
            limits=httpx.Limits(max_connections=24, max_keepalive_connections=12),
        )
    return _shared_gibs_client


async def fetch_gibs_tile(
    gibs_layer_id: str,
    z: int,
    x: int,
    y: int,
    requested_date: str | None = None,
) -> tuple[bytes, str, str]:
    """Fetch a tile from NASA GIBS WMTS with local disk caching and pooled HTTP keep-alive."""
    specs = load_gibs_capabilities()
    spec = specs.get(gibs_layer_id)
    if spec is None:
        raise KeyError(f"GIBS layer '{gibs_layer_id}' not found in WMTS capabilities.")

    if z > spec.max_zoom or z < 0:
        raise ValueError(f"Zoom level {z} out of range [0, {spec.max_zoom}] for {gibs_layer_id}")

    resolved_date, _ = resolve_gibs_date(spec, requested_date)
    settings = get_settings()
    tile_cache_path = (
        settings.cache_dir
        / "tiles"
        / "gibs"
        / gibs_layer_id
        / resolved_date
        / str(z)
        / str(x)
        / f"{y}.{spec.extension}"
    )
    if not IS_VERCEL and tile_cache_path.exists() and tile_cache_path.stat().st_size > 0:
        return tile_cache_path.read_bytes(), spec.format_mime, resolved_date

    url = (
        spec.resource_template.replace("{Time}", resolved_date)
        .replace("{TileMatrixSet}", spec.tile_matrix_set)
        .replace("{TileMatrix}", str(z))
        .replace("{TileRow}", str(y))
        .replace("{TileCol}", str(x))
    )

    client = _get_gibs_client()
    resp = await client.get(url)
    if resp.status_code == 404 or resp.status_code == 400:
        raise FileNotFoundError(f"NASA GIBS returned {resp.status_code} for {url}")
    resp.raise_for_status()
    content = resp.content

    if not IS_VERCEL:
        try:
            tile_cache_path.parent.mkdir(parents=True, exist_ok=True)
            tile_cache_path.write_bytes(content)
        except OSError:
            pass
    return content, spec.format_mime, resolved_date


GIBS_COLORMAP_URLS: dict[str, str] = {
    "co2": "https://gibs.earthdata.nasa.gov/colormaps/v1.3/AIRS_Carbon_Dioxide_IR_Monthly.xml",
    "ch4": "https://gibs.earthdata.nasa.gov/colormaps/v1.3/AIRS_Methane_Volume_Mixing_Ratio.xml",
    "aod": "https://gibs.earthdata.nasa.gov/colormaps/v1.3/MERRA2_Aerosol_Optical_Depth_Analysis_Monthly.xml",
    "o3": "https://gibs.earthdata.nasa.gov/colormaps/v1.3/OMI_Ozone_DOAS_Total_Column.xml",
    "no2": "https://gibs.earthdata.nasa.gov/colormaps/v1.3/OMI_Nitrogen_Dioxide_Tropo_Column.xml",
    "co": "https://gibs.earthdata.nasa.gov/colormaps/v1.3/AIRS_Carbon_Monoxide_Volume_Mixing_Ratio.xml",
}

# Perceptually calibrated sub-range stretch & Gaussian contour smoothing across official NASA GIBS colormaps
GIBS_ENHANCE_CONFIG: dict[str, dict[str, Any]] = {
    "AIRS_L3_Carbon_Dioxide_IR_Monthly": {
        "cmap": "co2",
        "norm_min": 0.45,
        "norm_max": 0.99,
        "gamma": 1.0,
        "default_palette": "diverging_thermal",
        "alpha_min": 192,
        "alpha_max": 232,
        "smooth_z": 2,
        "smooth_sigma": 8.5,
    },
    "AIRS_L3_Methane_400hPa_Volume_Mixing_Ratio_Monthly_Day": {
        "cmap": "ch4",
        "norm_min": 0.62,
        "norm_max": 0.92,
        "gamma": 1.0,
        "default_palette": "gas_spectrum",
        "alpha_min": 192,
        "alpha_max": 232,
        "smooth_z": 2,
        "smooth_sigma": 6.0,
    },
    "MERRA2_Aerosol_Optical_Depth_Analysis_Monthly": {
        "cmap": "aod",
        "norm_min": 0.02,
        "norm_max": 0.55,
        "gamma": 0.42,
        "default_palette": "aerosol_plume",
        "alpha_min": 65,
        "alpha_max": 238,
        "smooth_z": 2,
        "smooth_sigma": 4.0,
    },
    "OMI_Ozone_DOAS_Total_Column": {
        "cmap": "o3",
        "norm_min": 0.25,
        "norm_max": 0.86,
        "gamma": 1.0,
        "default_palette": "ozone_uv",
        "alpha_min": 185,
        "alpha_max": 228,
        "smooth_z": 2,
        "smooth_sigma": 4.5,
    },
    "TROPOMI_L2_Nitrogen_Dioxide_Tropospheric_Column": {
        "cmap": "no2",
        "norm_min": 0.005,
        "norm_max": 0.42,
        "gamma": 0.35,
        "default_palette": "aerosol_plume",
        "alpha_min": 35,
        "alpha_max": 244,
        "smooth_z": None,
        "tile_sigma": 1.15,
    },
    "AIRS_L3_Carbon_Monoxide_500hPa_Volume_Mixing_Ratio_Monthly_Day": {
        "cmap": "co",
        "norm_min": 0.16,
        "norm_max": 0.42,
        "gamma": 0.85,
        "default_palette": "inferno_warm",
        "alpha_min": 192,
        "alpha_max": 234,
        "smooth_z": 2,
        "smooth_sigma": 6.0,
    },
}


_mosaic_cache: OrderedDict[tuple[str, str], tuple[np.ndarray, np.ndarray]] = OrderedDict()
_inflight_mosaics: dict[tuple[str, str], asyncio.Future[tuple[np.ndarray, np.ndarray]]] = {}
MOSAIC_CACHE_MAX = 10


async def _get_smoothed_gibs_mosaic(
    gibs_layer_id: str,
    resolved_date: str,
) -> tuple[np.ndarray, np.ndarray] | None:
    """
    Build or retrieve a seam-free 1024x1024 (z=2) EPSG:3857 scalar field smoothed with
    horizontally-wrapped normalized Gaussian filtering so coarse 1-2.5 deg grids render continuously.
    """
    cache_key = (gibs_layer_id, resolved_date)
    if cache_key in _mosaic_cache:
        _mosaic_cache.move_to_end(cache_key)
        return _mosaic_cache[cache_key]

    if cache_key in _inflight_mosaics:
        return await asyncio.shield(_inflight_mosaics[cache_key])

    cfg = GIBS_ENHANCE_CONFIG.get(gibs_layer_id)
    if cfg is None:
        return None
    norm_3d = _load_colormap_inverse_3d(str(cfg["cmap"]))
    if norm_3d is None:
        return None

    loop = asyncio.get_running_loop()
    fut: asyncio.Future[tuple[np.ndarray, np.ndarray]] = loop.create_future()
    _inflight_mosaics[cache_key] = fut

    try:
        coords = [(tx, ty) for ty in range(4) for tx in range(4)]
        tasks = [
            fetch_gibs_tile(gibs_layer_id, 2, tx, ty, requested_date=resolved_date)
            for tx, ty in coords
        ]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        # Retry any failed quadrant once so transient upstream timeouts don't punch rectangular holes
        retry_indices = [
            i for i, res in enumerate(results)
            if isinstance(res, BaseException) and not isinstance(res, FileNotFoundError)
        ]
        if retry_indices:
            retry_results = await asyncio.gather(
                *[
                    fetch_gibs_tile(
                        gibs_layer_id, 2, coords[i][0], coords[i][1], requested_date=resolved_date
                    )
                    for i in retry_indices
                ],
                return_exceptions=True,
            )
            results_list = list(results)
            for i, r in zip(retry_indices, retry_results):
                results_list[i] = r
            results = results_list

        norm_full = np.zeros((1024, 1024), dtype=np.float32)
        valid_full = np.zeros((1024, 1024), dtype=np.float32)

        idx = 0
        any_valid = False
        had_transient_failure = False
        for ty in range(4):
            for tx in range(4):
                res = results[idx]
                idx += 1
                if isinstance(res, BaseException):
                    if not isinstance(res, FileNotFoundError):
                        had_transient_failure = True
                    continue
                raw_bytes, _, _ = res
                arr = np.array(Image.open(io.BytesIO(raw_bytes)).convert("RGBA"))
                m = arr[..., 3] > 0
                if not np.any(m):
                    continue
                any_valid = True
                r0, r1 = ty * 256, (ty + 1) * 256
                c0, c1 = tx * 256, (tx + 1) * 256
                tile_norm = np.zeros((256, 256), dtype=np.float32)
                px = arr[m]
                tile_norm[m] = norm_3d[px[:, 0] >> 2, px[:, 1] >> 2, px[:, 2] >> 2]
                norm_full[r0:r1, c0:c1] = tile_norm
                valid_full[r0:r1, c0:c1] = (arr[..., 3].astype(np.float32) / 255.0)

        if not any_valid:
            out_pair = (norm_full, valid_full)
            if not fut.done():
                fut.set_result(out_pair)
            return out_pair

        sigma = float(cfg.get("smooth_sigma", 6.0))
        pad = 32
        norm_pad = np.concatenate([norm_full[:, -pad:], norm_full, norm_full[:, :pad]], axis=1)
        valid_pad = np.concatenate([valid_full[:, -pad:], valid_full, valid_full[:, :pad]], axis=1)
        num = gaussian_filter(norm_pad * valid_pad, sigma=sigma)
        den = gaussian_filter(valid_pad, sigma=sigma)
        smoothed = np.where(den > 0.06, num / np.maximum(den, 1e-6), 0.0)[:, pad:-pad].astype(np.float32)
        weights = np.clip(den[:, pad:-pad] * 1.35, 0.0, 1.0).astype(np.float32)
        # Preserve completely empty macro voids
        weights = np.where(den[:, pad:-pad] > 0.06, weights, 0.0).astype(np.float32)

        out_pair = (smoothed, weights)
        if not had_transient_failure:
            _mosaic_cache[cache_key] = out_pair
            if len(_mosaic_cache) > MOSAIC_CACHE_MAX:
                _mosaic_cache.popitem(last=False)
        if not fut.done():
            fut.set_result(out_pair)
        return out_pair
    except Exception as exc:
        if not fut.done():
            fut.set_exception(exc)
        raise
    finally:
        _inflight_mosaics.pop(cache_key, None)


def _colorize_normalized_tile(
    norm_raw: np.ndarray,
    weight_mask: np.ndarray,
    cfg: dict[str, Any],
    palette_id: str | None,
) -> bytes:
    denom = max(float(cfg["norm_max"]) - float(cfg["norm_min"]), 1e-4)
    t = np.clip((norm_raw - float(cfg["norm_min"])) / denom, 0.0, 1.0)
    gamma = float(cfg.get("gamma", 1.0))
    if abs(gamma - 1.0) > 1e-3:
        t = np.power(t, gamma)

    chosen_pal = palette_id if (palette_id and palette_id in PALETTES) else str(cfg["default_palette"])
    pal_lut = build_palette_lut(chosen_pal)
    pal_idx = np.clip(np.round(t * 255.0), 0, 255).astype(np.uint8)

    out = np.zeros((256, 256, 4), dtype=np.uint8)
    out[..., :3] = pal_lut[pal_idx]
    dyn_alpha = float(cfg["alpha_min"]) + t * (float(cfg["alpha_max"]) - float(cfg["alpha_min"]))
    out[..., 3] = np.clip(np.round(dyn_alpha * weight_mask), 0, 255).astype(np.uint8)

    buf = io.BytesIO()
    Image.fromarray(out, mode="RGBA").save(buf, format="PNG", compress_level=1)
    return buf.getvalue()


@lru_cache(maxsize=512)
def _render_smoothed_mosaic_tile_cached(
    gibs_layer_id: str,
    resolved_date: str,
    z: int,
    x: int,
    y: int,
    palette_id: str | None,
) -> bytes | None:
    mosaic = _mosaic_cache.get((gibs_layer_id, resolved_date))
    cfg = GIBS_ENHANCE_CONFIG.get(gibs_layer_id)
    if mosaic is None or cfg is None:
        return None
    norm_mosaic, weight_mosaic = mosaic

    n_tiles = float(2**z)
    px = np.arange(256, dtype=np.float64) + 0.5
    py = np.arange(256, dtype=np.float64) + 0.5
    u = (x + px / 256.0) / n_tiles
    v = (y + py / 256.0) / n_tiles
    col_f = u * 1024.0 - 0.5
    row_f = np.clip(v * 1024.0 - 0.5, 0.0, 1023.0)

    r0 = np.floor(row_f).astype(np.int32)
    r1 = np.minimum(r0 + 1, 1023)
    dr = (row_f - r0)[:, None]
    c0 = np.floor(col_f).astype(np.int32) % 1024
    c1 = (c0 + 1) % 1024
    dc = (col_f - np.floor(col_f))[None, :]

    w00 = (1.0 - dr) * (1.0 - dc)
    w01 = (1.0 - dr) * dc
    w10 = dr * (1.0 - dc)
    w11 = dr * dc

    norm_tile = (
        norm_mosaic[np.ix_(r0, c0)] * w00
        + norm_mosaic[np.ix_(r0, c1)] * w01
        + norm_mosaic[np.ix_(r1, c0)] * w10
        + norm_mosaic[np.ix_(r1, c1)] * w11
    )
    weight_tile = (
        weight_mosaic[np.ix_(r0, c0)] * w00
        + weight_mosaic[np.ix_(r0, c1)] * w01
        + weight_mosaic[np.ix_(r1, c0)] * w10
        + weight_mosaic[np.ix_(r1, c1)] * w11
    )
    return _colorize_normalized_tile(norm_tile, weight_tile, cfg, palette_id)


@lru_cache(maxsize=8)
def _load_colormap_inverse_3d(cmap_key: str) -> np.ndarray | None:
    """
    Download/read an official NASA GIBS v1.3 XML colormap and build a fast
    6-bit (64x64x64) RGB inverse lookup table mapping pixel RGB -> normalized [0..1] scale.
    """
    url = GIBS_COLORMAP_URLS.get(cmap_key)
    if not url:
        return None
    cm_path = get_settings().cache_dir / "colormaps" / f"{cmap_key}.xml"
    if not cm_path.exists():
        ok = download_file_if_missing(url, cm_path, timeout=25.0)
        if not ok:
            return None
    root = ET.fromstring(cm_path.read_text(encoding="utf-8", errors="replace"))
    rgb_entries: list[tuple[int, int, int]] = []
    for elem in root.findall(".//ColorMapEntry"):
        if elem.attrib.get("transparent") == "true":
            continue
        rgb_str = elem.attrib.get("rgb", "")
        if rgb_str:
            parts = rgb_str.split(",")
            if len(parts) == 3:
                rgb_entries.append((int(parts[0]), int(parts[1]), int(parts[2])))
    if len(rgb_entries) < 4:
        return None

    lut = np.array(rgb_entries, dtype=np.int32)
    levels = np.arange(64, dtype=np.int32) * 4 + 2
    grid = np.stack(np.meshgrid(levels, levels, levels, indexing="ij"), axis=-1).reshape(-1, 3)
    nearest_idx = np.empty(len(grid), dtype=np.int32)
    for start in range(0, len(grid), 16384):
        chunk = grid[start : start + 16384]
        diff = chunk[:, None, :] - lut[None, :, :]
        d2 = (diff * diff).sum(axis=2)
        nearest_idx[start : start + 16384] = d2.argmin(axis=1)
    return (nearest_idx.reshape(64, 64, 64).astype(np.float32)) / float(len(lut) - 1)


@lru_cache(maxsize=512)
def _remap_gibs_tile_cached(
    raw_bytes: bytes,
    gibs_layer_id: str,
    palette_id: str | None,
) -> bytes:
    cfg = GIBS_ENHANCE_CONFIG.get(gibs_layer_id)
    if cfg is None:
        return raw_bytes

    norm_3d = _load_colormap_inverse_3d(cfg["cmap"])
    if norm_3d is None:
        return raw_bytes

    img = Image.open(io.BytesIO(raw_bytes)).convert("RGBA")
    arr = np.array(img)
    alpha_mask = arr[..., 3] > 0
    if not np.any(alpha_mask):
        return raw_bytes

    px = arr[alpha_mask]
    norm_grid = np.zeros((arr.shape[0], arr.shape[1]), dtype=np.float32)
    norm_grid[alpha_mask] = norm_3d[px[:, 0] >> 2, px[:, 1] >> 2, px[:, 2] >> 2]
    weight_grid = arr[..., 3].astype(np.float32) / 255.0

    tile_sigma = float(cfg.get("tile_sigma", 0.0))
    if tile_sigma > 0.0:
        num = gaussian_filter(norm_grid * weight_grid, sigma=tile_sigma)
        den = gaussian_filter(weight_grid, sigma=tile_sigma)
        norm_grid = np.where(den > 0.05, num / np.maximum(den, 1e-6), 0.0)
        weight_grid = np.where(den > 0.05, np.clip(den * 1.25, 0.0, 1.0), 0.0)

    return _colorize_normalized_tile(norm_grid, weight_grid, cfg, palette_id)


async def fetch_enhanced_gibs_tile(
    gibs_layer_id: str,
    z: int,
    x: int,
    y: int,
    requested_date: str | None = None,
    palette_id: str | None = None,
) -> tuple[bytes, str, str]:
    cfg = GIBS_ENHANCE_CONFIG.get(gibs_layer_id)
    if cfg and cfg.get("smooth_z") == 2 and z >= 0:
        specs = load_gibs_capabilities()
        spec = specs.get(gibs_layer_id)
        if spec is not None and 0 <= z <= spec.max_zoom:
            resolved_date, _ = resolve_gibs_date(spec, requested_date)
            if (gibs_layer_id, resolved_date) not in _mosaic_cache:
                await _get_smoothed_gibs_mosaic(gibs_layer_id, resolved_date)
                _render_smoothed_mosaic_tile_cached.cache_clear()
            tile_bytes = _render_smoothed_mosaic_tile_cached(
                gibs_layer_id, resolved_date, z, x, y, palette_id
            )
            if tile_bytes is not None:
                return tile_bytes, "image/png", resolved_date

    raw_bytes, mime, resolved_date = await fetch_gibs_tile(
        gibs_layer_id=gibs_layer_id, z=z, x=x, y=y, requested_date=requested_date
    )
    if cfg is not None:
        enhanced = _remap_gibs_tile_cached(raw_bytes, gibs_layer_id, palette_id)
        return enhanced, "image/png", resolved_date
    return raw_bytes, mime, resolved_date
