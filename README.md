# Terra Codex — Interactive Planetary Health Explorer

**Terra Codex** is a full-stack interactive scientific atlas of Earth combining real multi-decadal satellite observations, gridded climate datasets, 800,000-year paleoclimate ice cores, plate-tectonic paleogeography, and a live **FaIR v2.2.5** reduced-complexity climate modelling engine wrapped around a **3D CesiumJS** globe.

---

## Core Capabilities

1. **Explore Earth (Modern Observational & Reanalysis Atlas)**
   - **Multi-Layer 3D CesiumJS Globe**: Combine multiple indicators simultaneously (e.g., *Vegetation Health NDVI*, *Polar Sea Ice Concentration*, *GISTEMP Surface Temperature Anomaly*, *GPCP Precipitation*, *Atmospheric CO₂ / CH₄*, *Ocean SST & Chlorophyll*) with independent **0–100% opacity sliders**, **z-order stacking**, and **dynamic scientific palette remapping**.
   - **Adaptive Time Machine**: Steps automatically at each primary dataset's real temporal cadence (`Daily`, `16-Day`, `Monthly`, `Annual`) while displaying every active layer's true snapped observation date independently.
   - **Click-on-Globe Telemetry & Charts**: Click any coordinate on Earth to extract local GISTEMP v4 temperature history, GPCP precipitation, NOAA GML greenhouse gas records, NSIDC sea-ice extent, or live ECMWF ERA5-Land reanalysis context via Apache ECharts.
   - **Before-and-After Date Comparison**: Hardware-accelerated Cesium split-screen slider AND numerical `Date B − Date A` raster difference maps with cosine-latitude area-weighted statistics and NSIDC sea-ice extent deltas (`km²` and `%`).

2. **Earth Through Time (Geological & Paleoclimate Reconstructions)**
   - **7 Reconstructed Epochs**: Mid-Holocene (`6 ka`), Last Glacial Maximum (`21 ka`), Last Interglacial (`125 ka`), Mid-Pliocene (`3.2 Ma`), Early Eocene (`52 Ma`), PETM (`56 Ma`), and Late Cretaceous (`90 Ma`).
   - **Plate-Tectonic Coastlines & Ice Overlays**: Renders real GPlates **PALEOMAP** continental coastline reconstructions on the 3D globe alongside LGM continental ice sheets and Mid-Holocene African Humid Period vegetation corridors.
   - **800,000-Year Ice Core Archive**: Interactive multi-axis ECharts viewer of real NOAA NCEI **EPICA Dome C** CO₂, CH₄, and Antarctic δD temperature records, with explicit proxy uncertainties and missing-proxy honesty beyond 800 kyr.

3. **Shape the Future (FaIR v2.2.5 Climate Scenario Laboratory)**
   - **Real Probabilistic Climate Engine**: Runs **FaIR v2.2.5** on the FastAPI backend using **75-member IPCC AR6 WG1 constrained ensemble parameter sets (`calibration v1.4.1`)** and official **RCMIP v5.1.0** SSP baselines (`SSP1-1.9`, `SSP1-2.6`, `SSP2-4.5`, `SSP3-7.0`, `SSP5-8.5`).
   - **Transparent Policy & Carbon Removal Levers**: Linear mitigation ramps from `start_year` to `target_year` for CO₂, CH₄, N₂O, deforestation, and fossil-aerosol co-emissions, plus a logistic canopy-maturation **Biophysical Forest Restoration CDR** curve (678 Mha sustainable upper bound, 210 GtCO₂ saturation ceiling, 15% permanence discount, zero double-counting).
   - **Uncertainty Plumes & Pattern-Scaled Globe**: Returns median + 5th/17th/83rd/95th percentile ensembles across temperature anomaly, CO₂/CH₄ concentrations, emissions, cumulative carbon, ERF, and restoration removal—plus a clearly labelled **Model-Informed Pattern-Scaled Warming** comparator (`Baseline Earth` vs `Scenario Earth`).

---

## Architecture

- **Frontend (`frontend/`)**: React 19, TypeScript, Vite, Tailwind CSS v4, CesiumJS, Apache ECharts, Framer Motion, Zustand.
- **Backend (`backend/`)**: Python 3.13, FastAPI, FaIR v2.2.5, Xarray, NetCDF4, Rasterio, Shapely, NumPy, SciPy, Pillow, SQLAlchemy (SQLite by default; configurable to PostgreSQL/PostGIS via `DATABASE_URL`), `earthengine-api`, `cdsapi`.
- **Scientific Data Cache (`backend/data/cache/`)**: Authoritative datasets bootstrapped reproducibly from NASA GIBS WMTS, NASA GISS GISTEMP v4, NOAA PSL GPCP v2.3, NOAA GML, NOAA/NSIDC v4.0, NOAA NCEI Paleoclimatology, GPlates Web Service, and OMS-NetZero/RCMIP.

---

## Local Setup & Running Commands

### 1. Environment Configuration
Copy `.env.example` to `.env` if you wish to customize ports, PostgreSQL/PostGIS (`DATABASE_URL`), or optional authenticated APIs (`GEE_SERVICE_ACCOUNT`, `GEE_PRIVATE_KEY_FILE`, `CDSAPI_KEY`, `NASA_EARTHDATA_TOKEN`):
```powershell
Copy-Item .env.example .env
```
> **Note:** Open datasets (NASA GIBS, GISTEMP v4, GPCP, NOAA GML, NSIDC, EPICA Dome C, Open-Meteo ERA5, GPlates, RCMIP/FaIR) run out-of-the-box with **zero credentials**. Optional Google Earth Engine and Copernicus CDS layers explicitly report `INTEGRATION_REQUIRED` until valid credentials are supplied—never falling back to fake data.

### 2. Backend Setup & Data Bootstrap
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m app.services.data_bootstrap
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Interactive FastAPI OpenAPI docs are available at `http://127.0.0.1:8000/docs`.

### 3. Frontend Setup & Run
In a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in a modern WebGL-capable browser.

---

## Running Tests

### Backend (`pytest`)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend (`tsc` + `vite build` + `vitest`)
```powershell
cd frontend
npm run build
npm run test
```

---

## Documentation Index
- [Scientific Methodology & Epistemic Standards](docs/SCIENTIFIC_METHODOLOGY.md)
- [Backend REST API Reference](docs/API_REFERENCE.md)
- [Known Limitations & Optional Credential Setup](docs/KNOWN_LIMITATIONS.md)
