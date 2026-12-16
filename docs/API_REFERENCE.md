# Backend REST API Reference

Base prefix: `/api/v1` (Interactive Swagger UI at `GET /docs`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/health` | Service health & local dataset cache readiness |
| `GET` | `/api/v1/integrations/status` | Live status of open providers & GEE/CDS/Earthdata credential checks |
| `GET` | `/api/v1/layers` | Full 5-category environmental indicator registry (`?category=`, `?q=`) |
| `GET` | `/api/v1/layers/{layer_id}` | Complete metadata, legend stops, units, and limitations for a layer |
| `GET` | `/api/v1/layers/{layer_id}/availability` | Real observation cadence and available dates for the layer |
| `GET` | `/api/v1/layers/{layer_id}/resolve-date` | Snaps any `YYYY-MM-DD` to the nearest valid observation date |
| `GET` | `/api/v1/layers/{layer_id}/tiles/{z}/{x}/{y}` | Serves raster PNG/JPEG tiles (`?date=`, `?palette=`) with `X-Actual-Observation-Date` header |
| `GET` | `/api/v1/layers/{layer_id}/diff-tiles/{z}/{x}/{y}` | Serves numerical `Date B − Date A` difference raster PNG tiles |
| `GET` | `/api/v1/layers/{layer_id}/compare` | Returns cosine-weighted spatial deltas, % change, and NSIDC extent stats |
| `GET` | `/api/v1/layers/{layer_id}/timeseries` | Extracts real NetCDF, NOAA GML, NSIDC, or ERA5 coordinate time series |
| `GET` | `/api/v1/regions` | Curated biomes & expedition regions with GeoJSON boundaries |
| `GET` | `/api/v1/paleo/periods` | 7 geological periods (`6 ka` to `90 Ma`) with proxy uncertainties |
| `GET` | `/api/v1/paleo/layers` | Variable-specific historical proxy/model layer inventory |
| `GET` | `/api/v1/paleo/periods/{period_id}/coastlines` | GPlates PALEOMAP continental coastline GeoJSON |
| `GET` | `/api/v1/paleo/periods/{period_id}/overlays` | Reconstructed LGM ice-sheet / Mid-Holocene biome GeoJSON polygons |
| `GET` | `/api/v1/paleo/timeseries` | NOAA NCEI EPICA Dome C 800 kyr CO₂, CH₄, and δD temperature records |
| `GET` | `/api/v1/scenarios/pathways` | Available RCMIP baseline pathways (`ssp119`..`ssp585`) |
| `POST` | `/api/v1/scenarios` | Launches calibrated FaIR v2.2.5 ensemble job (`?sync=true` optional) |
| `GET` | `/api/v1/scenarios/{scenario_id}` | Polls scenario execution status and parameters |
| `GET` | `/api/v1/scenarios/{scenario_id}/results` | Retrieves annual time series, uncertainty quantiles, and restoration CDR |
| `GET` | `/api/v1/scenarios/{scenario_id}/spatial-tiles/{target}/{z}/{x}/{y}` | Pattern-scaled approximation tiles for `baseline` or `scenario` at `?year=` |
| `GET` | `/api/v1/provenance/{dataset_id}` | Full dataset citation, version, quality flags, and limitations |
| `GET/POST` | `/api/v1/discoveries` | List and persist bookmarked planetary views |
