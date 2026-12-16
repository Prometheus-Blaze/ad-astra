# Implementation Plan: Terra Codex — Interactive Planetary Health Explorer

## Overview
Build a full-stack scientific planetary atlas ("Terra Codex") combining a Python/FastAPI geospatial & climate-modelling backend (NASA GIBS, NOAA GML/GISS/NSIDC/NCEI, Open-Meteo ERA5, GPlates PALEOMAP, FaIR v2.2.5 climate model, Google Earth Engine / CDS integration connectors) with an illustrated natural-history React + TypeScript + CesiumJS + ECharts + Framer Motion frontend.

## Task List

### Phase 1: Foundation & Scientific Data Bootstrap
- [x] Inspect workspace and install compatible Python + Node toolchains
- [x] Bootstrap real scientific datasets into backend (`data_bootstrap.py`)
- [x] Implement database models & repositories (SQLite default, PostGIS/Postgres configurable) and FastAPI core app

### Phase 2: Geospatial Engine & Explore Earth API
- [x] Implement comprehensive 5-category Layer Registry + metadata/epistemic classification + GEE/CDS/Earthdata credential checks
- [x] Implement live raster tile engine (NASA GIBS WMTS proxy + Xarray/NumPy/PIL quantitative NetCDF tile & difference-tile renderer + dynamic colormaps)
- [x] Implement point/region time-series extraction (gridded NetCDF + Open-Meteo ERA5 live historical API + NOAA GML/NSIDC records) and before/after comparison statistics

### Phase 3: Paleoclimate & Geological Time API
- [x] Implement geological periods registry (Mid-Holocene, LGM, Last Interglacial, Mid-Pliocene, Early Eocene, PETM, Late Cretaceous) with verified proxy & model metadata
- [x] Integrate GPlates PALEOMAP continental reconstructions + NOAA NCEI 800kyr EPICA ice core records & deep-time proxy curves

### Phase 4: FaIR v2 Climate Scenario Laboratory API
- [x] Implement FaIR v2.2.5 calibrated ensemble pipeline with SSP baseline pathways, linear emissions reduction ramps, and biophysical forest restoration carbon removal model
- [x] Implement async scenario execution, uncertainty intervals, scenario persistence/comparison, and clearly labelled pattern-scaled spatial warming approximation tiles

### Phase 5: Frontend Application (Terra Codex)
- [x] Scaffold Vite + React + TypeScript + Tailwind + CesiumJS + ECharts + Framer Motion + Zustand store
- [x] Build Landing Experience & seamless transition into persistent 3D CesiumJS Globe
- [x] Build Explore Earth workspace (collapsible 5-category Indicator Explorer, multi-layer opacity/order/palette controls, adaptive Time Machine, ECharts time-series & Before/After Globe Comparison)
- [x] Build Earth Through Time workspace (paleogeographic coastlines on globe, geological period timeline, proxy dossier & 800kyr ice core charts)
- [x] Build Shape the Future Laboratory (interactive scenario controls, real FaIR execution, multi-chart uncertainty suite, Baseline vs Scenario comparison & spatial pattern-scaled globe view)

### Phase 6: Testing, Documentation & End-to-End Verification
- [x] Write & run comprehensive backend pytest suite (22 tests covering catalog, tiles, time-series, comparison, paleo, FaIR baseline/scenario/uncertainty, provenance)
- [x] Write & run frontend Vitest + TypeScript/Vite production build checks
- [ ] Live headless/interactive Chrome DevTools browser walkthrough (awaiting user approval on Chrome's "Allow remote debugging?" dialog)
- [x] Write README, API docs, dataset/scientific methodology docs, and known limitations
