import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { App } from "../App";
import { useAtlasStore } from "../store/useAtlasStore";

// Mock Cesium Viewer cleanly in jsdom (real WebGL is tested in live Chromium E2E)
vi.mock("cesium", () => {
  const mockCollection = () => {
    const list: Array<{ alpha: number; show: boolean; saturation: number; splitDirection: number }> = [
      { alpha: 1, show: true, saturation: 1, splitDirection: 0 },
    ];
    return {
      get: (i: number) => list[i],
      addImageryProvider: () => {
        const layer = { alpha: 1, show: true, saturation: 1, splitDirection: 0 };
        list.push(layer);
        return layer;
      },
      remove: (l: unknown) => {
        const idx = list.indexOf(l as (typeof list)[0]);
        if (idx > -1) list.splice(idx, 1);
      },
      raiseToTop: () => {},
    };
  };

  class MockViewer {
    resolutionScale = 1;
    scene = {
      backgroundColor: {},
      splitPosition: 0.5,
      globe: {
        baseColor: {},
        enableLighting: false,
        showGroundAtmosphere: true,
        maximumScreenSpaceError: 3.5,
        tileCacheSize: 40,
        ellipsoid: {},
      },
      fog: { enabled: false },
      postProcessStages: { fxaa: { enabled: false } },
      skyAtmosphere: { show: true },
      canvas: document.createElement("canvas"),
      postRender: { addEventListener: () => () => {} },
      requestRender: () => {},
    };
    imageryLayers = mockCollection();
    dataSources = { add: async () => {}, remove: () => {} };
    entities = { add: () => ({}), remove: () => {} };
    camera = {
      frustum: { fovy: 1.0, aspectRatio: 1.6, near: 1.0, xOffset: 0 },
      setView: () => {},
      flyTo: () => {},
      rotate: () => {},
      pickEllipsoid: () => null,
    };
    destroy = () => {};
  }

  return {
    Viewer: MockViewer,
    UrlTemplateImageryProvider: class {},
    WebMercatorTilingScheme: class {},
    ImageryLayer: class {
      alpha = 1;
      show = true;
      saturation = 1;
      splitDirection = 0;
    },
    Color: { fromCssColorString: () => ({ withAlpha: () => ({}) }) },
    Cartesian3: { fromDegrees: () => ({}), UNIT_Z: {} },
    Cartesian2: class {},
    Cartographic: { fromCartesian: () => ({ latitude: 0, longitude: 0 }) },
    Math: { toDegrees: (v: number) => v },
    ScreenSpaceEventHandler: class {
      setInputAction() {}
      destroy() {}
    },
    ScreenSpaceEventType: { LEFT_CLICK: 0 },
    GeoJsonDataSource: { load: async () => ({}) },
    SplitDirection: { NONE: 0, LEFT: 1, RIGHT: 2 },
  };
});

// Mock ECharts canvas initialization in jsdom
vi.mock("echarts", () => ({
  init: () => ({
    setOption: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  }),
}));

