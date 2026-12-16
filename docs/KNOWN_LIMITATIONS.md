# Known Limitations & Optional Authenticated Setup

## Known Scientific & Technical Limitations

1. **NASA GIBS RGB Satellite Tiles vs. Raw Physical Granule Values**:
   - NASA GIBS WMTS serves pre-colormapped RGB PNG/JPEG satellite layers (`MODIS NDVI`, `MODIS LST`, `SMAP Soil Moisture`, `OCO-2 CO₂`, `AIRS CH₄`, `MODIS Chlorophyll-a`, `OPERA DSWx`, `GHRSST SST`).
   - Consequently, NASA GIBS layers support multi-date temporal scrubbing, opacity blending, layer ordering, and visual split-globe comparison, whereas **dynamic colormap re-mapping** and **numerical pixel subtraction (`Date B − Date A`)** are reserved strictly for backend numerical NetCDF layers (`GISTEMP v4` and `GPCP v2.3`).
   - When clicking a point on the globe for GIBS land/surface layers without raw HDF5 granule parsing, time-series charts query **ECMWF ERA5 / ERA5-Land** reanalysis via Open-Meteo and label the output explicitly as `REANALYSED` rather than pretending it is raw MODIS pixel reflectance.

2. **Authenticated Integrations (Never Fabricated)**:
   - **Google Earth Engine (`hansen_forest_loss_gee`)** and **Copernicus CDS (`era5_soil_water_cds`)** appear in the catalog as `INTEGRATION_REQUIRED` when credentials are absent in `.env`.
   - To enable Google Earth Engine:
     1. Create a Google Cloud Project with Earth Engine API enabled and a Service Account key JSON (or run `backend\.venv\Scripts\earthengine authenticate`).
     2. Set `GEE_SERVICE_ACCOUNT`, `GEE_PRIVATE_KEY_FILE`, and `GEE_PROJECT_ID` in `.env`.
   - To enable Copernicus CDS:
     1. Register at `https://cds.climate.copernicus.eu/` and obtain your API key.
     2. Set `CDSAPI_URL` and `CDSAPI_KEY` in `.env`.

3. **FaIR Reduced-Complexity Climate Model Scope**:
   - FaIR v2.2.5 is a 0-D global energy-balance and carbon-cycle emulator. It does not simulate 3D ocean circulation, regional monsoons, sea-level thermal expansion dynamics, or local precipitation shifts independently.
   - Any 3D globe rendering in **Shape the Future** uses empirical GISTEMP spatial warming patterns scaled by FaIR's global mean ΔT and is visibly flagged as a **Model-Informed Approximation**.

4. **Database & Queue Scaling**:
   - Default local execution uses SQLite (`backend/data/terra_codex.db`) and FastAPI `BackgroundTasks` so the entire platform starts without external Docker/Postgres/Redis daemons.
   - For multi-worker production deployment, point `DATABASE_URL` to a PostgreSQL/PostGIS instance and `REDIS_URL` to Redis in `.env`.
