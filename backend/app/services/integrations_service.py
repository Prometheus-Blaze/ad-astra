from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

from app.config import get_settings

logger = logging.getLogger(__name__)


def check_gee_status() -> dict[str, Any]:
    """Check whether Google Earth Engine credentials exist and initialize if present."""
    settings = get_settings()
    default_cred_path = Path.home() / ".config" / "earthengine" / "credentials"

    has_service_account = bool(
        settings.gee_service_account
        and settings.gee_private_key_file
        and Path(settings.gee_private_key_file).exists()
    )
    has_user_creds = default_cred_path.exists()

    if not has_service_account and not has_user_creds:
        return {
            "provider": "Google Earth Engine",
            "configured": False,
            "status": "integration_required",
            "message": (
                "Google Earth Engine credentials are not configured. "
                "Set GEE_SERVICE_ACCOUNT + GEE_PRIVATE_KEY_FILE in .env or run `earthengine authenticate`."
            ),
            "docs_url": "https://developers.google.com/earth-engine/guides/auth",
        }

    try:
        import ee

        if has_service_account:
            credentials = ee.ServiceAccountCredentials(
                settings.gee_service_account, settings.gee_private_key_file
            )
            ee.Initialize(credentials=credentials, project=settings.gee_project_id)
        else:
            ee.Initialize(project=settings.gee_project_id)
        return {
            "provider": "Google Earth Engine",
            "configured": True,
            "status": "available",
            "message": "Authenticated with Google Earth Engine Python API.",
            "docs_url": "https://developers.google.com/earth-engine/",
        }
    except Exception as exc:
        return {
            "provider": "Google Earth Engine",
            "configured": False,
            "status": "error",
            "message": f"GEE credentials found but initialization failed: {exc}",
            "docs_url": "https://developers.google.com/earth-engine/guides/auth",
        }


def check_cds_status() -> dict[str, Any]:
    settings = get_settings()
    cdsapirc = Path.home() / ".cdsapirc"
    configured = bool(settings.cdsapi_key or cdsapirc.exists())
    return {
        "provider": "Copernicus Climate Data Store (CDS)",
        "configured": configured,
        "status": "available" if configured else "integration_required",
        "message": (
            "CDS API key configured for ERA5 / CMIP6 batch retrieval."
            if configured
            else "CDSAPI_KEY not set. Register at cds.climate.copernicus.eu and configure CDSAPI_KEY in .env."
        ),
        "docs_url": "https://cds.climate.copernicus.eu/how-to-api",
    }


def check_earthdata_status() -> dict[str, Any]:
    settings = get_settings()
    configured = bool(settings.nasa_earthdata_token)
    return {
        "provider": "NASA Earthdata (Authenticated Granules)",
        "configured": configured,
        "status": "available" if configured else "optional_unconfigured",
        "message": (
            "NASA Earthdata bearer token configured."
            if configured
            else "NASA GIBS public WMTS tiles work without auth; NASA_EARTHDATA_TOKEN is optional for raw HDF5/NetCDF granule downloads."
        ),
        "docs_url": "https://www.earthdata.nasa.gov/",
    }


def get_integrations_overview() -> dict[str, Any]:
    return {
        "open_providers": [
            {
                "provider": "NASA GIBS WMTS",
                "configured": True,
                "status": "available",
                "message": "Time-enabled global satellite imagery & scientific tiles active.",
                "docs_url": "https://nasa-gibs.github.io/gibs-api-docs/",
            },
            {
                "provider": "NASA GISS GISTEMP v4 & NOAA PSL GPCP",
                "configured": True,
                "status": "available",
                "message": "Quantitative NetCDF gridded datasets active on backend.",
                "docs_url": "https://data.giss.nasa.gov/gistemp/",
            },
            {
                "provider": "NOAA GML / NSIDC / NCEI Paleoclimatology",
                "configured": True,
                "status": "available",
                "message": "In-situ atmospheric GHG, sea-ice extent, and 800kyr ice-core series active.",
                "docs_url": "https://gml.noaa.gov/ccgg/trends/",
            },
            {
                "provider": "Open-Meteo ERA5 Historical Archive",
                "configured": True,
                "status": "available",
                "message": "Live coordinate-level ERA5/ERA5-Land reanalysis queries active.",
                "docs_url": "https://open-meteo.com/en/docs/historical-weather-api",
            },
            {
                "provider": "GPlates PALEOMAP Web Service",
                "configured": True,
                "status": "available",
                "message": "Plate-tectonic continental coastline reconstructions active.",
                "docs_url": "https://gws.gplates.org/",
            },
        ],
        "authenticated_providers": [
            check_gee_status(),
            check_cds_status(),
            check_earthdata_status(),
        ],
    }


def compute_gee_ndvi_tile_url(start_date: str, end_date: str) -> dict[str, Any]:
    """
    Real Google Earth Engine connector computing NDVI = (NIR - Red) / (NIR + Red)
    on Sentinel-2 Harmonized SR (`COPERNICUS/S2_SR_HARMONIZED`, bands B8 and B4) or MODIS MOD13A1.
    Never returns fake tiles when unauthenticated.
    """
    status = check_gee_status()
    if not status["configured"]:
        return {
            "ok": False,
            "status": status["status"],
            "message": status["message"],
            "formula": "NDVI = (B8_NIR - B4_Red) / (B8_NIR + B4_Red)",
        }

    import ee

    s2 = (
        ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
        .filterDate(start_date, end_date)
        .filter(ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", 20))
        .median()
    )
    ndvi = s2.normalizedDifference(["B8", "B4"]).rename("NDVI")
    vis = {"min": -0.1, "max": 0.85, "palette": ["#8c510a", "#f6e8c3", "#a1d99b", "#31a354", "#006837"]}
    map_id = ndvi.getMapId(vis)
    return {
        "ok": True,
        "status": "available",
        "tile_url": map_id["tile_fetcher"].url_format,
        "formula": "NDVI = (B8_NIR - B4_Red) / (B8_NIR + B4_Red)",
    }
