export type ExplorationMode = "landing" | "explore" | "time" | "future";

export type EpistemicType =
  | "OBSERVED"
  | "REANALYSED"
  | "MODELLED"
  | "RECONSTRUCTED"
  | "ILLUSTRATIVE";

export type LayerStatus = "available" | "integration_required" | "degraded";

export type LayerCategory =
  | "vegetation_and_land"
  | "atmosphere"
  | "oceans_and_water"
  | "ice_and_cryosphere"
  | "global_climate";

export interface LegendStop {
  value: number;
  color: string;
  label: string;
}

export interface PaletteOption {
  id: string;
  name: string;
  colors: string[];
}

export interface LayerMetadata {
  id: string;
  name: string;
  category: LayerCategory;
  measurement: string;
  units: string;
  data_type: string;
  epistemic_type: EpistemicType;
  source: string;
  product_version: string;
  observation_start: string | null;
  observation_end: string | null;
  default_date: string | null;
  temporal_resolution: string;
  spatial_resolution: string;
  coverage: string;
  status: LayerStatus;
  palette: string[];
  available_palettes: PaletteOption[];
  supports_palette_remap: boolean;
  supports_difference_map: boolean;
  supports_timeseries?: boolean;
  min_value: number | null;
  max_value: number | null;
  legend_stops: LegendStop[];
  default_opacity: number;
  provenance_id: string;
  provenance_url: string;
  methodology: string;
  limitations: string;
  quality_notes: string;
  integration_requirement: string | null;
  tile_url_template: string | null;
  max_zoom: number;
}

export interface ActiveLayerConfig {
  layerId: string;
  enabled: boolean;
  opacity: number; // 0..1
  paletteId: string | null;
  order: number;
  actualObservationDate?: string | null;
}

export interface LayerAvailabilityResponse {
  layer_id: string;
  status: LayerStatus;
  temporal_resolution: string;
  observation_start: string | null;
  observation_end: string | null;
  default_date: string | null;
  cadence_days: number | null;
  available_dates: string[];
  notes: string | null;
}

export interface TimeSeriesPoint {
  date: string;
  value: number | null;
  uncertainty_low?: number | null;
  uncertainty_high?: number | null;
  quality_flag?: string | null;
}

export interface TimeSeriesResponse {
  layer_id: string;
  region_id?: string | null;
  lat?: number | null;
  lon?: number | null;
  variable: string;
  units: string;
  epistemic_type: EpistemicType;
  source: string;
  actual_observation_range: string;
  methodology: string;
  points: TimeSeriesPoint[];
}

export interface ComparisonStatsResponse {
  layer_id: string;
  date_a: string;
  actual_date_a: string;
  date_b: string;
  actual_date_b: string;
  units: string;
  epistemic_type: EpistemicType;
  supports_numerical_difference: boolean;
  mean_a: number | null;
  mean_b: number | null;
  absolute_change: number | null;
  percent_change: number | null;
  min_delta: number | null;
  max_delta: number | null;
  area_metric_label?: string | null;
  area_a_km2?: number | null;
  area_b_km2?: number | null;
  area_change_km2?: number | null;
  area_change_pct?: number | null;
  difference_tile_url_template?: string | null;
  notes: string;
}

export interface GeoJsonFeature {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry: {
    type: string;
    coordinates: unknown;
  };
}

export interface GeoJsonFeatureCollection {
  type: "FeatureCollection";
  features: GeoJsonFeature[];
}

export interface RegionSummary {
  id: string;
  name: string;
  biome: string;
  center_lat: number;
  center_lon: number;
  bbox: number[];
  area_km2: number;
  description: string;
  featured_layers: string[];
  geojson: GeoJsonFeature;
}

export interface PaleoLayerSummary {
  id: string;
  name: string;
  variable: string;
  units: string;
  epistemic_type: EpistemicType;
  methodology: string;
  source: string;
  value: number | null;
  uncertainty: string | null;
  available: boolean;
  notes: string;
}

export interface PaleoPeriod {
  id: string;
  name: string;
  epoch: string;
  age_label: string;
  age_ka: number;
  gplates_age_ma: number;
  epistemic_type: EpistemicType;
  global_temp_anomaly_c: number | null;
  temp_uncertainty_c: string;
  co2_ppm: number | null;
  co2_uncertainty_ppm: string;
  ch4_ppb: number | null;
  ch4_uncertainty_ppb: string;
  sea_level_m: number | null;
  sea_level_uncertainty_m: string;
  ice_sheet_coverage_pct: number | null;
  continental_configuration: string;
  summary: string;
  scientific_evidence: string[];
  citations: string[];
  available_layers: PaleoLayerSummary[];
}

