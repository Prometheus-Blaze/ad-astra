import { useEffect, useRef, useState } from "react";
import * as Cesium from "cesium";
import { API_BASE, api } from "../../api/client";
import { useAtlasStore } from "../../store/useAtlasStore";

interface ManagedLayerEntry {
  key: string;
  cesiumLayer: Cesium.ImageryLayer;
}

let cachedModernCoastGeoJson: unknown | null = null;

export function PlanetaryGlobe() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<Cesium.Viewer | null>(null);
  const baseLayerRef = useRef<Cesium.ImageryLayer | null>(null);
  const overlayMapRef = useRef<Map<string, ManagedLayerEntry>>(new Map());
  const comparisonLayersRef = useRef<Cesium.ImageryLayer[]>([]);
  const regionSourceRef = useRef<Cesium.GeoJsonDataSource | null>(null);
  const modernCoastSourceRef = useRef<Cesium.GeoJsonDataSource | null>(null);
  const paleoTerrainLayerRef = useRef<Cesium.ImageryLayer | null>(null);
  const paleoCoastSourceRef = useRef<Cesium.GeoJsonDataSource | null>(null);
  const paleoOverlaySourceRef = useRef<Cesium.GeoJsonDataSource | null>(null);
  const pinEntityRef = useRef<Cesium.Entity | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const mode = useAtlasStore((s) => s.mode);
  const catalog = useAtlasStore((s) => s.catalog);
  const activeLayers = useAtlasStore((s) => s.activeLayers);
  const focusedLayerId = useAtlasStore((s) => s.focusedLayerId);
  const selectedDate = useAtlasStore((s) => s.selectedDate);
  const selectedPoint = useAtlasStore((s) => s.selectedPoint);
  const regions = useAtlasStore((s) => s.regions);
  const selectedRegionId = useAtlasStore((s) => s.selectedRegionId);

  const comparisonMode = useAtlasStore((s) => s.comparisonMode);
  const comparisonDateA = useAtlasStore((s) => s.comparisonDateA);
  const comparisonDateB = useAtlasStore((s) => s.comparisonDateB);
  const comparisonViewMode = useAtlasStore((s) => s.comparisonViewMode);
  const comparisonSplitRatio = useAtlasStore((s) => s.comparisonSplitRatio);
  const setComparisonSplitRatio = useAtlasStore((s) => s.setComparisonSplitRatio);

  const selectedPaleoPeriodId = useAtlasStore((s) => s.selectedPaleoPeriodId);
  const paleoPeriods = useAtlasStore((s) => s.paleoPeriods);
  const showPaleoCoastlines = useAtlasStore((s) => s.showPaleoCoastlines);
  const showPaleoOverlays = useAtlasStore((s) => s.showPaleoOverlays);

  const activeScenarioId = useAtlasStore((s) => s.activeScenarioId);
  const activeScenarioResults = useAtlasStore((s) => s.activeScenarioResults);
  const futureGlobeTarget = useAtlasStore((s) => s.futureGlobeTarget);
  const futureGlobeYear = useAtlasStore((s) => s.futureGlobeYear);

  // 1. Initialize CesiumJS Viewer once with MX250 / low-spec optimizations
  useEffect(() => {
    const el = containerRef.current;
    if (!el || viewerRef.current) return;

    try {
      const blueMarbleProvider = new Cesium.UrlTemplateImageryProvider({
        url: "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg",
        tilingScheme: new Cesium.WebMercatorTilingScheme(),
        maximumLevel: 8,
        credit: "NASA GIBS Blue Marble",
      });

      const viewer = new Cesium.Viewer(el, {
        baseLayer: new Cesium.ImageryLayer(blueMarbleProvider),
        baseLayerPicker: false,
        geocoder: false,
        homeButton: false,
        sceneModePicker: false,
        navigationHelpButton: false,
        animation: false,
        timeline: false,
        fullscreenButton: false,
        infoBox: false,
        selectionIndicator: false,
        shouldAnimate: false,
        requestRenderMode: true,
        maximumRenderTimeChange: Infinity,
        msaaSamples: 1,
      });

      // Laptop / MX250 GPU & VRAM tuning
      viewer.resolutionScale = 1.0;
      viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#061826");
      viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#0A2538");
      viewer.scene.globe.enableLighting = false;
      viewer.scene.globe.showGroundAtmosphere = true;
      viewer.scene.globe.maximumScreenSpaceError = 3.5;
      viewer.scene.globe.tileCacheSize = 40;
      viewer.scene.fog.enabled = false;
      if (viewer.scene.postProcessStages?.fxaa) {
        viewer.scene.postProcessStages.fxaa.enabled = false;
      }
      if (viewer.scene.skyAtmosphere) {
        viewer.scene.skyAtmosphere.show = true;
      }

      baseLayerRef.current = viewer.imageryLayers.get(0);

      // Opening camera framing (pulled back smoothly so wider landing panel leaves Earth clear)
      const isInitialLanding = useAtlasStore.getState().mode === "landing";
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(
          18,
          16,
          isInitialLanding ? 26400000 : 21000000
        ),
      });
      viewer.scene.requestRender();

      // Click handler for coordinate inspection on Explore Earth
      const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
      handler.setInputAction((movement: { position: Cesium.Cartesian2 }) => {
        const state = useAtlasStore.getState();
        if (state.mode !== "explore") return;
        const cartesian = viewer.camera.pickEllipsoid(
          movement.position,
          viewer.scene.globe.ellipsoid
        );
        if (!cartesian) return;
        const carto = Cesium.Cartographic.fromCartesian(cartesian);
        const lat = Cesium.Math.toDegrees(carto.latitude);
        const lon = Cesium.Math.toDegrees(carto.longitude);
        state.setSelectedPoint({ lat, lon });
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

      viewerRef.current = viewer;

      return () => {
        handler.destroy();
        viewer.destroy();
        viewerRef.current = null;
      };
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : "WebGL initialization error");
    }
  }, []);

  // 2. Smoothly settle camera altitude between wide landing frame and explorer view
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    if (mode === "landing") {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(18, 16, 26400000),
        duration: 0.65,
      });
    } else if (mode === "future" || mode === "time") {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(20, 18, 21200000),
        duration: 0.75,
      });
    }
  }, [mode]);

  // 3. Lightweight throttled (~20fps) idle spin ONLY on Landing (0% idle GPU in Explore/Time/Future)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || mode !== "landing") return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      viewer.camera.rotate(Cesium.Cartesian3.UNIT_Z, -0.0022);
      viewer.scene.requestRender();
    }, 48);

    return () => {
      window.clearInterval(timer);
    };
  }, [mode]);

  // 4. Switch base Earth to reconstructed paleogeographic biome & shelf tiles in "Earth Through Time"
  useEffect(() => {
    const viewer = viewerRef.current;
    const base = baseLayerRef.current;
    if (!viewer || !base) return;

    if (paleoTerrainLayerRef.current) {
      viewer.imageryLayers.remove(paleoTerrainLayerRef.current, true);
      paleoTerrainLayerRef.current = null;
    }

    if (mode === "time") {
      base.show = false;
      viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#09243D");
      const terrainProvider = new Cesium.UrlTemplateImageryProvider({
        url: `${API_BASE}/paleo/periods/${encodeURIComponent(selectedPaleoPeriodId)}/terrain-tiles/{z}/{x}/{y}`,
        tilingScheme: new Cesium.WebMercatorTilingScheme(),
        maximumLevel: 7,
        credit: "GPlates PALEOMAP + Reconstructed Paleoclimate Biomes",
      });
      const terrainLyr = viewer.imageryLayers.addImageryProvider(terrainProvider, 1);
      terrainLyr.alpha = 1.0;
      paleoTerrainLayerRef.current = terrainLyr;
    } else {
      base.show = true;
      base.saturation = 1.0;
      viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#0A2538");
    }
    viewer.scene.requestRender();
  }, [mode, selectedPaleoPeriodId]);

  // 5. Sync active Explore Earth / Future imagery overlays cleanly
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const layersCollection = viewer.imageryLayers;
    const clearComparisonLayers = () => {
      for (const cl of comparisonLayersRef.current) {
        layersCollection.remove(cl, true);
      }
      comparisonLayersRef.current = [];
    };
    const clearExploreOverlays = () => {
      for (const entry of overlayMapRef.current.values()) {
        layersCollection.remove(entry.cesiumLayer, true);
      }
      overlayMapRef.current.clear();
    };

    if (mode === "landing" || mode === "time") {
      clearComparisonLayers();
      clearExploreOverlays();
      viewer.scene.requestRender();
      return;
    }

    if (mode === "future") {
      clearExploreOverlays();
      clearComparisonLayers();
      if (!activeScenarioId || !activeScenarioResults) {
        viewer.scene.requestRender();
        return;
      }

      const addSpatialOverlay = (
        target: "baseline" | "scenario",
        splitDir: Cesium.SplitDirection
      ) => {
        const yrs = activeScenarioResults.years_timebounds || [];
        const yIdx = yrs.indexOf(futureGlobeYear);
        const seriesArr = activeScenarioResults.series?.temperature_anomaly?.[target]?.median || [];
        const fallbackDt =
          yIdx >= 0 && yIdx < seriesArr.length
            ? seriesArr[yIdx]
            : target === "baseline"
              ? activeScenarioResults.summary.baseline_end_temp_c
              : activeScenarioResults.summary.scenario_end_temp_c;
        const provider = new Cesium.UrlTemplateImageryProvider({
          url: `${API_BASE}/scenarios/${encodeURIComponent(activeScenarioId)}/spatial-tiles/${target}/{z}/{x}/{y}?year=${futureGlobeYear}&palette=inferno_warm&delta_t=${fallbackDt.toFixed(3)}`,
          tilingScheme: new Cesium.WebMercatorTilingScheme(),
          maximumLevel: 6,
          credit: `Pattern-scaled approximation from FaIR (${target})`,
        });
        const lyr = layersCollection.addImageryProvider(provider);
        lyr.alpha = 0.78;
        lyr.splitDirection = splitDir;
        comparisonLayersRef.current.push(lyr);
      };

      if (futureGlobeTarget === "split") {
        viewer.scene.splitPosition = comparisonSplitRatio;
        addSpatialOverlay("baseline", Cesium.SplitDirection.LEFT);
        addSpatialOverlay("scenario", Cesium.SplitDirection.RIGHT);
      } else {
        addSpatialOverlay(futureGlobeTarget, Cesium.SplitDirection.NONE);
      }
      viewer.scene.requestRender();
      return;
    }

    if (mode === "explore" && comparisonMode) {
      clearExploreOverlays();
      clearComparisonLayers();

      const meta = catalog.find((c) => c.id === focusedLayerId);
      if (!meta || meta.status === "integration_required" || !meta.tile_url_template) {
        viewer.scene.requestRender();
        return;
      }

      if (comparisonViewMode === "diff" && meta.supports_difference_map) {
        const provider = new Cesium.UrlTemplateImageryProvider({
          url: `${API_BASE}/layers/${encodeURIComponent(focusedLayerId)}/diff-tiles/{z}/{x}/{y}?date_a=${encodeURIComponent(comparisonDateA)}&date_b=${encodeURIComponent(comparisonDateB)}`,
          tilingScheme: new Cesium.WebMercatorTilingScheme(),
          maximumLevel: meta.max_zoom || 7,
        });
        const lyr = layersCollection.addImageryProvider(provider);
        lyr.alpha = 0.85;
        comparisonLayersRef.current.push(lyr);
      } else {
        viewer.scene.splitPosition = comparisonSplitRatio;
        const leftProvider = new Cesium.UrlTemplateImageryProvider({
          url: `${API_BASE}/layers/${encodeURIComponent(focusedLayerId)}/tiles/{z}/{x}/{y}?date=${encodeURIComponent(comparisonDateA)}`,
          tilingScheme: new Cesium.WebMercatorTilingScheme(),
          maximumLevel: meta.max_zoom || 7,
        });
        const rightProvider = new Cesium.UrlTemplateImageryProvider({
          url: `${API_BASE}/layers/${encodeURIComponent(focusedLayerId)}/tiles/{z}/{x}/{y}?date=${encodeURIComponent(comparisonDateB)}`,
          tilingScheme: new Cesium.WebMercatorTilingScheme(),
          maximumLevel: meta.max_zoom || 7,
        });
        const leftLyr = layersCollection.addImageryProvider(leftProvider);
        leftLyr.alpha = 0.82;
        leftLyr.splitDirection = Cesium.SplitDirection.LEFT;
        const rightLyr = layersCollection.addImageryProvider(rightProvider);
        rightLyr.alpha = 0.82;
        rightLyr.splitDirection = Cesium.SplitDirection.RIGHT;
        comparisonLayersRef.current.push(leftLyr, rightLyr);
      }
      viewer.scene.requestRender();
      return;
    }

    // Explore Earth Multi-Layer Stack
    clearComparisonLayers();
    const enabledSorted = [...activeLayers]
      .filter((l) => l.enabled)
      .sort((a, b) => a.order - b.order);

    const wantedIds = new Set(enabledSorted.map((l) => l.layerId));
    for (const [id, entry] of overlayMapRef.current.entries()) {
      if (!wantedIds.has(id)) {
        layersCollection.remove(entry.cesiumLayer, true);
        overlayMapRef.current.delete(id);
      }
    }

    for (const cfg of enabledSorted) {
      const meta = catalog.find((c) => c.id === cfg.layerId);
      if (!meta || meta.status === "integration_required" || !meta.tile_url_template) {
        continue;
      }
      const dateParam = cfg.actualObservationDate || selectedDate || meta.default_date || "";
      const palParam = cfg.paletteId || "";
      const providerKey = `${cfg.layerId}|${dateParam}|${palParam}`;
      const existing = overlayMapRef.current.get(cfg.layerId);

      if (existing && existing.key === providerKey) {
        existing.cesiumLayer.alpha = cfg.opacity;
      } else {
        if (existing) {
          layersCollection.remove(existing.cesiumLayer, true);
        }
        const query = new URLSearchParams();
        if (dateParam) query.set("date", dateParam);
        if (palParam) query.set("palette", palParam);
        const url = `${API_BASE}/layers/${encodeURIComponent(cfg.layerId)}/tiles/{z}/{x}/{y}?${query.toString()}`;
        const provider = new Cesium.UrlTemplateImageryProvider({
          url,
          tilingScheme: new Cesium.WebMercatorTilingScheme(),
          maximumLevel: meta.max_zoom || 7,
        });
        const cesiumLayer = layersCollection.addImageryProvider(provider);
        cesiumLayer.alpha = cfg.opacity;
        overlayMapRef.current.set(cfg.layerId, { key: providerKey, cesiumLayer });
      }
    }

    for (const cfg of enabledSorted) {
      const entry = overlayMapRef.current.get(cfg.layerId);
      if (entry) {
        layersCollection.raiseToTop(entry.cesiumLayer);
      }
    }
    viewer.scene.requestRender();
  }, [
    mode,
    catalog,
    activeLayers,
    selectedDate,
    comparisonMode,
    comparisonDateA,
    comparisonDateB,
    comparisonViewMode,
    focusedLayerId,
    activeScenarioId,
    activeScenarioResults,
    futureGlobeTarget,
    futureGlobeYear,
    comparisonSplitRatio,
  ]);

  // 6. Update Cesium splitPosition smoothly during drag
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    viewer.scene.splitPosition = comparisonSplitRatio;
    viewer.scene.requestRender();
  }, [comparisonSplitRatio]);

  // 7. Region selection fly-to & GeoJSON outline
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || mode !== "explore") {
      if (viewer && regionSourceRef.current) {
        viewer.dataSources.remove(regionSourceRef.current, true);
        regionSourceRef.current = null;
        viewer.scene.requestRender();
      }
      return;
    }
    const region = regions.find((r) => r.id === selectedRegionId);
    if (!region) return;

    if (regionSourceRef.current) {
      viewer.dataSources.remove(regionSourceRef.current, true);
      regionSourceRef.current = null;
    }

    if (region.id === "global") {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(10, 18, 20000000),
        duration: 0.9,
      });
      return;
    }

    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        region.center_lon,
        region.center_lat,
        6500000
      ),
      duration: 1.0,
    });

    Cesium.GeoJsonDataSource.load(region.geojson, {
      stroke: Cesium.Color.fromCssColorString("#0891B2"),
      fill: Cesium.Color.fromCssColorString("#0891B2").withAlpha(0.1),
      strokeWidth: 2,
    }).then((ds) => {
      if (viewerRef.current) {
        viewerRef.current.dataSources.add(ds);
        regionSourceRef.current = ds;
        viewerRef.current.scene.requestRender();
      }
    });
  }, [mode, selectedRegionId, regions]);

  // 8. Point-click pin marker
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    if (pinEntityRef.current) {
      viewer.entities.remove(pinEntityRef.current);
      pinEntityRef.current = null;
    }
    if (selectedPoint && mode === "explore") {
      pinEntityRef.current = viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(selectedPoint.lon, selectedPoint.lat),
        point: {
          pixelSize: 11,
          color: Cesium.Color.fromCssColorString("#0891B2"),
          outlineColor: Cesium.Color.fromCssColorString("#F2F7FB"),
          outlineWidth: 3,
        },
        label: {
          text: `${selectedPoint.lat.toFixed(1)}°, ${selectedPoint.lon.toFixed(1)}°`,
          font: "16px 'JetBrains Mono', monospace",
          fillColor: Cesium.Color.fromCssColorString("#EEF7FF"),
          showBackground: true,
          backgroundColor: Cesium.Color.fromCssColorString("#071D33").withAlpha(0.9),
          pixelOffset: new Cesium.Cartesian2(0, -22),
        },
      });
    }
    viewer.scene.requestRender();
  }, [selectedPoint, mode]);

  // 9. Paleogeographic GPlates Coastlines & Ice/Biome Overlays in "Earth Through Time"
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const cleanupPaleo = () => {
      if (paleoCoastSourceRef.current) {
        viewer.dataSources.remove(paleoCoastSourceRef.current, true);
        paleoCoastSourceRef.current = null;
      }
      if (paleoOverlaySourceRef.current) {
        viewer.dataSources.remove(paleoOverlaySourceRef.current, true);
        paleoOverlaySourceRef.current = null;
      }
      viewer.scene.requestRender();
    };

    if (mode !== "time") {
      cleanupPaleo();
      return;
    }

    const controller = new AbortController();
    cleanupPaleo();

    if (showPaleoCoastlines) {
      api
        .getPaleoCoastlines(selectedPaleoPeriodId, controller.signal)
        .then((geojson) =>
          Cesium.GeoJsonDataSource.load(geojson, {
            stroke: Cesium.Color.fromCssColorString("#BAE6FD").withAlpha(0.75),
            fill: Cesium.Color.TRANSPARENT,
            strokeWidth: 1.4,
          })
        )
        .then((ds) => {
          if (!controller.signal.aborted && viewerRef.current) {
            viewerRef.current.dataSources.add(ds);
            paleoCoastSourceRef.current = ds;
            viewerRef.current.scene.requestRender();
          }
        })
        .catch(() => {});
    }

    if (showPaleoOverlays) {
      api
        .getPaleoOverlays(selectedPaleoPeriodId, controller.signal)
        .then((geojson) => {
          if (!geojson.features?.length) return null;
          return Cesium.GeoJsonDataSource.load(geojson, {
            stroke:
              selectedPaleoPeriodId === "mid_holocene"
                ? Cesium.Color.fromCssColorString("#34D399")
                : selectedPaleoPeriodId === "lgm"
                ? Cesium.Color.fromCssColorString("#E0F2FE")
                : Cesium.Color.fromCssColorString("#FB923C"),
            fill:
              selectedPaleoPeriodId === "mid_holocene"
                ? Cesium.Color.fromCssColorString("#10B981").withAlpha(0.16)
                : selectedPaleoPeriodId === "lgm"
                ? Cesium.Color.fromCssColorString("#E0F2FE").withAlpha(0.22)
                : Cesium.Color.fromCssColorString("#F97316").withAlpha(0.15),
            strokeWidth: 2,
          });
        })
        .then((ds) => {
          if (ds && !controller.signal.aborted && viewerRef.current) {
            viewerRef.current.dataSources.add(ds);
            paleoOverlaySourceRef.current = ds;
            viewerRef.current.scene.requestRender();
          }
        })
        .catch(() => {});
    }

    return () => {
      controller.abort();
      cleanupPaleo();
    };
  }, [mode, selectedPaleoPeriodId, showPaleoCoastlines, showPaleoOverlays]);

  // 10. Crisp continental coastlines overlaid above Explore & Future masks (atlas clarity)
  const hasVisibleMaskInExplore =
    mode === "explore" && (comparisonMode || activeLayers.some((l) => l.enabled));
  const hasVisibleMaskInFuture =
    mode === "future" && Boolean(activeScenarioId && activeScenarioResults);
  const showModernCoastlines = hasVisibleMaskInExplore || hasVisibleMaskInFuture;

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const removeCoast = () => {
      if (modernCoastSourceRef.current) {
        viewer.dataSources.remove(modernCoastSourceRef.current, true);
        modernCoastSourceRef.current = null;
        viewer.scene.requestRender();
      }
    };

    if (!showModernCoastlines) {
      removeCoast();
      return;
    }

    if (modernCoastSourceRef.current) {
      return;
    }

    const controller = new AbortController();
    const loadJson = cachedModernCoastGeoJson
      ? Promise.resolve(cachedModernCoastGeoJson)
      : api.getPaleoCoastlines("mid_holocene", controller.signal).then((gj) => {
          cachedModernCoastGeoJson = gj;
          return gj;
        });

    loadJson
      .then((geojson) =>
        Cesium.GeoJsonDataSource.load(geojson as object, {
          stroke: Cesium.Color.fromCssColorString("#091926").withAlpha(0.82),
          fill: Cesium.Color.TRANSPARENT,
          strokeWidth: 1.2,
        })
      )
      .then((ds) => {
        if (!controller.signal.aborted && viewerRef.current) {
          viewerRef.current.dataSources.add(ds);
          modernCoastSourceRef.current = ds;
          viewerRef.current.scene.requestRender();
        }
      })
      .catch(() => {});

    return () => {
      controller.abort();
      removeCoast();
    };
  }, [showModernCoastlines]);

  const showSplitHandle =
    (mode === "explore" && comparisonMode && comparisonViewMode === "split") ||
    (mode === "future" && futureGlobeTarget === "split" && Boolean(activeScenarioResults));

  const leftLabel =
    mode === "future"
      ? `Baseline (${activeScenarioResults?.baseline_pathway.id.toUpperCase()} · ${futureGlobeYear})`
      : `Date A: ${comparisonDateA}`;
  const rightLabel =
    mode === "future"
      ? `Scenario (${futureGlobeYear})`
      : `Date B: ${comparisonDateB}`;

  if (webglError) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#061826] text-[#F2F7FB] p-8">
        <div className="atlas-panel text-[#0E2233] rounded-2xl p-6 max-w-md text-center">
          <h2 className="font-display text-xl font-bold">3D Globe Unavailable</h2>
          <p className="mt-2 text-sm text-[#43637A]">
            WebGL context could not be initialized ({webglError}). Charts and scientific modeling remain available.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 overflow-hidden space-backdrop"
      data-testid="planetary-globe"
    >
      <div
        ref={containerRef}
        className={`w-full h-full transition-transform duration-500 ease-out will-change-transform ${
          mode === "landing" ? "lg:translate-x-[20vw]" : "translate-x-0"
        }`}
        style={
          mode === "landing"
            ? {
                maskImage: "linear-gradient(to right, transparent 0%, black 8%)",
                WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 8%)",
              }
            : undefined
        }
      />

      {/* Subtle vignette halo */}
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_110px_rgba(3,12,20,0.55)]" />

      {/* Interactive Split Comparator Slider */}
      {showSplitHandle && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[#E0F2FE] shadow-[0_0_12px_rgba(0,0,0,0.6)]"
            style={{ left: `${comparisonSplitRatio * 100}%` }}
          >
            <div className="pointer-events-auto absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-[#0E2233] text-[#F2F7FB] px-2.5 py-1.5 shadow-lg border border-[#38BDF8]/45 text-xs font-mono-tech">
              <span>⇄</span>
              <input
                aria-label="Comparison split slider"
                type="range"
                min={0.1}
                max={0.9}
                step={0.01}
                value={comparisonSplitRatio}
                onChange={(e) => setComparisonSplitRatio(parseFloat(e.target.value))}
                className="w-20 accent-[#0891B2] cursor-ew-resize"
              />
            </div>
          </div>
          <div className="absolute top-24 left-1/2 -translate-x-1/2 flex items-center gap-3">
            <span className="rounded-full bg-[#071D33]/92 text-[#EEF7FF] px-4 py-1.5 text-base font-mono-tech border border-[#38BDF8]/35">
              ◀ {leftLabel}
            </span>
            <span className="rounded-full bg-[#0891B2]/95 text-white px-4 py-1.5 text-base font-mono-tech border border-white/25">
              {rightLabel} ▶
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