const MOCK_LAYERS = [
  {
    id: "gistemp_surface_temp_anomaly",
    name: "Surface Temperature Anomaly (GISTEMP v4)",
    category: "global_climate",
    measurement: "Surface temperature anomaly",
    units: "°C",
    data_type: "continuous_raster",
    epistemic_type: "OBSERVED",
    source: "NASA GISS",
    product_version: "v4",
    observation_start: "1880-01-01",
    observation_end: "2026-11-01",
    default_date: "2026-11-01",
    temporal_resolution: "Monthly",
    spatial_resolution: "2° × 2°",
    coverage: "Global",
    status: "available",
    palette: ["#1D4E89", "#F4EFE6", "#9E2A2B"],
    available_palettes: [
      { id: "diverging_thermal", name: "Diverging Thermal", colors: ["#1D4E89", "#9E2A2B"] },
      { id: "inferno_warm", name: "Radiant Thermal", colors: ["#1E2D3D", "#FFF3B0"] },
    ],
    supports_palette_remap: true,
    supports_difference_map: true,
    min_value: -4,
    max_value: 4,
    legend_stops: [{ value: -4, color: "#1D4E89", label: "-4°C" }],
    default_opacity: 0.72,
    provenance_id: "gistemp_v4",
    provenance_url: "https://data.giss.nasa.gov/gistemp/",
    methodology: "GHCNv4 + ERSSTv5",
    limitations: "Coarse grid",
    quality_notes: "Verified",
    integration_requirement: null,
    tile_url_template: "/api/v1/layers/gistemp_surface_temp_anomaly/tiles/{z}/{x}/{y}",
    max_zoom: 7,
  },
  {
    id: "ndvi_modis",
    name: "Vegetation Health (NDVI)",
    category: "vegetation_and_land",
    measurement: "(NIR - Red) / (NIR + Red)",
    units: "NDVI",
    data_type: "continuous_raster",
    epistemic_type: "OBSERVED",
    source: "NASA MODIS Terra",
    product_version: "C6.1",
    observation_start: "2000-03-05",
    observation_end: "2026-11-17",
    default_date: "2026-11-17",
    temporal_resolution: "16-day",
    spatial_resolution: "250 m",
    coverage: "Global land",
    status: "available",
    palette: ["#D9C5A0", "#2E6F52"],
    available_palettes: [],
    supports_palette_remap: false,
    supports_difference_map: false,
    min_value: -0.2,
    max_value: 1,
    legend_stops: [{ value: 0.7, color: "#2E6F52", label: "Forest" }],
    default_opacity: 0.75,
    provenance_id: "modis_ndvi",
    provenance_url: "https://lpdaac.usgs.gov",
    methodology: "16-day composite",
    limitations: "Saturates in dense canopy",
    quality_notes: "GIBS tiles",
    integration_requirement: null,
    tile_url_template: "/api/v1/layers/ndvi_modis/tiles/{z}/{x}/{y}",
    max_zoom: 9,
  },
  {
    id: "arctic_sea_ice",
    name: "Polar Sea Ice Concentration & Extent",
    category: "ice_and_cryosphere",
    measurement: "Sea ice concentration",
    units: "%",
    data_type: "continuous_raster",
    epistemic_type: "OBSERVED",
    source: "NASA GHRSST / NSIDC",
    product_version: "v4.0",
    observation_start: "2002-06-01",
    observation_end: "2026-12-13",
    default_date: "2026-12-13",
    temporal_resolution: "Daily",
    spatial_resolution: "1-25 km",
    coverage: "Polar oceans",
    status: "available",
    palette: ["#0B293C", "#F4FBFF"],
    available_palettes: [],
    supports_palette_remap: false,
    supports_difference_map: false,
    min_value: 0,
    max_value: 100,
    legend_stops: [{ value: 100, color: "#F4FBFF", label: "100%" }],
    default_opacity: 0.6,
    provenance_id: "nsidc_sea_ice",
    provenance_url: "https://nsidc.org",
    methodology: "Passive microwave + MUR",
    limitations: "Area only",
    quality_notes: "Default 60% opacity",
    integration_requirement: null,
    tile_url_template: "/api/v1/layers/arctic_sea_ice/tiles/{z}/{x}/{y}",
    max_zoom: 7,
  },
];