export interface PaleoTimeseriesBundle {
  source: string;
  study_urls: string[];
  co2_record: Array<{ age_ka: number; value: number }>;
  ch4_record: Array<{ age_ka: number; value: number; uncertainty?: number }>;
  temp_record: Array<{ age_ka: number; value: number }>;
}

export interface ScenarioCreatePayload {
  name: string;
  baseline_pathway: string;
  start_year: number;
  target_year: number;
  end_year: number;
  co2_reduction_pct: number;
  ch4_reduction_pct: number;
  n2o_reduction_pct: number;
  forest_restoration_pct: number;
  deforestation_reduction_pct: number;
  renewable_transition_pct: number;
  fossil_fuel_dependence_pct: number;
  ensemble_size: number;
}

export interface QuantileBand {
  p05: number[];
  p17: number[];
  median: number[];
  p83: number[];
  p95: number[];
}

export interface ScenarioResultsPayload {
  model: string;
  calibration: string;
  ensemble_members: number;
  baseline_pathway: { id: string; label: string; description: string };
  assumptions: Record<string, unknown>;
  years_timebounds: number[];
  years_timepoints: number[];
  units: Record<string, string>;
  summary: {
    baseline_2050_temp_c: number | null;
    scenario_2050_temp_c: number | null;
    baseline_end_temp_c: number;
    baseline_end_temp_p05: number;
    baseline_end_temp_p95: number;
    scenario_end_temp_c: number;
    scenario_end_temp_p05: number;
    scenario_end_temp_p95: number;
    avoided_warming_end_c: number;
    baseline_end_co2_ppm: number;
    scenario_end_co2_ppm: number;
    cumulative_restoration_cdr_gtco2: number;
    peak_annual_restoration_gtco2_yr: number;
  };
  series: {
    temperature_anomaly: {
      baseline: QuantileBand;
      scenario: QuantileBand;
      delta: QuantileBand;
    };
    co2_concentration: {
      baseline: QuantileBand;
      scenario: QuantileBand;
    };
    ch4_concentration: {
      baseline: QuantileBand;
      scenario: QuantileBand;
    };
    effective_radiative_forcing: {
      baseline: QuantileBand;
      scenario: QuantileBand;
    };
    emissions: {
      co2_total_baseline: number[];
      co2_total_scenario: number[];
      co2_ffi_baseline: number[];
      co2_ffi_scenario: number[];
      co2_afolu_baseline: number[];
      co2_afolu_scenario: number[];
      ch4_baseline: number[];
      ch4_scenario: number[];
    };
    cumulative_co2: {
      baseline: number[];
      scenario: number[];
    };
    forest_restoration: {
      annual_removal_gtco2_yr: number[];
      cumulative_removal_gtco2: number[];
    };
    carbon_cycle_response: {
      airborne_co2_gtco2_baseline: number[];
      airborne_co2_gtco2_scenario: number[];
      cumulative_sink_gtco2_baseline: number[];
      cumulative_sink_gtco2_scenario: number[];
    };
  };
}

export interface ScenarioRunRecord {
  id: string;
  name: string;
  status: string;
  baseline_pathway: string;
  start_year: number;
  target_year: number;
  end_year: number;
  parameters: ScenarioCreatePayload;
  created_at: string;
  completed_at?: string | null;
  error_message?: string | null;
  results?: ScenarioResultsPayload | null;
}

export interface ProvenanceRecord {
  id: string;
  title: string;
  provider: string;
  product_version: string;
  epistemic_type: EpistemicType;
  units: string;
  spatial_resolution: string;
  temporal_resolution: string;
  geographic_coverage: string;
  methodology: string;
  quality_flags: string;
  limitations: string;
  citation: string;
  url: string;
}

export interface IntegrationsOverview {
  open_providers: Array<{
    provider: string;
    configured: boolean;
    status: string;
    message: string;
    docs_url: string;
  }>;
  authenticated_providers: Array<{
    provider: string;
    configured: boolean;
    status: string;
    message: string;
    docs_url: string;
  }>;
}
