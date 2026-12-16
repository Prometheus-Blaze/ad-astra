import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { useAtlasStore } from "../../store/useAtlasStore";
import { SIMPLE_CATEGORY_LABELS, SIMPLE_LAYER_COPY } from "../../data/layerCopy";
import type { LayerCategory } from "../../types";
import { EpistemicBadge } from "../shared/EpistemicBadge";

const CATEGORY_LABELS: Array<{ id: LayerCategory | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "vegetation_and_land", label: "Vegetation & Land" },
  { id: "atmosphere", label: "Atmosphere" },
  { id: "oceans_and_water", label: "Oceans & Water" },
  { id: "ice_and_cryosphere", label: "Cryosphere" },
  { id: "global_climate", label: "Global Climate" },
];

export function IndicatorExplorer() {
  const mode = useAtlasStore((s) => s.mode);
  const explorerOpen = useAtlasStore((s) => s.explorerOpen);
  const setExplorerOpen = useAtlasStore((s) => s.setExplorerOpen);
  const catalog = useAtlasStore((s) => s.catalog);
  const catalogLoading = useAtlasStore((s) => s.catalogLoading);
  const catalogError = useAtlasStore((s) => s.catalogError);
  const selectedCategory = useAtlasStore((s) => s.selectedCategory);
  const setSelectedCategory = useAtlasStore((s) => s.setSelectedCategory);
  const layerSearch = useAtlasStore((s) => s.layerSearch);
  const setLayerSearch = useAtlasStore((s) => s.setLayerSearch);

  const activeLayers = useAtlasStore((s) => s.activeLayers);
  const focusedLayerId = useAtlasStore((s) => s.focusedLayerId);
  const toggleLayer = useAtlasStore((s) => s.toggleLayer);
  const setFocusedLayer = useAtlasStore((s) => s.setFocusedLayer);
  const setLayerOpacity = useAtlasStore((s) => s.setLayerOpacity);
  const setLayerPalette = useAtlasStore((s) => s.setLayerPalette);
  const moveLayerOrder = useAtlasStore((s) => s.moveLayerOrder);
  const resetLayersToDefault = useAtlasStore((s) => s.resetLayersToDefault);
  const setIntegrationsOpen = useAtlasStore((s) => s.setIntegrationsOpen);
  const audienceMode = useAtlasStore((s) => s.audienceMode);
  const isSimple = audienceMode === "simple";

  if (mode !== "explore") return null;

  if (!explorerOpen) {
    return (
      <button
        type="button"
        onClick={() => setExplorerOpen(true)}
        className="atlas-panel fixed left-3 top-22 z-20 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-[18px] font-bold text-[#EEF7FF] shadow-lg cursor-pointer hover:bg-[#0D365C]"
      >
        <Layers className="w-5 h-5 text-[#22D3EE]" />
        <span>
          {isSimple ? "Planet Layers" : "Indicators"} (
          {activeLayers.filter((l) => l.enabled).length})
        </span>
        <ChevronRight className="w-4 h-4" />
      </button>
    );
  }

  const filtered = catalog.filter((layer) => {
    const catOk = selectedCategory === "all" || layer.category === selectedCategory;
    const q = layerSearch.trim().toLowerCase();
    const simple = SIMPLE_LAYER_COPY[layer.id];
    const qOk =
      !q ||
      layer.name.toLowerCase().includes(q) ||
      layer.measurement.toLowerCase().includes(q) ||
      layer.source.toLowerCase().includes(q) ||
      (simple?.title.toLowerCase().includes(q) ?? false) ||
      (simple?.summary.toLowerCase().includes(q) ?? false);
    return catOk && qOk;
  });

  const enabledLayers = [...activeLayers]
    .filter((l) => l.enabled)
    .sort((a, b) => b.order - a.order);

  return (
    <aside
      aria-label="Environmental Indicator Explorer"
      className="atlas-panel paper-grain fixed left-3 top-20 bottom-36 z-20 flex w-[445px] max-w-[calc(100vw-24px)] flex-col rounded-3xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#38BDF8]/25 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <Layers className="w-5 h-5 text-[#22D3EE]" />
          <h2 className="font-display text-[24px] font-bold text-[#EEF7FF]">
            {isSimple ? "Planet Layers" : "Indicator Atlas"}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetLayersToDefault}
            data-testid="reset-layers-btn"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[17px] font-bold text-[#B0D4EC] hover:bg-[#0D365C] hover:text-[#EEF7FF] cursor-pointer"
            title="Reset all layers to default"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => setExplorerOpen(false)}
            aria-label="Collapse indicator explorer"
            className="rounded-lg p-1.5 text-[#B0D4EC] hover:bg-[#0D365C] hover:text-[#EEF7FF] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Active Layer Stack (Opacity, Order, Palette) */}
      {enabledLayers.length > 0 && (
        <div className="border-b border-[#38BDF8]/25 bg-[#0A2A48]/75 px-4 py-3 max-h-68 overflow-y-auto atlas-scroll">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[15px] font-bold tracking-wider uppercase text-[#B0D4EC]">
              {isSimple ? "Showing on Earth" : "Active Globe Stack"} ({enabledLayers.length})
            </span>
            <span className="text-[15px] font-bold text-[#B0D4EC]">
              {isSimple ? "Front → Back" : "Top → Bottom"}
            </span>
          </div>

          <div className="space-y-2.5">
            {enabledLayers.map((cfg, idx) => {
              const meta = catalog.find((l) => l.id === cfg.layerId);
              if (!meta) return null;
              const isFocused = focusedLayerId === cfg.layerId;
              const simple = SIMPLE_LAYER_COPY[meta.id];
              return (
                <div
                  key={cfg.layerId}
                  data-testid={`active-layer-${cfg.layerId}`}
                  onClick={() => setFocusedLayer(cfg.layerId)}
                  className={`rounded-xl border p-3 transition-colors cursor-pointer ${
                    isFocused
                      ? "border-[#22D3EE] bg-[#0D375D]/95 shadow-sm"
                      : "border-[#38BDF8]/25 bg-[#092743]/85 hover:bg-[#0D375D]/85"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[19px] font-bold text-[#EEF7FF] truncate">
                        {isSimple && simple ? simple.title : meta.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[15px] font-mono-tech text-[#B0D4EC]">
                        <span>{cfg.actualObservationDate || meta.default_date || "—"}</span>
                        {!isSimple && (
                          <>
                            <span>·</span>
                            <span>{meta.units}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveLayerOrder(cfg.layerId, "up");
                        }}
                        disabled={idx === 0}
                        aria-label={`Move ${meta.name} up`}
                        className="p-1.5 rounded hover:bg-[#114370] text-[#EEF7FF] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveLayerOrder(cfg.layerId, "down");
                        }}
                        disabled={idx === enabledLayers.length - 1}
                        aria-label={`Move ${meta.name} down`}
                        className="p-1.5 rounded hover:bg-[#114370] text-[#EEF7FF] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLayer(cfg.layerId);
                        }}
                        className="ml-1 rounded px-2 py-0.5 text-[16px] font-bold text-[#FDA4AF] hover:bg-[#E11D48]/20 cursor-pointer"
                      >
                        Hide
                      </button>
                    </div>
                  </div>

                  {/* Opacity slider 0 - 100% */}
                  <div
                    className="mt-2.5 flex items-center gap-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[16px] font-bold text-[#B0D4EC] w-16">
                      {isSimple ? "Blend" : "Opacity"}
                    </span>
                    <input
                      aria-label={`${meta.name} opacity`}
                      data-testid={`opacity-slider-${cfg.layerId}`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(cfg.opacity * 100)}
                      onChange={(e) =>
                        setLayerOpacity(cfg.layerId, Number(e.target.value) / 100)
                      }
                      className="flex-1 h-2 accent-[#22D3EE] cursor-pointer"
                    />
                    <span className="font-mono-tech text-[16px] font-bold text-[#EEF7FF] w-12 text-right">
                      {Math.round(cfg.opacity * 100)}%
                    </span>
                  </div>

                  {/* Palette Switcher */}
                  {meta.supports_palette_remap && meta.available_palettes.length > 0 && (
                    <div
                      className="mt-2.5 flex items-center gap-2.5 min-w-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[16px] font-bold text-[#B0D4EC] w-16 shrink-0">
                        {isSimple ? "Colors" : "Palette"}
                      </span>
                      <select
                        id={`palette-select-${cfg.layerId}`}
                        name={`palette-${cfg.layerId}`}
                        aria-label={`${meta.name} color palette`}
                        value={cfg.paletteId || meta.available_palettes[0].id}
                        onChange={(e) => setLayerPalette(cfg.layerId, e.target.value)}
                        className="flex-1 min-w-0 w-full truncate rounded-lg border border-[#38BDF8]/35 bg-[#082440] px-2.5 py-1 text-[16px] text-[#EEF7FF]"
                      >
                        {meta.available_palettes.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search + Category Filter */}
      <div className="border-b border-[#38BDF8]/25 px-4 py-3 space-y-2.5">
        <div className="relative">
          <Search className="w-5 h-5 text-[#B0D4EC] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={layerSearch}
            onChange={(e) => setLayerSearch(e.target.value)}
            placeholder={
              isSimple
                ? "Search forests, smoke, ice, rain..."
                : "Search indicators, sensors, units..."
            }
            className="w-full rounded-xl border border-[#38BDF8]/35 bg-[#0A2A48]/90 pl-10 pr-3 py-2 text-[17px] text-[#EEF7FF] placeholder:text-[#B0D4EC]/70 focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/50"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_LABELS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-lg px-2.5 py-1 text-[15px] font-bold transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? "bg-gradient-to-r from-[#0891B2] to-[#10B981] text-white"
                  : "bg-[#0B2E4F]/85 text-[#B0D4EC] hover:bg-[#113D66] hover:text-[#EEF7FF]"
              }`}
            >
              {isSimple ? SIMPLE_CATEGORY_LABELS[cat.id] || cat.label : cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Indicator Library List */}
      <div className="flex-1 overflow-y-auto atlas-scroll p-4 space-y-2.5">
        {catalogLoading && (
          <div className="p-4 text-center text-[18px] text-[#B0D4EC]">
            Loading scientific indicator catalog…
          </div>
        )}
        {catalogError && (
          <div className="rounded-xl border border-[#FB923C]/50 bg-[#F97316]/20 p-3 text-[17px] text-[#FED7AA]">
            {catalogError}
          </div>
        )}
        {!catalogLoading &&
          filtered.map((layer) => {
            const activeEntry = activeLayers.find((a) => a.layerId === layer.id);
            const isEnabled = Boolean(activeEntry?.enabled);
            const requiresIntegration = layer.status === "integration_required";
            const simple = SIMPLE_LAYER_COPY[layer.id];

            return (
              <div
                key={layer.id}
                data-testid={`catalog-item-${layer.id}`}
                className={`rounded-2xl border p-3.5 transition-all ${
                  isEnabled
                    ? "border-[#22D3EE] bg-[#0C375E]/85"
                    : "border-[#38BDF8]/25 bg-[#092743]/75 hover:bg-[#0C3357]/90"
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    {!isSimple && (
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <EpistemicBadge type={layer.epistemic_type} status={layer.status} />
                        <span className="font-mono-tech text-[15px] text-[#B0D4EC]">
                          {layer.temporal_resolution}
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setFocusedLayer(layer.id)}
                      className="text-left font-bold text-[19px] leading-snug text-[#EEF7FF] hover:text-[#38BDF8] cursor-pointer"
                    >
                      {isSimple && simple ? simple.title : layer.name}
                    </button>
                    <p className="mt-1 text-[16px] leading-snug text-[#B0D4EC] line-clamp-2">
                      {isSimple && simple ? simple.summary : layer.measurement}
                    </p>
                  </div>

                  {requiresIntegration ? (
                    <button
                      type="button"
                      onClick={() => setIntegrationsOpen(true)}
                      className="shrink-0 rounded-xl border border-[#818CF8]/45 bg-[#6366F1]/25 px-3 py-1.5 text-[16px] font-bold text-[#C7D2FE] hover:bg-[#6366F1]/40 cursor-pointer"
                    >
                      Setup
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid={`toggle-layer-${layer.id}`}
                      onClick={() => toggleLayer(layer.id)}
                      className={`shrink-0 rounded-xl px-3.5 py-2 text-[17px] font-bold transition-colors cursor-pointer ${
                        isEnabled
                          ? "bg-gradient-to-r from-[#0891B2] to-[#10B981] text-white"
                          : "border border-[#38BDF8]/35 bg-[#0B2E4F] text-[#EEF7FF] hover:bg-[#113D66]"
                      }`}
                    >
                      {isEnabled ? "Visible" : "Add"}
                    </button>
                  )}
                </div>

                {/* Color bar preview + Coverage */}
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="flex h-2 w-28 overflow-hidden rounded-full border border-white/15">
                    {layer.palette.map((c, i) => (
                      <span key={i} style={{ backgroundColor: c }} className="flex-1" />
                    ))}
                  </div>
                  <span className="font-mono-tech text-[15px] text-[#B0D4EC]">
                    {layer.observation_start?.slice(0, 4) || "—"}–
                    {layer.observation_end?.slice(0, 4) || "—"}
                  </span>
                </div>
              </div>
            );
          })}

        {!catalogLoading && filtered.length === 0 && (
          <div className="p-6 text-center text-[18px] text-[#B0D4EC]">
            <Sparkles className="w-6 h-6 mx-auto mb-1 text-[#22D3EE]" />
            No indicators matched your filter.
          </div>
        )}
      </div>
    </aside>
  );
}
