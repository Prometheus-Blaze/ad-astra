from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from pydantic import BaseModel
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent
IS_VERCEL = bool(
    os.getenv("VERCEL")
    or os.getenv("VERCEL_ENV")
    or os.getenv("VERCEL_REGION")
    or os.getenv("AWS_LAMBDA_FUNCTION_NAME")
)

# Load .env if present (never hardcode secrets)
load_dotenv(PROJECT_ROOT / ".env")
load_dotenv(BASE_DIR / ".env")


class Settings(BaseModel):
    app_name: str = "Terra Codex — Planetary Health Explorer API"
    app_version: str = "1.0.0"
    app_env: str = os.getenv("APP_ENV", "development")
    backend_host: str = os.getenv("BACKEND_HOST", "127.0.0.1")
    backend_port: int = int(os.getenv("BACKEND_PORT", "8000"))
    cors_origins: list[str] = [
        o.strip()
        for o in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
        ).split(",")
        if o.strip()
    ]

    # Data & Database paths (ephemeral /tmp fallback on read-only Vercel serverless)
    data_dir: Path = (Path("/tmp/terra_codex") if IS_VERCEL else (BASE_DIR / "data"))
    cache_dir: Path = Path(
        os.getenv(
            "DATA_CACHE_DIR",
            "/tmp/terra_codex/cache" if IS_VERCEL else str(BASE_DIR / "data" / "cache"),
        )
    ).resolve()
    database_url: str = os.getenv(
        "DATABASE_URL",
        "sqlite:////tmp/terra_codex.db"
        if IS_VERCEL
        else f"sqlite:///{(BASE_DIR / 'data' / 'terra_codex.db').as_posix()}",
    )
    redis_url: str | None = os.getenv("REDIS_URL") or None

    # Open scientific API bases (no key required)
    nasa_gibs_wmts_base: str = os.getenv(
        "NASA_GIBS_WMTS_BASE", "https://gibs.earthdata.nasa.gov/wmts"
    )
    noaa_gml_base: str = os.getenv(
        "NOAA_GML_BASE", "https://gml.noaa.gov/webdata/ccgg/trends"
    )
    noaa_paleo_base: str = os.getenv(
        "NOAA_PALEO_BASE", "https://www.ncei.noaa.gov/pub/data/paleo"
    )
    gplates_api_base: str = os.getenv(
        "GPLATES_API_BASE", "https://gws.gplates.org"
    )
    open_meteo_archive_base: str = os.getenv(
        "OPEN_METEO_ARCHIVE_BASE", "https://archive-api.open-meteo.com/v1/archive"
    )

    # Optional authenticated providers (explicitly checked; never faked when absent)
    gee_service_account: str | None = os.getenv("GEE_SERVICE_ACCOUNT") or None
    gee_private_key_file: str | None = os.getenv("GEE_PRIVATE_KEY_FILE") or None
    gee_project_id: str | None = os.getenv("GEE_PROJECT_ID") or None
    cdsapi_url: str | None = os.getenv("CDSAPI_URL") or None
    cdsapi_key: str | None = os.getenv("CDSAPI_KEY") or None
    nasa_earthdata_token: str | None = os.getenv("NASA_EARTHDATA_TOKEN") or None


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    settings = Settings()
    try:
        settings.data_dir.mkdir(parents=True, exist_ok=True)
    except OSError:
        settings.data_dir = Path("/tmp/terra_codex")
        settings.data_dir.mkdir(parents=True, exist_ok=True)
    try:
        settings.cache_dir.mkdir(parents=True, exist_ok=True)
    except OSError:
        settings.cache_dir = Path("/tmp/terra_codex/cache")
        settings.cache_dir.mkdir(parents=True, exist_ok=True)
    return settings
