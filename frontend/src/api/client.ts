import type {
  ComparisonStatsResponse,
  GeoJsonFeatureCollection,
  IntegrationsOverview,
  LayerAvailabilityResponse,
  LayerMetadata,
  PaleoPeriod,
  PaleoTimeseriesBundle,
  ProvenanceRecord,
  RegionSummary,
  ScenarioCreatePayload,
  ScenarioResultsPayload,
  ScenarioRunRecord,
  TimeSeriesResponse,
} from "../types";

export const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) || "/api/v1";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch {
      // ignore non-json
    }
    throw new ApiError(res.status, detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getHealth: () => fetchJson<Record<string, unknown>>(`${API_BASE}/health`),

  getIntegrations: () =>
    fetchJson<IntegrationsOverview>(`${API_BASE}/integrations/status`),

  getLayers: () => fetchJson<LayerMetadata[]>(`${API_BASE}/layers`),

  getLayerAvailability: (layerId: string, signal?: AbortSignal) =>
    fetchJson<LayerAvailabilityResponse>(
      `${API_BASE}/layers/${encodeURIComponent(layerId)}/availability`,
      { signal }
    ),

  resolveLayerDate: (layerId: string, date: string, signal?: AbortSignal) =>
    fetchJson<{
      layer_id: string;
      requested_date: string;
      actual_date: string;
      is_exact: boolean;
    }>(
      `${API_BASE}/layers/${encodeURIComponent(layerId)}/resolve-date?date=${encodeURIComponent(date)}`,
      { signal }
    ),

  getLayerTimeseries: (
    layerId: string,
    opts: { lat?: number; lon?: number; regionId?: string; signal?: AbortSignal }
  ) => {
    const params = new URLSearchParams();
    if (opts.lat !== undefined) params.set("lat", opts.lat.toFixed(4));
    if (opts.lon !== undefined) params.set("lon", opts.lon.toFixed(4));
    if (opts.regionId) params.set("region_id", opts.regionId);
    return fetchJson<TimeSeriesResponse>(
      `${API_BASE}/layers/${encodeURIComponent(layerId)}/timeseries?${params.toString()}`,
      { signal: opts.signal }
    );
  },

  compareLayerDates: (
    layerId: string,
    dateA: string,
    dateB: string,
    regionId?: string,
    signal?: AbortSignal
  ) => {
    const params = new URLSearchParams({ date_a: dateA, date_b: dateB });
    if (regionId) params.set("region_id", regionId);
    return fetchJson<ComparisonStatsResponse>(
      `${API_BASE}/layers/${encodeURIComponent(layerId)}/compare?${params.toString()}`,
      { signal }
    );
  },

  getRegions: () => fetchJson<RegionSummary[]>(`${API_BASE}/regions`),

  getProvenance: (datasetId: string) =>
    fetchJson<ProvenanceRecord>(`${API_BASE}/provenance/${encodeURIComponent(datasetId)}`),

  getPaleoPeriods: () => fetchJson<PaleoPeriod[]>(`${API_BASE}/paleo/periods`),

  getPaleoCoastlines: (periodId: string, signal?: AbortSignal) =>
    fetchJson<GeoJsonFeatureCollection>(
      `${API_BASE}/paleo/periods/${encodeURIComponent(periodId)}/coastlines`,
      { signal }
    ),

  getPaleoOverlays: (periodId: string, signal?: AbortSignal) =>
    fetchJson<GeoJsonFeatureCollection>(
      `${API_BASE}/paleo/periods/${encodeURIComponent(periodId)}/overlays`,
      { signal }
    ),

  getPaleoTimeseries: () =>
    fetchJson<PaleoTimeseriesBundle>(`${API_BASE}/paleo/timeseries`),

  listBaselinePathways: () =>
    fetchJson<Array<{ id: string; label: string; description: string }>>(
      `${API_BASE}/scenarios/pathways`
    ),

  listScenarios: () => fetchJson<ScenarioRunRecord[]>(`${API_BASE}/scenarios`),

  createScenario: (payload: ScenarioCreatePayload, sync = false) =>
    fetchJson<ScenarioRunRecord>(`${API_BASE}/scenarios?sync=${sync}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  getScenarioStatus: (scenarioId: string) =>
    fetchJson<ScenarioRunRecord>(`${API_BASE}/scenarios/${encodeURIComponent(scenarioId)}`),

  getScenarioResults: (scenarioId: string) =>
    fetchJson<{
      id: string;
      name: string;
      status: string;
      parameters: ScenarioCreatePayload;
      results: ScenarioResultsPayload | null;
    }>(`${API_BASE}/scenarios/${encodeURIComponent(scenarioId)}/results`),

  saveDiscovery: (payload: {
    title: string;
    mode: "explore" | "time" | "future";
    notes: string;
    state: Record<string, unknown>;
  }) =>
    fetchJson<{ id: string; title: string; created_at: string }>(
      `${API_BASE}/discoveries`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    ),

  listDiscoveries: () =>
    fetchJson<
      Array<{
        id: string;
        title: string;
        mode: string;
        notes: string;
        state: Record<string, unknown>;
        created_at: string;
      }>
    >(`${API_BASE}/discoveries`),
};
