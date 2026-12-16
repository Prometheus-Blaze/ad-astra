from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any
from pydantic import BaseModel, Field


class EpistemicType(str, Enum):
    OBSERVED = "OBSERVED"
    REANALYSED = "REANALYSED"
    MODELLED = "MODELLED"
    RECONSTRUCTED = "RECONSTRUCTED"
    ILLUSTRATIVE = "ILLUSTRATIVE"


class LayerStatus(str, Enum):
    AVAILABLE = "available"
    INTEGRATION_REQUIRED = "integration_required"
    DEGRADED = "degraded"


class LayerCategory(str, Enum):
    VEGETATION_LAND = "vegetation_and_land"
    ATMOSPHERE = "atmosphere"
    OCEANS_WATER = "oceans_and_water"
    CRYOSPHERE = "ice_and_cryosphere"
    GLOBAL_CLIMATE = "global_climate"


class LegendStop(BaseModel):
    value: float
    color: str
    label: str


class PaletteOption(BaseModel):
    id: str
    name: str
    colors: list[str]


class LayerMetadata(BaseModel):
    id: str
    name: str
    category: LayerCategory
    measurement: str
    units: str
    data_type: str  # continuous_raster | binary_mask | categorical_map | imagery_layer | vector_boundaries | heatmap
    epistemic_type: EpistemicType
    source: str
    product_version: str
    observation_start: str | None
    observation_end: str | None
    default_date: str | None
    temporal_resolution: str
    spatial_resolution: str
    coverage: str
    status: LayerStatus
    palette: list[str]
    available_palettes: list[PaletteOption] = []
    supports_palette_remap: bool = False
    supports_difference_map: bool = False
    supports_timeseries: bool = False
    min_value: float | None = None
    max_value: float | None = None
    legend_stops: list[LegendStop] = []
    default_opacity: float = 0.75
    provenance_id: str
    provenance_url: str
    methodology: str
    limitations: str
    quality_notes: str
    integration_requirement: str | None = None
    tile_url_template: str | None = None
    max_zoom: int = 8


class LayerAvailabilityResponse(BaseModel):
    layer_id: str
    status: LayerStatus
    temporal_resolution: str
    observation_start: str | None
    observation_end: str | None
    default_date: str | None
    cadence_days: int | None
    available_dates: list[str]
    notes: str | None = None


class TimeSeriesPoint(BaseModel):
    date: str
    value: float | None
    uncertainty_low: float | None = None
    uncertainty_high: float | None = None
    quality_flag: str | None = None


class TimeSeriesResponse(BaseModel):
    layer_id: str
    region_id: str | None = None
    lat: float | None = None
    lon: float | None = None
    variable: str
    units: str
    epistemic_type: EpistemicType
    source: str
    actual_observation_range: str
    methodology: str
    points: list[TimeSeriesPoint]


class ComparisonStatsResponse(BaseModel):
    layer_id: str
    date_a: str
    actual_date_a: str
    date_b: str
    actual_date_b: str
    units: str
    epistemic_type: EpistemicType
    supports_numerical_difference: bool
    mean_a: float | None = None
    mean_b: float | None = None
    absolute_change: float | None = None
    percent_change: float | None = None
    min_delta: float | None = None
    max_delta: float | None = None
    area_metric_label: str | None = None
    area_a_km2: float | None = None
    area_b_km2: float | None = None
    area_change_km2: float | None = None
    area_change_pct: float | None = None
    difference_tile_url_template: str | None = None
    notes: str


class RegionSummary(BaseModel):
    id: str
    name: str
    biome: str
    center_lat: float
    center_lon: float
    bbox: list[float]  # [west, south, east, north]
    area_km2: float
    description: str
    featured_layers: list[str]
    geojson: dict[str, Any]


class PaleoLayerSummary(BaseModel):
    id: str
    name: str
    variable: str
    units: str
    epistemic_type: EpistemicType
    methodology: str
    source: str
    value: float | None = None
    uncertainty: str | None = None
    available: bool = True
    notes: str


class PaleoPeriod(BaseModel):
    id: str
    name: str
    epoch: str
    age_label: str
    age_ka: float
    gplates_age_ma: float
    epistemic_type: EpistemicType
    global_temp_anomaly_c: float | None
    temp_uncertainty_c: str
    co2_ppm: float | None
    co2_uncertainty_ppm: str
    ch4_ppb: float | None
    ch4_uncertainty_ppb: str
    sea_level_m: float | None
    sea_level_uncertainty_m: str
    ice_sheet_coverage_pct: float | None
    continental_configuration: str
    summary: str
    scientific_evidence: list[str]
    citations: list[str]
    available_layers: list[PaleoLayerSummary]


class PaleoTimeseriesBundle(BaseModel):
    source: str
    study_urls: list[str]
    co2_record: list[dict[str, float]]
    ch4_record: list[dict[str, float]]
    temp_record: list[dict[str, float]]


class ScenarioCreateRequest(BaseModel):
    name: str = Field(default="Custom Mitigation Pathway", min_length=1, max_length=200)
    baseline_pathway: str = Field(default="ssp245", pattern="^(ssp119|ssp126|ssp245|ssp370|ssp585)$")
    start_year: int = Field(default=2025, ge=2020, le=2040)
    target_year: int = Field(default=2050, ge=2025, le=2090)
    end_year: int = Field(default=2100, ge=2050, le=2100)
    co2_reduction_pct: float = Field(default=50.0, ge=0.0, le=100.0)
    ch4_reduction_pct: float = Field(default=50.0, ge=0.0, le=100.0)
    n2o_reduction_pct: float = Field(default=20.0, ge=0.0, le=100.0)
    forest_restoration_pct: float = Field(default=50.0, ge=0.0, le=100.0)
    deforestation_reduction_pct: float = Field(default=50.0, ge=0.0, le=100.0)
    renewable_transition_pct: float = Field(default=50.0, ge=0.0, le=100.0)
    fossil_fuel_dependence_pct: float = Field(default=50.0, ge=0.0, le=100.0)
    ensemble_size: int = Field(default=75, ge=15, le=250)


class ScenarioStatusResponse(BaseModel):
    id: str
    name: str
    status: str
    baseline_pathway: str
    start_year: int
    target_year: int
    end_year: int
    parameters: dict[str, Any]
    created_at: datetime
    completed_at: datetime | None = None
    error_message: str | None = None
    results: dict[str, Any] | None = None


class ProvenanceRecord(BaseModel):
    id: str
    title: str
    provider: str
    product_version: str
    epistemic_type: EpistemicType
    units: str
    spatial_resolution: str
    temporal_resolution: str
    geographic_coverage: str
    methodology: str
    quality_flags: str
    limitations: str
    citation: str
    url: str


class DiscoveryCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    mode: str = Field(..., pattern="^(explore|time|future)$")
    notes: str = Field(default="", max_length=2000)
    state: dict[str, Any]


class DiscoveryResponse(BaseModel):
    id: str
    title: str
    mode: str
    notes: str
    state: dict[str, Any]
    created_at: datetime
