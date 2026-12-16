from __future__ import annotations

from datetime import datetime, timezone
from fastapi import APIRouter
from sqlalchemy import text

from app.config import get_settings
from app.db.session import engine
from app.services.gibs_service import load_gibs_capabilities
from app.services.integrations_service import get_integrations_overview

router = APIRouter(tags=["Health & Integrations"])


@router.get("/health")
def health_check():
    settings = get_settings()
    db_ok = False
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            db_ok = True
    except Exception:
        db_ok = False

    gibs_count = len(load_gibs_capabilities())
    gistemp_ok = (settings.cache_dir / "gistemp1200_GHCNv4_ERSSTv5.nc").exists()
    gpcp_ok = (settings.cache_dir / "gpcp_precip.mon.mean.nc").exists()
    fair_ok = (settings.cache_dir / "calibrated_constrained_parameters_calibration1.4.1.csv").exists()
    epica_ok = (settings.cache_dir / "edc3-composite-co2-2008-noaa.txt").exists()

    return {
        "status": "healthy" if (db_ok and gistemp_ok and fair_ok) else "degraded",
        "service": settings.app_name,
        "version": settings.app_version,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "dependencies": {
            "database": {"ok": db_ok, "backend": "sqlite" if settings.database_url.startswith("sqlite") else "postgresql"},
            "nasa_gibs_catalog": {"ok": gibs_count > 0, "layers_indexed": gibs_count},
            "gistemp_v4_netcdf": {"ok": gistemp_ok},
            "gpcp_v23_netcdf": {"ok": gpcp_ok},
            "fair_ar6_ensemble": {"ok": fair_ok},
            "epica_icecore_archive": {"ok": epica_ok},
        },
    }


@router.get("/integrations/status")
def integrations_status():
    return get_integrations_overview()
