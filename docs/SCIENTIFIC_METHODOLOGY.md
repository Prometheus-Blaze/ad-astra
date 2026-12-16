# Scientific Methodology & Dataset Documentation

## 1. Epistemic Classification Standard
Terra Codex explicitly classifies every indicator, time series, and geological layer so observational certainty is never blurred:
- **`OBSERVED`**: Direct satellite radiometry, in-situ flask/observatory sampling, or blended instrument records (NASA GIBS MODIS/VIIRS/OCO-2/OMI/GHRSST, NASA GISS GISTEMP v4, NOAA GML, NOAA/NSIDC Sea Ice Index v4.0, NOAA GPCP v2.3).
- **`REANALYSED`**: Observational data assimilated into physical Earth-system models (NASA SMAP L4 soil moisture, NASA MERRA-2 Aerosol Optical Depth, ECMWF ERA5-Land coordinate histories).
- **`MODELLED`**: Forward or paleoclimate numerical simulations (FaIR v2.2.5 AR6-calibrated ensemble, DeepMIP/PlioMIP2 multi-model syntheses).
- **`RECONSTRUCTED`**: Empirical geological, isotopic, or ice-core proxy syntheses (EPICA Dome C ancient air & δD, GPlates Scotese PALEOMAP kinematic plates, Peltier ICE-6G_C ice-sheet extents).

---

## 2. Geospatial Raster & Index Calculations
- **NDVI (`ndvi_modis`)**: Normalized Difference Vegetation Index derived as $\text{NDVI} = \frac{\text{NIR} - \text{Red}}{\text{NIR} + \text{Red}}$. NASA GIBS delivers 16-day cloud-screened MODIS Terra L3 tiles; when Google Earth Engine credentials are configured, `integrations_service.compute_gee_ndvi_tile_url` computes custom Sentinel-2 `(B8 - B4) / (B8 + B4)` composites.
- **Quantitative NetCDF Tile Rendering (`raster_engine.py`)**:
  - Converts EPSG:3857 Web Mercator tile coordinates $(z, x, y)$ into 256×256 WGS84 pixel coordinates $(\phi, \lambda)$, performs longitude-wrapped bilinear interpolation with strict `NaN` masking over the underlying NetCDF grids (`GISTEMP v4` and `GPCP v2.3`), and applies continuous 256-stop RGBA scientific lookup tables (`diverging_thermal`, `inferno_warm`, `hydro_blues`, `viridis_earth`).
  - Changing palette or opacity never mutates underlying physical scalar values.
- **Before-and-After Area-Weighted Comparison**:
  - Computes cosine-latitude area-weighted spatial means: $\bar{x} = \frac{\sum w_{ij} x_{ij}}{\sum w_{ij}}$ where $w_{ij} = \max(0, \cos \phi_i)$ across global or regional bounding boxes, alongside physical difference raster tiles ($\Delta = \text{grid}_B - \text{grid}_A$).
  - Sea-ice comparisons query NOAA/NSIDC v4.0 daily hemisphere extent records (`10⁶ km²`) for exact area changes.

---

## 3. Paleoclimate & Paleogeography
- **EPICA Dome C 800 kyr Archive**: Parsed directly from NOAA NCEI World Data Service for Paleoclimatology (`edc3-composite-co2-2008-noaa.txt`, `edc-ch4-2008-noaa.txt`, `edc3deuttemp2007.txt`). Antarctic Dome C δD temperature anomalies are explicitly labelled as local Antarctic temperature (polar-amplified), distinct from Tierney et al. (2020) global mean surface temperature reconstructions.
- **Deep Time Plate Tectonics**: Fetches and caches Scotese **PALEOMAP** continental coastline GeoJSONs from `https://gws.gplates.org/reconstruct/coastlines/?time=<Ma>&model=PALEOMAP`. Proxies that cease beyond 800 kyr (such as direct CH₄ ice-core air inclusions) are explicitly marked unavailable rather than fabricated.

---

## 4. FaIR v2.2.5 Climate Modelling Pipeline
- **Engine**: `fair==2.2.5` (`FAIR(ch4_method="Thornhill2021")`) calibrated against **IPCC AR6 WG1 Constrained Ensemble (`calibration v1.4.1`, 841 members)** and driven by official **RCMIP v5.1.0** emissions, concentrations, and solar/volcanic radiative forcing.
- **Baseline & Mitigation Semantics**:
  - Reference pathways: `ssp119`, `ssp126`, `ssp245` (default), `ssp370`, `ssp585`.
  - Emissions reductions (`CO2 FFI`, `CH4`, `N2O`, gross positive `CO2 AFOLU` deforestation) ramp linearly from `0%` at `start_year` to the chosen target `%` at `target_year`, then hold constant relative to the baseline pathway through `end_year`.
  - Clean-energy transition scales co-emitted fossil combustion aerosols (`Sulfur`, `BC`, `NOx`, `CO`, `VOC`) at 75% proportionality, capturing real radiative forcing **aerosol unmasking** physics.
- **Biophysical Forest Restoration CDR (Zero Double-Counting)**:
  - Parameterized from Griscom et al. (2017) PNAS and Roe et al. (2021) Nature Climate Change (`A_max = 678 Mha`, peak gross uptake `4.8 GtCO₂/yr` at 100% effort, logistic canopy maturation midpoint `18 yr`, biophysical saturation ceiling `C_sat = 210 GtCO₂`, and explicit `15%` disturbance/wildfire permanence discount).
  - Kept strictly separate from baseline natural land sinks and subtracted solely from `CO2 AFOLU` after deforestation abatement.
- **Spatial Pattern Scaling Limitation**: FaIR is a 0-D global energy-balance and carbon-cycle model. Spatial globe projections in **Shape the Future** apply empirical GISTEMP spatial warming ratios multiplied by FaIR global mean $\Delta T$, explicitly labelled as a **Model-Informed Approximation** rather than a dynamical 3D GCM.