describe("Terra Codex End-to-End Frontend Flows", () => {
  beforeEach(() => {
    useAtlasStore.setState({
      mode: "landing",
      activeLayers: [
        {
          layerId: "gistemp_surface_temp_anomaly",
          enabled: true,
          opacity: 0.68,
          paletteId: "diverging_thermal",
          order: 0,
          actualObservationDate: "2024-07-01",
        },
      ],
      focusedLayerId: "gistemp_surface_temp_anomaly",
      selectedDate: "2024-07-01",
      comparisonMode: false,
      activeScenarioResults: null,
      savedScenarios: [],
      isPlaying: false,
      catalogError: null,
      audienceMode: "simple",
      aboutOpen: false,
    });

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/layers")) {
        return new Response(JSON.stringify(MOCK_LAYERS), { status: 200 });
      }
      if (url.endsWith("/regions")) {
        return new Response(
          JSON.stringify([
            {
              id: "global",
              name: "Global Planet",
              biome: "Global",
              center_lat: 15,
              center_lon: 10,
              bbox: [-180, -85, 180, 85],
              area_km2: 510000000,
              description: "Global",
              featured_layers: ["gistemp_surface_temp_anomaly"],
              geojson: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [] } },
            },
          ]),
          { status: 200 }
        );
      }
      if (url.endsWith("/paleo/periods")) {
        return new Response(
          JSON.stringify([
            {
              id: "lgm",
              name: "Last Glacial Maximum (LGM)",
              epoch: "Late Pleistocene",
              age_label: "~21,000 years ago (21 ka)",
              age_ka: 21,
              gplates_age_ma: 0,
              epistemic_type: "RECONSTRUCTED",
              global_temp_anomaly_c: -6.1,
              temp_uncertainty_c: "±0.4°C",
              co2_ppm: 190,
              co2_uncertainty_ppm: "±4 ppm",
              ch4_ppb: 375,
              ch4_uncertainty_ppb: "±12 ppb",
              sea_level_m: -125,
              sea_level_uncertainty_m: "±8 m",
              ice_sheet_coverage_pct: 29.5,
              continental_configuration: "Exposed shelves",
              summary: "Peak glacial epoch",
              scientific_evidence: ["EPICA Dome C"],
              citations: ["Tierney et al. 2020"],
              available_layers: [],
            },
            {
              id: "late_cretaceous",
              name: "Late Cretaceous Greenhouse",
              epoch: "Late Cretaceous",
              age_label: "~90 million years ago (90 Ma)",
              age_ka: 90000,
              gplates_age_ma: 90,
              epistemic_type: "RECONSTRUCTED",
              global_temp_anomaly_c: 14.5,
              temp_uncertainty_c: "+11 to +18°C",
              co2_ppm: 1150,
              co2_uncertainty_ppm: "800–1600 ppm",
              ch4_ppb: null,
              ch4_uncertainty_ppb: "Unavailable",
              sea_level_m: 170,
              sea_level_uncertainty_m: "+140 to +200 m",
              ice_sheet_coverage_pct: 0,
              continental_configuration: "GPlates 90 Ma",
              summary: "Mesozoic greenhouse",
              scientific_evidence: ["Foster et al. 2017"],
              citations: ["Scotese et al. 2021"],
              available_layers: [],
            },
          ]),
          { status: 200 }
        );
      }
      if (url.endsWith("/paleo/timeseries")) {
        return new Response(
          JSON.stringify({
            source: "NOAA EPICA",
            study_urls: [],
            co2_record: [{ age_ka: 21, value: 190 }],
            ch4_record: [{ age_ka: 21, value: 375 }],
            temp_record: [{ age_ka: 21, value: -9.2 }],
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/integrations/status")) {
        return new Response(JSON.stringify({ open_providers: [], authenticated_providers: [] }), { status: 200 });
      }
      if (url.includes("/availability")) {
        return new Response(
          JSON.stringify({
            layer_id: "gistemp_surface_temp_anomaly",
            status: "available",
            temporal_resolution: "Monthly",
            observation_start: "1880-01-01",
            observation_end: "2026-11-01",
            default_date: "2026-11-01",
            cadence_days: 30,
            available_dates: ["2000-07-01", "2010-07-01", "2020-07-01", "2024-07-01"],
          }),
          { status: 200 }
        );
      }
      if (url.includes("/resolve-date")) {
        return new Response(
          JSON.stringify({ layer_id: "ndvi_modis", requested_date: "2024-07-01", actual_date: "2024-06-25", is_exact: false }),
          { status: 200 }
        );
      }
      if (url.includes("/timeseries")) {
        return new Response(
          JSON.stringify({
            layer_id: "ndvi_modis",
            variable: "Test Series",
            units: "°C",
            epistemic_type: "OBSERVED",
            source: "NASA GISS",
            actual_observation_range: "2000 to 2024",
            methodology: "NetCDF",
            points: [{ date: "2020-01-01", value: 1.1 }, { date: "2024-01-01", value: 1.3 }],
          }),
          { status: 200 }
        );
      }
      if (url.includes("/compare")) {
        return new Response(
          JSON.stringify({
            layer_id: "gistemp_surface_temp_anomaly",
            date_a: "1985-07-01",
            actual_date_a: "1985-07-01",
            date_b: "2024-07-01",
            actual_date_b: "2024-07-01",
            units: "°C",
            epistemic_type: "OBSERVED",
            supports_numerical_difference: true,
            mean_a: 0.14,
            mean_b: 1.25,
            absolute_change: 1.11,
            percent_change: 792.8,
            notes: "GISTEMP comparison",
          }),
          { status: 200 }
        );
      }
      if (url.includes("/paleo/periods/")) {
        return new Response(JSON.stringify({ type: "FeatureCollection", features: [] }), { status: 200 });
      }
      if (url.endsWith("/scenarios?sync=false") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            id: "scen_test123",
            name: "Balanced Mitigation",
            status: "running",
            baseline_pathway: "ssp245",
            start_year: 2025,
            target_year: 2050,
            end_year: 2100,
            parameters: JSON.parse(String(init.body)),
            created_at: new Date().toISOString(),
          }),
          { status: 201 }
        );
      }
      if (url.endsWith("/scenarios/scen_test123/results")) {
        return new Response(
          JSON.stringify({
            id: "scen_test123",
            name: "Balanced Mitigation",
            status: "completed",
            parameters: useAtlasStore.getState().scenarioDraft,
            results: {
              model: "FaIR v2.2.5",
              calibration: "AR6 v1.4.1",
              ensemble_members: 75,
              baseline_pathway: { id: "ssp245", label: "SSP2-4.5", description: "Middle" },
              assumptions: { emissions_ramp: "Linear", aerosol_coemission_coupling: "75%" },
              years_timebounds: [2025, 2050, 2100],
              years_timepoints: [2025, 2050, 2099],
              units: { temperature_anomaly: "°C" },
              summary: {
                baseline_2050_temp_c: 1.93,
                scenario_2050_temp_c: 1.76,
                baseline_end_temp_c: 2.66,
                baseline_end_temp_p05: 1.95,
                baseline_end_temp_p95: 3.94,
                scenario_end_temp_c: 2.0,
                scenario_end_temp_p05: 1.48,
                scenario_end_temp_p95: 3.1,
                avoided_warming_end_c: 0.66,
                baseline_end_co2_ppm: 530.7,
                scenario_end_co2_ppm: 454.3,
                cumulative_restoration_cdr_gtco2: 68.9,
                peak_annual_restoration_gtco2_yr: 1.55,
              },
              series: {
                temperature_anomaly: {
                  baseline: { p05: [1.1, 1.5, 1.95], p17: [1.2, 1.7, 2.2], median: [1.3, 1.93, 2.66], p83: [1.4, 2.1, 3.2], p95: [1.5, 2.4, 3.94] },
                  scenario: { p05: [1.1, 1.3, 1.48], p17: [1.2, 1.5, 1.7], median: [1.3, 1.76, 2.0], p83: [1.4, 1.9, 2.4], p95: [1.5, 2.2, 3.1] },
                  delta: { p05: [0, -0.2, -0.8], p17: [0, -0.18, -0.7], median: [0, -0.17, -0.66], p83: [0, -0.15, -0.5], p95: [0, -0.1, -0.4] },
                },
                co2_concentration: {
                  baseline: { p05: [420, 480, 520], p17: [422, 485, 525], median: [425, 490, 530.7], p83: [428, 495, 540], p95: [430, 500, 550] },
                  scenario: { p05: [420, 445, 440], p17: [422, 450, 448], median: [425, 455, 454.3], p83: [428, 460, 462], p95: [430, 465, 470] },
                },
                ch4_concentration: {
                  baseline: { p05: [1900, 2000, 1950], p17: [1910, 2020, 1980], median: [1920, 2040, 2010], p83: [1930, 2060, 2040], p95: [1940, 2080, 2070] },
                  scenario: { p05: [1900, 1600, 1400], p17: [1910, 1620, 1420], median: [1920, 1650, 1450], p83: [1930, 1680, 1480], p95: [1940, 1700, 1510] },
                },
                effective_radiative_forcing: {
                  baseline: { p05: [2.8, 3.8, 4.4], p17: [2.9, 3.9, 4.6], median: [3.0, 4.1, 4.8], p83: [3.1, 4.3, 5.0], p95: [3.2, 4.5, 5.2] },
                  scenario: { p05: [2.8, 3.1, 2.9], p17: [2.9, 3.2, 3.1], median: [3.0, 3.3, 3.3], p83: [3.1, 3.4, 3.5], p95: [3.2, 3.6, 3.7] },
                },
                emissions: {
                  co2_total_baseline: [42, 43, 10],
                  co2_total_scenario: [41, 20, 2],
                  co2_ffi_baseline: [38, 40, 10],
                  co2_ffi_scenario: [38, 20, 5],
                  co2_afolu_baseline: [4, 3, 0],
                  co2_afolu_scenario: [3, 0, -3],
                  ch4_baseline: [370, 380, 350],
                  ch4_scenario: [370, 190, 175],
                },
                cumulative_co2: { baseline: [2400, 3400, 4600], scenario: [2400, 3100, 3500] },
                forest_restoration: { annual_removal_gtco2_yr: [0, 1.2, 0.8], cumulative_removal_gtco2: [0, 18, 68.9] },
                carbon_cycle_response: {
                  airborne_co2_gtco2_baseline: [1000, 1500, 2000],
                  airborne_co2_gtco2_scenario: [1000, 1300, 1400],
                  cumulative_sink_gtco2_baseline: [1400, 1900, 2600],
                  cumulative_sink_gtco2_scenario: [1400, 1800, 2100],
                },
              },
            },
          }),
          { status: 200 }
        );
      }
      return new Response("Not Found", { status: 404 });
    }) as typeof fetch;
  });

  it("renders landing page, enters Explore Earth, toggles multiple layers, adjusts opacity, steps timeline, compares dates, visits Earth Through Time, and runs FaIR scenario", async () => {
    render(<App />);

    // 1. Landing Page renders
    expect(screen.getByText("Terra Codex")).toBeInTheDocument();
    const enterExplore = await screen.findByTestId("enter-explore-earth");
    fireEvent.click(enterExplore);

    // 2. Explore Earth active & Globe present
    expect(screen.getByTestId("planetary-globe")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("toggle-layer-ndvi_modis")).toBeInTheDocument());

    // 3. Toggle Vegetation Health (NDVI) + Polar Sea Ice simultaneously
    fireEvent.click(screen.getByTestId("toggle-layer-ndvi_modis"));
    fireEvent.click(screen.getByTestId("toggle-layer-arctic_sea_ice"));

    await waitFor(() => {
      expect(screen.getByTestId("active-layer-ndvi_modis")).toBeInTheDocument();
      expect(screen.getByTestId("active-layer-arctic_sea_ice")).toBeInTheDocument();
    });

    // 4. Adjust Sea Ice opacity to 60% and verify state
    const iceOpacitySlider = screen.getByTestId("opacity-slider-arctic_sea_ice") as HTMLInputElement;
    fireEvent.change(iceOpacitySlider, { target: { value: "60" } });
    expect(
      useAtlasStore.getState().activeLayers.find((l) => l.layerId === "arctic_sea_ice")?.opacity
    ).toBeCloseTo(0.6);

    // 5. Step timeline & toggle playback
    fireEvent.click(screen.getByTestId("timeline-prev"));
    fireEvent.click(screen.getByTestId("timeline-play-toggle"));
    expect(useAtlasStore.getState().isPlaying).toBe(true);
    fireEvent.click(screen.getByTestId("timeline-play-toggle"));
    expect(useAtlasStore.getState().isPlaying).toBe(false);

    // 6. Compare two dates
    fireEvent.click(screen.getByTestId("toggle-compare-mode"));
    await waitFor(() => expect(screen.getByTestId("comparison-panel")).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText(/\+1\.11/)).toBeInTheDocument());

    // 7. Navigate to Earth Through Time & select Late Cretaceous
    fireEvent.click(screen.getByTestId("nav-time"));
    await waitFor(() => expect(screen.getByTestId("paleo-dossier")).toBeInTheDocument());
    fireEvent.click(screen.getByTestId("paleo-period-late_cretaceous"));
    expect(screen.getByText("1150 ppm")).toBeInTheDocument();

    // 8. Navigate to Shape the Future, confirm 50/50/50 sliders, and execute FaIR model
    fireEvent.click(screen.getByTestId("nav-future"));
    await waitFor(() => expect(screen.getByTestId("future-controls")).toBeInTheDocument());
    expect((screen.getByTestId("slider-co2-reduction") as HTMLInputElement).value).toBe("50");
    expect((screen.getByTestId("slider-ch4-reduction") as HTMLInputElement).value).toBe("50");
    expect((screen.getByTestId("slider-forest-restoration") as HTMLInputElement).value).toBe("50");

    fireEvent.click(screen.getByTestId("run-fair-scenario-btn"));
    await waitFor(() => expect(screen.getByText("+2.00°C")).toBeInTheDocument(), { timeout: 4000 });
    expect(screen.getByText("68.9 Gt")).toBeInTheDocument();
  });

  it("supports palette changes, reset to default, and displays clear error state on API failure", async () => {
    render(<App />);
    fireEvent.click(await screen.findByTestId("enter-explore-earth"));
    await waitFor(() => expect(screen.getByTestId("active-layer-gistemp_surface_temp_anomaly")).toBeInTheDocument());

    const palSelect = screen.getByLabelText("Surface Temperature Anomaly (GISTEMP v4) color palette") as HTMLSelectElement;
    fireEvent.change(palSelect, { target: { value: "inferno_warm" } });
    expect(useAtlasStore.getState().activeLayers.find((l) => l.layerId === "gistemp_surface_temp_anomaly")?.paletteId).toBe("inferno_warm");

    fireEvent.click(screen.getByTestId("toggle-layer-ndvi_modis"));
    await waitFor(() => expect(screen.getByTestId("active-layer-ndvi_modis")).toBeInTheDocument());

    fireEvent.click(screen.getByTestId("reset-layers-btn"));
    expect(useAtlasStore.getState().activeLayers.filter((l) => l.enabled)).toHaveLength(1);

    // Simulate backend error
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ detail: "Backend unavailable" }), { status: 503 })) as typeof fetch;
    await act(async () => {
      await useAtlasStore.getState().bootstrapData();
    });
    await waitFor(() => expect(screen.getByText("Backend unavailable")).toBeInTheDocument());
  });

  it("supports Simple vs Technical audience mode switching and opens About Me creator modal", async () => {
    render(<App />);
    fireEvent.click(await screen.findByTestId("enter-explore-earth"));

    // Starts in kid-friendly Simple Mode
    await waitFor(() => expect(screen.getByText("Cool Planet Fact")).toBeInTheDocument());
    expect(screen.getAllByText("Earth’s Temperature Fever").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("Methodology & Limitations")).not.toBeInTheDocument();

    // Switch to Technical Mode -> unlocks deep methodology & API citations
    fireEvent.click(screen.getByTestId("audience-toggle-technical"));
    await waitFor(() => expect(screen.getByText("Methodology & Limitations")).toBeInTheDocument());
    expect(screen.getByTestId("open-sources-btn")).toBeInTheDocument();

    // Open About Me Creator modal and verify all 4 real profile hyperlinks
    fireEvent.click(screen.getByTestId("open-about-me"));
    const modal = await screen.findByTestId("about-me-modal");
    expect(modal).toBeInTheDocument();
    expect(screen.getByTestId("profile-link-github")).toHaveAttribute(
      "href",
      "https://github.com/Prometheus-Blaze"
    );
    expect(screen.getByTestId("profile-link-vercel")).toHaveAttribute(
      "href",
      "https://vercel.com/aditya-tomars-projects-4ec9fa97"
    );
    expect(screen.getByTestId("profile-link-linkedin")).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/aditya-tomar-547-spa"
    );
    expect(screen.getByTestId("profile-link-instagram")).toHaveAttribute(
      "href",
      "https://www.instagram.com/adi.tya_t0mar/"
    );
  });
});
