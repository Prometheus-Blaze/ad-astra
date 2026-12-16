from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    routes_discoveries,
    routes_health,
    routes_layers,
    routes_paleo,
    routes_provenance,
    routes_regions,
    routes_scenarios,
)
from app.config import get_settings
from app.db.session import init_db

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    logger.info("Terra Codex database initialized.")
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Scientifically grounded backend API for Terra Codex: Interactive Planetary Health Explorer. "
            "Serves NASA GIBS satellite layers, NASA GISS GISTEMP v4 & NOAA GPCP gridded NetCDFs, "
            "NOAA GML/NSIDC/NCEI observational & paleoclimate records, GPlates paleogeographic reconstructions, "
            "and calibrated FaIR v2.2.5 climate scenario modeling."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=[
            "X-Actual-Observation-Date",
            "X-Actual-Date-A",
            "X-Actual-Date-B",
            "X-Model-Approximation",
            "X-Global-Mean-Delta-T",
        ],
    )

    prefix = "/api/v1"
    app.include_router(routes_health.router, prefix=prefix)
    app.include_router(routes_layers.router, prefix=prefix)
    app.include_router(routes_paleo.router, prefix=prefix)
    app.include_router(routes_regions.router, prefix=prefix)
    app.include_router(routes_scenarios.router, prefix=prefix)
    app.include_router(routes_provenance.router, prefix=prefix)
    app.include_router(routes_discoveries.router, prefix=prefix)

    @app.get("/")
    def root():
        return {
            "name": settings.app_name,
            "version": settings.app_version,
            "docs_url": "/docs",
            "health_url": "/api/v1/health",
        }

    return app


app = create_app()
