import { create } from "zustand";
import { api } from "../api/client";
import type {
  ActiveLayerConfig,
  ComparisonStatsResponse,
  ExplorationMode,
  IntegrationsOverview,
  LayerAvailabilityResponse,
  LayerCategory,
  LayerMetadata,
  PaleoPeriod,
  PaleoTimeseriesBundle,
  RegionSummary,
  ScenarioCreatePayload,
  ScenarioResultsPayload,
  ScenarioRunRecord,
  TimeSeriesResponse,
} from "../types";

export interface SavedScenarioItem {
  id: string;
  name: string;
  parameters: ScenarioCreatePayload;
  results: ScenarioResultsPayload;
}

interface AtlasState {
  // Navigation & layout
  mode: ExplorationMode;
  audienceMode: "simple" | "technical";
  explorerOpen: boolean;
  inspectorOpen: boolean;
  provenanceModalDatasetId: string | null;
  integrationsOpen: boolean;
  aboutOpen: boolean;

  // Catalog & Global Metadata
  catalog: LayerMetadata[];
  catalogLoading: boolean;
  catalogError: string | null;
  selectedCategory: LayerCategory | "all";
  layerSearch: string;
  regions: RegionSummary[];
  selectedRegionId: string;
  integrations: IntegrationsOverview | null;

  // Multi-layer globe state
  activeLayers: ActiveLayerConfig[];
  focusedLayerId: string;
  availabilityCache: Record<string, LayerAvailabilityResponse>;

  // Timeline state
  selectedDate: string;
  isPlaying: boolean;
  playbackSpeed: number; // 0.5, 1, 2, 4

  // Clicked point / active telemetry chart
  selectedPoint: { lat: number; lon: number } | null;
  timeseries: TimeSeriesResponse | null;
  timeseriesLoading: boolean;
  timeseriesError: string | null;

  // Comparison mode
  comparisonMode: boolean;
  comparisonDateA: string;
  comparisonDateB: string;
  comparisonViewMode: "split" | "diff";
  comparisonSplitRatio: number; // 0..1
  comparisonStats: ComparisonStatsResponse | null;
  comparisonLoading: boolean;

  // Geological time state
  paleoPeriods: PaleoPeriod[];
  selectedPaleoPeriodId: string;
  showPaleoCoastlines: boolean;
  showPaleoOverlays: boolean;
  paleoTimeseries: PaleoTimeseriesBundle | null;
  paleoLoading: boolean;

  // Future climate laboratory (FaIR)
  scenarioDraft: ScenarioCreatePayload;
  scenarioRunning: boolean;
  scenarioError: string | null;
  activeScenarioId: string | null;
  activeScenarioResults: ScenarioResultsPayload | null;
  savedScenarios: SavedScenarioItem[];
  futureGlobeTarget: "scenario" | "baseline" | "split";
  futureGlobeYear: number;

  // Actions
  setMode: (mode: ExplorationMode) => void;
  setAudienceMode: (audience: "simple" | "technical") => void;
  setExplorerOpen: (open: boolean) => void;
  setInspectorOpen: (open: boolean) => void;
  openProvenanceModal: (datasetId: string | null) => void;
  setIntegrationsOpen: (open: boolean) => void;
  setAboutOpen: (open: boolean) => void;
  setSelectedCategory: (cat: LayerCategory | "all") => void;
  setLayerSearch: (q: string) => void;
  setSelectedRegionId: (id: string) => void;

  bootstrapData: () => Promise<void>;
  toggleLayer: (layerId: string) => void;
  setFocusedLayer: (layerId: string) => void;
  setLayerOpacity: (layerId: string, opacity: number) => void;
  setLayerPalette: (layerId: string, paletteId: string) => void;
  moveLayerOrder: (layerId: string, direction: "up" | "down") => void;
  resetLayersToDefault: () => void;

