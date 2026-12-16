from __future__ import annotations

import gzip
import logging
import shutil
import threading
import zlib
from pathlib import Path
import httpx

from app.config import IS_VERCEL, get_settings

logger = logging.getLogger(__name__)
_download_locks: dict[str, threading.Lock] = {}
_locks_guard = threading.Lock()


def _get_lock(key: str) -> threading.Lock:
    with _locks_guard:
        if key not in _download_locks:
            _download_locks[key] = threading.Lock()
        return _download_locks[key]


DATASETS: dict[str, dict[str, str]] = {
    "gibs_capabilities_3857.xml": {
        "url": "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml",
        "description": "NASA GIBS EPSG:3857 WMTS Capabilities Catalog",
    },
    "GLB.Ts+dSST.csv": {
        "url": "https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv",
        "description": "NASA GISS GISTEMP v4 Global Land-Ocean Temperature Index CSV",
    },
    "gistemp1200_GHCNv4_ERSSTv5.nc.gz": {
        "url": "https://data.giss.nasa.gov/pub/gistemp/gistemp1200_GHCNv4_ERSSTv5.nc.gz",
        "description": "NASA GISS GISTEMP v4 Gridded 2x2 Monthly Surface Temperature Anomaly NetCDF",
        "extract_to": "gistemp1200_GHCNv4_ERSSTv5.nc",
    },
    "gpcp_precip.mon.mean.nc": {
        "url": "https://downloads.psl.noaa.gov/Datasets/gpcp/precip.mon.mean.nc",
        "description": "NOAA PSL GPCP v2.3 Monthly Global Precipitation Analysis NetCDF (1979-present)",
    },
    "co2_mm_gl.csv": {
        "url": "https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_mm_gl.csv",
        "description": "NOAA GML Global Marine Surface CO2 Monthly Mean",
    },
    "co2_mm_mlo.csv": {
        "url": "https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_mm_mlo.csv",
        "description": "NOAA GML Mauna Loa CO2 Monthly Mean",
    },
    "ch4_mm_gl.csv": {
        "url": "https://gml.noaa.gov/webdata/ccgg/trends/ch4/ch4_mm_gl.csv",
        "description": "NOAA GML Global Marine Surface CH4 Monthly Mean",
    },
    "n2o_mm_gl.csv": {
        "url": "https://gml.noaa.gov/webdata/ccgg/trends/n2o/n2o_mm_gl.csv",
        "description": "NOAA GML Global Marine Surface N2O Monthly Mean",
    },
    "N_seaice_extent_daily_v4.0.csv": {
        "url": "https://noaadata.apps.nsidc.org/NOAA/G02135/north/daily/data/N_seaice_extent_daily_v4.0.csv",
        "description": "NOAA/NSIDC Arctic Daily Sea Ice Extent v4.0",
    },
    "S_seaice_extent_daily_v4.0.csv": {
        "url": "https://noaadata.apps.nsidc.org/NOAA/G02135/south/daily/data/S_seaice_extent_daily_v4.0.csv",
        "description": "NOAA/NSIDC Antarctic Daily Sea Ice Extent v4.0",
    },
    "edc3-composite-co2-2008-noaa.txt": {
        "url": "https://www.ncei.noaa.gov/pub/data/paleo/icecore/antarctica/epica_domec/edc3-composite-co2-2008-noaa.txt",
        "description": "NOAA NCEI EPICA Dome C / Vostok 800 kyr Composite CO2",
    },
    "edc-ch4-2008-noaa.txt": {
        "url": "https://www.ncei.noaa.gov/pub/data/paleo/icecore/antarctica/epica_domec/edc-ch4-2008-noaa.txt",
        "description": "NOAA NCEI EPICA Dome C 800 kyr CH4 Record",
    },
    "edc3deuttemp2007.txt": {
        "url": "https://www.ncei.noaa.gov/pub/data/paleo/icecore/antarctica/epica_domec/edc3deuttemp2007.txt",
        "description": "NOAA NCEI EPICA Dome C 800 kyr Deuterium & Temperature Reconstruction",
    },
    "calibrated_constrained_parameters_calibration1.4.1.csv": {
        "url": "https://raw.githubusercontent.com/OMS-NetZero/FAIR/master/examples/data/calibrated_constrained_ensemble/calibrated_constrained_parameters_calibration1.4.1.csv",
        "description": "FaIR v2 AR6 Calibrated Constrained Parameter Ensemble (v1.4.1)",
    },
    "species_configs_properties_calibration1.4.1.csv": {
        "url": "https://raw.githubusercontent.com/OMS-NetZero/FAIR/master/examples/data/calibrated_constrained_ensemble/species_configs_properties_calibration1.4.1.csv",
        "description": "FaIR v2 AR6 Species Configuration Properties (v1.4.1)",
    },
}


def download_file_if_missing(url: str, target_path: Path, timeout: float = 120.0) -> bool:
    if target_path.exists() and target_path.stat().st_size > 128:
        return True
    target_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = target_path.with_suffix(target_path.suffix + ".part")
    try:
        with httpx.Client(timeout=timeout, follow_redirects=True) as client:
            with client.stream("GET", url) as resp:
                resp.raise_for_status()
                with open(tmp_path, "wb") as fp:
                    for chunk in resp.iter_bytes(chunk_size=65536):
                        if chunk:
                            fp.write(chunk)
        tmp_path.replace(target_path)
        return True
    except Exception as exc:
        logger.warning("Failed to download %s -> %s: %s", url, target_path.name, exc)
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        return False


def _ensure_disk_headroom(cache: Path, exclude_names: set[str] | None = None, min_free_mb: float = 80.0) -> None:
    """Keep serverless /tmp healthy by evicting non-essential caches when disk headroom drops."""
    if not IS_VERCEL:
        return
    try:
        free_mb = shutil.disk_usage(cache).free / 1048576.0
        if free_mb >= min_free_mb:
            return
        exclude = exclude_names or set()
        for sub in ("tiles", "gplates"):
            d = cache / sub
            if d.exists():
                for p in d.rglob("*.png"):
                    p.unlink(missing_ok=True)
                for p in d.rglob("*.jpg"):
                    p.unlink(missing_ok=True)
        for nc in cache.glob("*.nc*"):
            if nc.name not in exclude:
                nc.unlink(missing_ok=True)
    except OSError:
        pass


def fetch_dataset_bytes_in_memory(filename: str, timeout: float = 120.0) -> bytes:
    """
    Download (and stream-gunzip if compressed) a dataset directly into RAM bytes
    so NetCDF grids never exhaust ephemeral /tmp storage on serverless deployments.
    """
    key = filename
    if filename not in DATASETS:
        for k, meta in DATASETS.items():
            if meta.get("extract_to") == filename:
                key = k
                break
    meta = DATASETS.get(key)
    if meta is None:
        raise FileNotFoundError(f"Unknown dataset '{filename}'")

    with _get_lock(key):
        with httpx.Client(timeout=timeout, follow_redirects=True) as client:
            resp = client.get(meta["url"])
            resp.raise_for_status()
            raw = resp.content
        if "extract_to" in meta:
            return gzip.decompress(raw)
        return raw


def ensure_dataset_file(filename: str, timeout: float = 120.0) -> Path:
    """
    Resolve a scientific dataset in cache_dir, fetching & stream-gunzipping on demand
    so ephemeral /tmp serverless environments (e.g. Vercel) avoid double disk usage.
    """
    cache = get_settings().cache_dir
    target = cache / filename
    if target.exists() and target.stat().st_size > 128:
        return target

    # Map extracted .nc name back to its compressed catalog key when needed
    key = filename
    if filename not in DATASETS:
        for k, meta in DATASETS.items():
            if meta.get("extract_to") == filename:
                key = k
                break

    meta = DATASETS.get(key)
    if meta is None:
        raise FileNotFoundError(f"Unknown dataset '{filename}' and file not in {cache}")

    with _get_lock(key):
        if target.exists() and target.stat().st_size > 128:
            return target

        _ensure_disk_headroom(cache, exclude_names={filename, key})

        if "extract_to" in meta:
            extracted_path = cache / meta["extract_to"]
            if extracted_path.exists() and extracted_path.stat().st_size >= 1024:
                return extracted_path
            extracted_path.parent.mkdir(parents=True, exist_ok=True)
            tmp_out = extracted_path.with_suffix(extracted_path.suffix + ".part")
            try:
                decomp = zlib.decompressobj(16 + zlib.MAX_WBITS)
                with httpx.Client(timeout=timeout, follow_redirects=True) as client:
                    with client.stream("GET", meta["url"]) as resp:
                        resp.raise_for_status()
                        with open(tmp_out, "wb") as fp:
                            for chunk in resp.iter_bytes(chunk_size=65536):
                                if chunk:
                                    fp.write(decomp.decompress(chunk))
                            tail = decomp.flush()
                            if tail:
                                fp.write(tail)
                tmp_out.replace(extracted_path)
                return extracted_path
            except Exception as exc:
                if tmp_out.exists():
                    tmp_out.unlink(missing_ok=True)
                raise FileNotFoundError(
                    f"Failed to stream-download/extract {meta['description']} from {meta['url']}: {exc}"
                ) from exc

        raw_target = cache / key
        ok = download_file_if_missing(meta["url"], raw_target, timeout=timeout)
        if not ok:
            raise FileNotFoundError(f"Failed to download {meta['description']} from {meta['url']}")
        return raw_target


def ensure_scientific_datasets(force: bool = False) -> dict[str, dict[str, str | bool]]:
    """Ensure all open authoritative scientific datasets are cached locally."""
    settings = get_settings()
    cache = settings.cache_dir
    status: dict[str, dict[str, str | bool]] = {}

    for fname, meta in DATASETS.items():
        target = cache / fname
        if force and target.exists():
            target.unlink(missing_ok=True)
        ok = download_file_if_missing(meta["url"], target)
        extracted_ok = True
        if ok and "extract_to" in meta:
            extracted_path = cache / meta["extract_to"]
            if force or not extracted_path.exists() or extracted_path.stat().st_size < 1024:
                try:
                    with gzip.open(target, "rb") as gz_in, open(extracted_path, "wb") as out_f:
                        shutil.copyfileobj(gz_in, out_f)
                except Exception as exc:
                    logger.warning("Failed to extract %s: %s", fname, exc)
                    extracted_ok = False
        status[fname] = {
            "ok": bool(ok and extracted_ok),
            "path": str(target),
            "description": meta["description"],
        }

    # Ensure paleogeographic GPlates coastlines cache directory exists & pre-fetch key epochs
    paleo_dir = cache / "gplates"
    paleo_dir.mkdir(parents=True, exist_ok=True)
    for age_ma in [0, 3.2, 52, 56, 90]:
        out_file = paleo_dir / f"coastlines_{age_ma}Ma.geojson"
        if not out_file.exists() or out_file.stat().st_size < 256:
            url = f"{settings.gplates_api_base}/reconstruct/coastlines/?time={age_ma}&model=PALEOMAP"
            download_file_if_missing(url, out_file, timeout=45.0)

    return status


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    res = ensure_scientific_datasets()
    for k, v in res.items():
        print(f"{k}: {'OK' if v['ok'] else 'MISSING'} -> {v['description']}")