  setSelectedDate: (date: string) => void;
  stepTimeline: (direction: -1 | 1) => void;
  setIsPlaying: (playing: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;
  ensureAvailability: (layerId: string) => Promise<LayerAvailabilityResponse | null>;
  syncActualDatesForLayers: () => Promise<void>;

  setSelectedPoint: (pt: { lat: number; lon: number } | null) => void;
  fetchTimeseries: (layerId: string, lat?: number, lon?: number, regionId?: string) => Promise<void>;

  setComparisonMode: (enabled: boolean) => void;
  setComparisonDates: (dateA: string, dateB: string) => void;
  setComparisonViewMode: (mode: "split" | "diff") => void;
  setComparisonSplitRatio: (ratio: number) => void;
  runComparison: () => Promise<void>;

  setSelectedPaleoPeriod: (periodId: string) => void;
  setShowPaleoCoastlines: (show: boolean) => void;
  setShowPaleoOverlays: (show: boolean) => void;

  updateScenarioDraft: (patch: Partial<ScenarioCreatePayload>) => void;
  executeScenario: () => Promise<void>;
  setFutureGlobeTarget: (target: "scenario" | "baseline" | "split") => void;
  setFutureGlobeYear: (year: number) => void;
  selectSavedScenario: (id: string) => void;
}

const DEFAULT_ACTIVE_LAYERS: ActiveLayerConfig[] = [
  {
    layerId: "gistemp_surface_temp_anomaly",
    enabled: true,
    opacity: 0.68,
    paletteId: "diverging_thermal",
    order: 0,
    actualObservationDate: "2024-07-01",
  },
];

const DEFAULT_SCENARIO_DRAFT: ScenarioCreatePayload = {
  name: "Balanced Mitigation & Restoration (50/50/50)",
  baseline_pathway: "ssp245",
  start_year: 2025,
  target_year: 2050,
  end_year: 2100,
  co2_reduction_pct: 50,
  ch4_reduction_pct: 50,
  n2o_reduction_pct: 20,
  forest_restoration_pct: 50,
  deforestation_reduction_pct: 50,
  renewable_transition_pct: 50,
  fossil_fuel_dependence_pct: 50,
  ensemble_size: 75,
};

let tsAbortController: AbortController | null = null;
let cmpAbortController: AbortController | null = null;

export const useAtlasStore = create<AtlasState>((set, get) => ({
  mode: "landing",
  audienceMode: "simple",
  explorerOpen: true,
  inspectorOpen: true,
  provenanceModalDatasetId: null,
  integrationsOpen: false,
  aboutOpen: false,

  catalog: [],
  catalogLoading: false,
  catalogError: null,
  selectedCategory: "all",
  layerSearch: "",
  regions: [],
  selectedRegionId: "global",
  integrations: null,

  activeLayers: DEFAULT_ACTIVE_LAYERS,
  focusedLayerId: "gistemp_surface_temp_anomaly",
  availabilityCache: {},

  selectedDate: "2024-07-01",
  isPlaying: false,
  playbackSpeed: 1,

  selectedPoint: null,
  timeseries: null,
  timeseriesLoading: false,
  timeseriesError: null,

  comparisonMode: false,
  comparisonDateA: "1985-07-01",
  comparisonDateB: "2024-07-01",
  comparisonViewMode: "split",
  comparisonSplitRatio: 0.5,
  comparisonStats: null,
  comparisonLoading: false,

  paleoPeriods: [],
  selectedPaleoPeriodId: "lgm",
  showPaleoCoastlines: true,
  showPaleoOverlays: true,
  paleoTimeseries: null,
  paleoLoading: false,

  scenarioDraft: DEFAULT_SCENARIO_DRAFT,
  scenarioRunning: false,
  scenarioError: null,
  activeScenarioId: null,
  activeScenarioResults: null,
  savedScenarios: [],
  futureGlobeTarget: "scenario",
  futureGlobeYear: 2100,

  setMode: (mode) => set({ mode, isPlaying: false }),
  setAudienceMode: (audienceMode) => set({ audienceMode }),
  setExplorerOpen: (explorerOpen) => set({ explorerOpen }),
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  openProvenanceModal: (provenanceModalDatasetId) => set({ provenanceModalDatasetId }),
  setIntegrationsOpen: (integrationsOpen) => set({ integrationsOpen }),
  setAboutOpen: (aboutOpen) => set({ aboutOpen }),
  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),
  setLayerSearch: (layerSearch) => set({ layerSearch }),
  setSelectedRegionId: (selectedRegionId) => {
    set({ selectedRegionId });
    const reg = get().regions.find((r) => r.id === selectedRegionId);
    if (reg) {
      get().fetchTimeseries(get().focusedLayerId, reg.center_lat, reg.center_lon, reg.id);
      if (get().comparisonMode) {
        get().runComparison();
      }
    }
  },

  bootstrapData: async () => {
    set({ catalogLoading: true, catalogError: null, paleoLoading: true });
    try {
      const [layers, regions, paleoPeriods, paleoTs, integrations] = await Promise.all([
        api.getLayers(),
        api.getRegions(),
        api.getPaleoPeriods(),
        api.getPaleoTimeseries(),
        api.getIntegrations(),
      ]);
      set({
        catalog: layers,
        regions,
        paleoPeriods,
        paleoTimeseries: paleoTs,
        integrations,
        catalogLoading: false,
        paleoLoading: false,
      });
      await get().ensureAvailability(get().focusedLayerId);
      await get().syncActualDatesForLayers();
      await get().fetchTimeseries(get().focusedLayerId, 0, 0, "global");
      // Pre-warm primary indicators in background for instant timeline responsiveness
      void Promise.allSettled([
        get().ensureAvailability("ndvi_modis"),
        get().ensureAvailability("arctic_sea_ice"),
      ]);
    } catch (err) {
      set({
        catalogLoading: false,
        paleoLoading: false,
        catalogError: err instanceof Error ? err.message : "Failed to connect to scientific backend",
      });
    }
  },

  toggleLayer: (layerId) => {
    const meta = get().catalog.find((l) => l.id === layerId);
    if (!meta || meta.status === "integration_required") {
      return;
    }
    const current = get().activeLayers;
    const existing = current.find((a) => a.layerId === layerId);
    let next: ActiveLayerConfig[];
    if (existing) {
      next = current.map((a) =>
        a.layerId === layerId ? { ...a, enabled: !a.enabled } : a
      );
      if (!existing.enabled) {
        set({ focusedLayerId: layerId });
      }
    } else {
      const maxOrder = current.reduce((m, c) => Math.max(m, c.order), -1);
      const matchedPaletteId =
        meta.available_palettes.find(
          (p) =>
            p.colors.length > 0 &&
            meta.palette.length > 0 &&
            p.colors[0].toLowerCase() === meta.palette[0].toLowerCase() &&
            p.colors[p.colors.length - 1].toLowerCase() ===
              meta.palette[meta.palette.length - 1].toLowerCase()
        )?.id ??
        meta.available_palettes[0]?.id ??
        null;
      next = [
        ...current,
        {
          layerId,
          enabled: true,
          opacity: meta.default_opacity ?? 0.72,
          paletteId: matchedPaletteId,
          order: maxOrder + 1,
          actualObservationDate: meta.default_date,
        },
      ];
      set({ focusedLayerId: layerId });
    }
    set({ activeLayers: next });
    get().ensureAvailability(layerId);
    get().syncActualDatesForLayers();
    const pt = get().selectedPoint;
    const reg = get().regions.find((r) => r.id === get().selectedRegionId);
    get().fetchTimeseries(
      layerId,
      pt?.lat ?? reg?.center_lat ?? 0,
      pt?.lon ?? reg?.center_lon ?? 0,
      get().selectedRegionId
    );
  },

  setFocusedLayer: (layerId) => {
    set({ focusedLayerId: layerId });
    get().ensureAvailability(layerId);
    const pt = get().selectedPoint;
    const reg = get().regions.find((r) => r.id === get().selectedRegionId);
    get().fetchTimeseries(
      layerId,
      pt?.lat ?? reg?.center_lat ?? 0,
      pt?.lon ?? reg?.center_lon ?? 0,
      get().selectedRegionId
    );
    if (get().comparisonMode) {
      get().runComparison();
    }
  },

  setLayerOpacity: (layerId, opacity) => {
    const clamped = Math.max(0, Math.min(1, opacity));
    set({
      activeLayers: get().activeLayers.map((a) =>
        a.layerId === layerId ? { ...a, opacity: clamped } : a
      ),
    });
  },

  setLayerPalette: (layerId, paletteId) => {
    set({
      activeLayers: get().activeLayers.map((a) =>
        a.layerId === layerId ? { ...a, paletteId } : a
      ),
    });
  },

  moveLayerOrder: (layerId, direction) => {
    const sorted = [...get().activeLayers].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((l) => l.layerId === layerId);
    if (idx === -1) return;
    const swapIdx = direction === "up" ? idx + 1 : idx - 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const copy = [...sorted];
    const tmp = copy[idx];
    copy[idx] = copy[swapIdx];
    copy[swapIdx] = tmp;
    const reindexed = copy.map((item, i) => ({ ...item, order: i }));
    set({ activeLayers: reindexed });
  },

  resetLayersToDefault: () => {
    set({
      activeLayers: DEFAULT_ACTIVE_LAYERS,
      focusedLayerId: "gistemp_surface_temp_anomaly",
      selectedDate: "2024-07-01",
      comparisonMode: false,
      comparisonStats: null,
      isPlaying: false,
    });
    get().syncActualDatesForLayers();
    get().fetchTimeseries("gistemp_surface_temp_anomaly", 0, 0, "global");
  },

  setSelectedDate: (selectedDate) => {
    set({ selectedDate });
    get().syncActualDatesForLayers();
  },

  stepTimeline: (direction) => {
    const focused = get().focusedLayerId;
    const avail = get().availabilityCache[focused];
    const dates = avail?.available_dates ?? [];
    if (dates.length === 0) return;
    const cur = get().selectedDate;
    // Find nearest index in primary layer's real observation dates
    let bestIdx = 0;
    let bestDiff = Infinity;
    const curMs = Date.parse(cur) || Date.now();
    for (let i = 0; i < dates.length; i++) {
      const diff = Math.abs(Date.parse(dates[i]) - curMs);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    const nextIdx = Math.max(0, Math.min(dates.length - 1, bestIdx + direction));
    if (nextIdx === bestIdx && direction === 1 && get().isPlaying) {
      // Loop smoothly to start when playback hits end
      get().setSelectedDate(dates[0]);
    } else {
      get().setSelectedDate(dates[nextIdx]);
    }
  },

  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),

  ensureAvailability: async (layerId) => {
    const existing = get().availabilityCache[layerId];
    if (existing) return existing;
    try {
      const data = await api.getLayerAvailability(layerId);
      set({
        availabilityCache: {
          ...get().availabilityCache,
          [layerId]: data,
        },
      });
      return data;
    } catch {
      return null;
    }
  },

  syncActualDatesForLayers: async () => {
    const targetDate = get().selectedDate;
    const enabled = get().activeLayers.filter((l) => l.enabled);
    if (enabled.length === 0) return;
    const updates = await Promise.all(
      enabled.map(async (layer) => {
        try {
          const res = await api.resolveLayerDate(layer.layerId, targetDate);
          return { layerId: layer.layerId, actualDate: res.actual_date };
        } catch {
          return { layerId: layer.layerId, actualDate: targetDate };
        }
      })
    );
    set({
      activeLayers: get().activeLayers.map((a) => {
        const hit = updates.find((u) => u.layerId === a.layerId);
        return hit ? { ...a, actualObservationDate: hit.actualDate } : a;
      }),
    });
  },

  setSelectedPoint: (selectedPoint) => {
    set({ selectedPoint });
    if (selectedPoint) {
      get().fetchTimeseries(
        get().focusedLayerId,
        selectedPoint.lat,
        selectedPoint.lon,
        undefined
      );
    }
  },

  fetchTimeseries: async (layerId, lat, lon, regionId) => {
    if (tsAbortController) {
      tsAbortController.abort();
    }
    const meta = get().catalog.find((l) => l.id === layerId);
    if (meta && meta.supports_timeseries === false) {
      set({
        timeseriesLoading: false,
        timeseries: null,
        timeseriesError: `Spatial observation raster for '${meta.name}' is displayed globally on the globe; coordinate time series requires raw satellite granules or GEE integration.`,
      });
      return;
    }
    tsAbortController = new AbortController();
    set({ timeseriesLoading: true, timeseries: null, timeseriesError: null });
    try {
      const res = await api.getLayerTimeseries(layerId, {
        lat,
        lon,
        regionId,
        signal: tsAbortController.signal,
      });
      set({ timeseries: res, timeseriesLoading: false });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      set({
        timeseriesLoading: false,
        timeseries: null,
        timeseriesError: err instanceof Error ? err.message : "Time series unavailable",
      });
    }
  },

  setComparisonMode: (comparisonMode) => {
    set({ comparisonMode, isPlaying: false });
    if (comparisonMode) {
      const meta = get().catalog.find((l) => l.id === get().focusedLayerId);
      // Pick sensible valid comparison dates inside the focused layer's coverage
      let dateA = get().comparisonDateA;
      let dateB = get().selectedDate;
      if (meta?.observation_start && dateA < meta.observation_start) {
        dateA = meta.observation_start;
      }
      if (meta?.observation_end && dateB > meta.observation_end) {
        dateB = meta.observation_end;
      }
      set({
        comparisonDateA: dateA,
        comparisonDateB: dateB,
        comparisonViewMode: meta?.supports_difference_map ? "diff" : "split",
      });
      get().runComparison();
    }
  },

  setComparisonDates: (comparisonDateA, comparisonDateB) => {
    set({ comparisonDateA, comparisonDateB });
    if (get().comparisonMode) {
      get().runComparison();
    }
  },

  setComparisonViewMode: (comparisonViewMode) => set({ comparisonViewMode }),
  setComparisonSplitRatio: (comparisonSplitRatio) => set({ comparisonSplitRatio }),

  runComparison: async () => {
    if (cmpAbortController) cmpAbortController.abort();
    cmpAbortController = new AbortController();
    const { focusedLayerId, comparisonDateA, comparisonDateB, selectedRegionId } = get();
    set({ comparisonLoading: true });
    try {
      const stats = await api.compareLayerDates(
        focusedLayerId,
        comparisonDateA,
        comparisonDateB,
        selectedRegionId,
        cmpAbortController.signal
      );
      set({ comparisonStats: stats, comparisonLoading: false });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      set({ comparisonLoading: false, comparisonStats: null });
    }
  },

  setSelectedPaleoPeriod: (selectedPaleoPeriodId) => set({ selectedPaleoPeriodId }),
  setShowPaleoCoastlines: (showPaleoCoastlines) => set({ showPaleoCoastlines }),
  setShowPaleoOverlays: (showPaleoOverlays) => set({ showPaleoOverlays }),

  updateScenarioDraft: (patch) =>
    set({ scenarioDraft: { ...get().scenarioDraft, ...patch } }),

  executeScenario: async () => {
    set({ scenarioRunning: true, scenarioError: null });
    try {
      const created = await api.createScenario(get().scenarioDraft, false);
      set({ activeScenarioId: created.id });

      if (created.status === "completed" && created.results) {
        const item: SavedScenarioItem = {
          id: created.id,
          name: created.name,
          parameters: created.parameters,
          results: created.results,
        };
        set({
          scenarioRunning: false,
          activeScenarioResults: created.results,
          savedScenarios: [
            item,
            ...get().savedScenarios.filter((s) => s.id !== created.id),
          ],
        });
        return;
      }

      // Poll cleanly until FaIR background job completes
      for (let attempt = 0; attempt < 90; attempt++) {
        await new Promise((r) => setTimeout(r, 450));
        const res = await api.getScenarioResults(created.id);
        if (res.status === "completed" && res.results) {
          const item: SavedScenarioItem = {
            id: created.id,
            name: res.name,
            parameters: res.parameters,
            results: res.results,
          };
          set({
            scenarioRunning: false,
            activeScenarioResults: res.results,
            savedScenarios: [
              item,
              ...get().savedScenarios.filter((s) => s.id !== created.id),
            ],
          });
          return;
        }
        if (res.status === "failed") {
          throw new Error("FaIR climate model run failed");
        }
      }
      throw new Error("Scenario execution timed out");
    } catch (err) {
      set({
        scenarioRunning: false,
        scenarioError: err instanceof Error ? err.message : "Failed to run climate model",
      });
    }
  },

  setFutureGlobeTarget: (futureGlobeTarget) => set({ futureGlobeTarget }),
  setFutureGlobeYear: (futureGlobeYear) => set({ futureGlobeYear }),
  selectSavedScenario: (id) => {
    const found = get().savedScenarios.find((s) => s.id === id);
    if (found) {
      set({
        activeScenarioId: found.id,
        activeScenarioResults: found.results,
        scenarioDraft: found.parameters,
      });
    }
  },
}));
