import { useMemo } from "react";
import {
  Activity,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  GitCompare,
  Info,
  Lightbulb,
  MapPin,
} from "lucide-react";
import { useAtlasStore } from "../../store/useAtlasStore";
import { SIMPLE_CATEGORY_LABELS, SIMPLE_LAYER_COPY } from "../../data/layerCopy";
import { EChartBox } from "../charts/EChartBox";
import { EpistemicBadge } from "../shared/EpistemicBadge";

export function InspectorPanel() {
  const mode = useAtlasStore((s) => s.mode);
  const inspectorOpen = useAtlasStore((s) => s.inspectorOpen);
  const setInspectorOpen = useAtlasStore((s) => s.setInspectorOpen);
  const catalog = useAtlasStore((s) => s.catalog);
  const focusedLayerId = useAtlasStore((s) => s.focusedLayerId);
  const activeLayers = useAtlasStore((s) => s.activeLayers);
  const selectedPoint = useAtlasStore((s) => s.selectedPoint);
  const timeseries = useAtlasStore((s) => s.timeseries);
  const timeseriesLoading = useAtlasStore((s) => s.timeseriesLoading);
  const timeseriesError = useAtlasStore((s) => s.timeseriesError);
  const openProvenanceModal = useAtlasStore((s) => s.openProvenanceModal);

  const comparisonMode = useAtlasStore((s) => s.comparisonMode);
  const comparisonDateA = useAtlasStore((s) => s.comparisonDateA);
  const comparisonDateB = useAtlasStore((s) => s.comparisonDateB);
  const setComparisonDates = useAtlasStore((s) => s.setComparisonDates);
  const comparisonViewMode = useAtlasStore((s) => s.comparisonViewMode);
  const setComparisonViewMode = useAtlasStore((s) => s.setComparisonViewMode);
  const comparisonStats = useAtlasStore((s) => s.comparisonStats);
  const comparisonLoading = useAtlasStore((s) => s.comparisonLoading);
  const audienceMode = useAtlasStore((s) => s.audienceMode);
  const setAudienceMode = useAtlasStore((s) => s.setAudienceMode);
  const isSimple = audienceMode === "simple";

  const layer = catalog.find((l) => l.id === focusedLayerId);
  const activeEntry = activeLayers.find((a) => a.layerId === focusedLayerId);
  const simple = layer ? SIMPLE_LAYER_COPY[layer.id] : undefined;

  const chartOption = useMemo(() => {
    if (!timeseries || timeseries.points.length === 0) return null;
    const dates = timeseries.points.map((p) => p.date);
    const values = timeseries.points.map((p) => p.value);
    const hasUnc = timeseries.points.some(
      (p) => p.uncertainty_low !== undefined && p.uncertainty_low !== null
    );

    const series: Record<string, unknown>[] = [
      {
        name: timeseries.variable,
        type: "line",
        data: values,
        showSymbol: false,
        smooth: false,
        lineStyle: { color: "#0891B2", width: 2.2 },
        areaStyle: {
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: "rgba(8, 145, 178, 0.28)" },
              { offset: 1, color: "rgba(16, 185, 129, 0.03)" },
            ],
          },
        },
      },
    ];

    if (hasUnc && !isSimple) {
      series.push(
        {
          name: "Upper 1σ",
          type: "line",
          data: timeseries.points.map((p) => p.uncertainty_high ?? p.value),
          showSymbol: false,
          lineStyle: { opacity: 0.35, width: 1, type: "dashed", color: "#4F46E5" },
        },
        {
          name: "Lower 1σ",
          type: "line",
          data: timeseries.points.map((p) => p.uncertainty_low ?? p.value),
          showSymbol: false,
          lineStyle: { opacity: 0.35, width: 1, type: "dashed", color: "#4F46E5" },
        }
      );
    }

    return {
      grid: { top: 28, right: 14, bottom: 30, left: 56 },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#05192D",
        borderColor: "rgba(56, 189, 248, 0.35)",
        textStyle: { color: "#EEF7FF", fontSize: 15 },
      },
      xAxis: {
        type: "category",
        data: dates,
        axisLabel: { color: "#B0D4EC", fontSize: 13 },
      },
      yAxis: {
        type: "value",
        scale: true,
        axisLabel: { color: "#B0D4EC", fontSize: 13 },
        splitLine: { lineStyle: { color: "rgba(56, 189, 248, 0.14)" } },
      },
      series,
    };
  }, [timeseries, isSimple]);

  if (mode !== "explore" || !layer) return null;

  if (!inspectorOpen) {
    return (
      <button
        type="button"
        onClick={() => setInspectorOpen(true)}
        className="atlas-panel fixed right-3 top-22 z-20 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-[18px] font-bold text-[#EEF7FF] shadow-lg cursor-pointer hover:bg-[#0D365C]"
      >
        <ChevronLeft className="w-4 h-4" />
        <Activity className="w-5 h-5 text-[#22D3EE]" />
        <span>{isSimple ? "Story & Charts" : "Inspector & Charts"}</span>
      </button>
    );
  }

  return (
    <aside
      aria-label="Scientific Inspector and Charts"
      className="atlas-panel paper-grain fixed right-3 top-20 bottom-36 z-20 flex w-[465px] max-w-[calc(100vw-24px)] flex-col rounded-3xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b border-[#38BDF8]/25 px-5 py-3.5 gap-2">
        <div className="min-w-0">
          {!isSimple ? (
            <div className="flex items-center gap-2 mb-1">
              <EpistemicBadge type={layer.epistemic_type} status={layer.status} />
              <span className="font-mono-tech text-[15px] text-[#B0D4EC]">
                {layer.spatial_resolution}
              </span>
            </div>
          ) : (
            <span className="inline-block rounded-full bg-[#10B981]/25 border border-[#34D399]/35 px-2.5 py-0.5 text-[14px] font-bold text-[#6EE7B7] mb-1">
              {SIMPLE_CATEGORY_LABELS[layer.category] || "Planet Explorer"}
            </span>
          )}
          <h2 className="font-display text-[21px] leading-snug font-bold text-[#EEF7FF]">
            {isSimple && simple ? simple.title : layer.name}
          </h2>
          {isSimple && simple && (
            <p className="mt-1 text-[16px] leading-snug text-[#B0D4EC]">{simple.summary}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setInspectorOpen(false)}
          aria-label="Collapse scientific inspector"
          className="rounded-lg p-1.5 text-[#B0D4EC] hover:bg-[#0D365C] hover:text-[#EEF7FF] cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto atlas-scroll p-4 space-y-4">
        {/* Before-and-After Date Comparison Card */}
        {comparisonMode && (
          <section
            data-testid="comparison-panel"
            className="rounded-2xl border border-[#22D3EE]/40 bg-[#0A2C4D]/85 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[18px] font-bold text-[#EEF7FF]">
                <GitCompare className="w-5 h-5 text-[#22D3EE]" />
                <span>
                  {isSimple ? "Compare Two Dates" : "Before & After Comparison"}
                </span>
              </div>
              {layer.supports_difference_map && (
                <div className="flex rounded-lg border border-[#38BDF8]/30 bg-[#072038] p-1 text-[15px] font-bold">
                  <button
                    type="button"
                    onClick={() => setComparisonViewMode("split")}
                    className={`rounded-md px-2.5 py-1 cursor-pointer ${
                      comparisonViewMode === "split"
                        ? "bg-gradient-to-r from-[#0891B2] to-[#10B981] text-white"
                        : "text-[#B0D4EC]"
                    }`}
                  >
                    Split
                  </button>
                  <button
                    type="button"
                    onClick={() => setComparisonViewMode("diff")}
                    className={`rounded-md px-2.5 py-1 cursor-pointer ${
                      comparisonViewMode === "diff"
                        ? "bg-[#0891B2] text-white"
                        : "text-[#B0D4EC]"
                    }`}
                  >
                    {isSimple ? "Difference" : "Δ Diff Map"}
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-[15px] font-bold text-[#B0D4EC]">
                {isSimple ? "Older Date" : "Date A (Before)"}
                <input
                  type="date"
                  aria-label="Comparison Date A"
                  value={comparisonDateA}
                  min={layer.observation_start || undefined}
                  max={layer.observation_end || undefined}
                  onChange={(e) => setComparisonDates(e.target.value, comparisonDateB)}
                  className="mt-1 w-full rounded-lg border border-[#38BDF8]/35 bg-[#082440] px-2.5 py-1.5 font-mono-tech text-[17px] text-[#EEF7FF]"
                />
              </label>
              <label className="text-[15px] font-bold text-[#B0D4EC]">
                {isSimple ? "Newer Date" : "Date B (After)"}
                <input
                  type="date"
                  aria-label="Comparison Date B"
                  value={comparisonDateB}
                  min={layer.observation_start || undefined}
                  max={layer.observation_end || undefined}
                  onChange={(e) => setComparisonDates(comparisonDateA, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#38BDF8]/35 bg-[#082440] px-2.5 py-1.5 font-mono-tech text-[17px] text-[#EEF7FF]"
                />
              </label>
            </div>

            {comparisonLoading && (
              <div className="text-[17px] text-[#B0D4EC]">
                Computing spatial statistics…
              </div>
            )}

            {comparisonStats && !comparisonLoading && (
              <div className="space-y-2.5">
                {comparisonStats.mean_a !== null && comparisonStats.mean_b !== null && (
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#072038]/90 p-3 border border-[#38BDF8]/25 text-center">
                    <div>
                      <div className="text-[14px] text-[#B0D4EC]">
                        {comparisonStats.actual_date_a}
                      </div>
                      <div className="font-mono-tech text-[18px] font-bold text-[#EEF7FF]">
                        {comparisonStats.mean_a} {comparisonStats.units}
                      </div>
                    </div>
                    <div>
                      <div className="text-[14px] text-[#B0D4EC]">
                        {comparisonStats.actual_date_b}
                      </div>
                      <div className="font-mono-tech text-[18px] font-bold text-[#EEF7FF]">
                        {comparisonStats.mean_b} {comparisonStats.units}
                      </div>
                    </div>
                    <div>
                      <div className="text-[14px] text-[#B0D4EC]">Δ Change</div>
                      <div
                        className={`font-mono-tech text-[18px] font-bold ${
                          (comparisonStats.absolute_change ?? 0) >= 0
                            ? "text-[#FB923C]"
                            : "text-[#38BDF8]"
                        }`}
                      >
                        {(comparisonStats.absolute_change ?? 0) >= 0 ? "+" : ""}
                        {comparisonStats.absolute_change}
                        {comparisonStats.percent_change !== null
                          ? ` (${comparisonStats.percent_change > 0 ? "+" : ""}${comparisonStats.percent_change}%)`
                          : ""}
                      </div>
                    </div>
                  </div>
                )}

                {comparisonStats.area_a_km2 != null && comparisonStats.area_b_km2 != null && (
                  <div className="rounded-xl bg-[#072038]/90 p-3 border border-[#38BDF8]/25 text-[16px]">
                    <div className="font-bold text-[#EEF7FF]">
                      {comparisonStats.area_metric_label}
                    </div>
                    <div className="mt-1 flex justify-between font-mono-tech text-[#B0D4EC]">
                      <span>{(comparisonStats.area_a_km2 / 1e6).toFixed(2)}M km²</span>
                      <span>→</span>
                      <span>{(comparisonStats.area_b_km2 / 1e6).toFixed(2)}M km²</span>
                      <span className="font-bold text-[#FB923C]">
                        {comparisonStats.area_change_pct}%
                      </span>
                    </div>
                  </div>
                )}

                <p className="text-[16px] leading-relaxed text-[#B0D4EC]">
                  {comparisonStats.notes}
                </p>
              </div>
            )}
          </section>
        )}

        {/* Scientific Legend */}
        <section className="rounded-2xl border border-[#38BDF8]/25 bg-[#0A2A48]/80 p-4">
          <div className="flex items-center justify-between text-[19px] font-bold text-[#EEF7FF]">
            <span>{isSimple ? "Color Guide" : "Legend & Scale"}</span>
            {!isSimple && (
              <span className="font-mono-tech text-[16px] text-[#B0D4EC]">{layer.units}</span>
            )}
          </div>

          {layer.legend_stops.length > 0 && (
            <div className="mt-3">
              <div className="flex h-4 w-full overflow-hidden rounded-full border border-white/20">
                {layer.legend_stops.map((st, idx) => (
                  <div
                    key={idx}
                    style={{ backgroundColor: st.color }}
                    className="flex-1"
                    title={st.label}
                  />
                ))}
              </div>
              {isSimple && simple ? (
                <div className="mt-2 flex justify-between gap-2 text-[15px] font-bold text-[#B0D4EC]">
                  <span>{simple.legendSimpleLow}</span>
                  <span>{simple.legendSimpleHigh}</span>
                </div>
              ) : (
                <div className="mt-2 flex justify-between gap-1 text-[14px] font-mono-tech text-[#B0D4EC]">
                  {layer.legend_stops.map((st, idx) => (
                    <span key={idx} className="text-center leading-tight">
                      {st.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#38BDF8]/20 pt-3 text-[16px]">
            <div>
              <span className="text-[#B0D4EC] block">
                {isSimple ? "Picture Date" : "Observation Date"}
              </span>
              <span className="font-mono-tech font-bold text-[18px] text-[#EEF7FF]">
                {activeEntry?.actualObservationDate || layer.default_date || "—"}
              </span>
            </div>
            <div>
              <span className="text-[#B0D4EC] block">
                {isSimple ? "Years Covered" : "Coverage"}
              </span>
              <span className="font-mono-tech font-bold text-[18px] text-[#EEF7FF]">
                {layer.observation_start?.slice(0, 4)}–{layer.observation_end?.slice(0, 4)}
              </span>
            </div>
          </div>
        </section>

        {/* Observed / Reanalysed Time-Series Chart */}
        <section className="rounded-2xl border border-[#38BDF8]/25 bg-[#0A2A48]/85 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[19px] font-bold text-[#EEF7FF]">
              <Activity className="w-5 h-5 text-[#22D3EE]" />
              <span>{isSimple ? "How It Changes Over Time" : "Historical Time Series"}</span>
            </div>
            {selectedPoint && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0891B2]/25 px-3 py-1 font-mono-tech text-[15px] text-[#67E8F9]">
                <MapPin className="w-4 h-4" />
                {selectedPoint.lat.toFixed(1)}°, {selectedPoint.lon.toFixed(1)}°
              </span>
            )}
          </div>

          {timeseriesLoading && (
            <div className="py-12 text-center text-[18px] text-[#B0D4EC]">
              {isSimple ? "Loading planet chart…" : "Extracting scientific time series…"}
            </div>
          )}

          {!timeseriesLoading && timeseriesError && (
            <div className="mt-2.5 rounded-xl bg-[#072038]/85 p-3.5 text-[16px] text-[#B0D4EC]">
              {timeseriesError}
            </div>
          )}

          {!timeseriesLoading && timeseries && chartOption && (
            <>
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[15px] text-[#B0D4EC]">
                <span>{isSimple && simple ? simple.chartLabel : timeseries.variable}</span>
                {!isSimple && <EpistemicBadge type={timeseries.epistemic_type} />}
              </div>
              <EChartBox option={chartOption} height={220} className="mt-2" />
              {!isSimple && (
                <div className="mt-1.5 text-[15px] text-[#B0D4EC]">
                  Source: {timeseries.source} ({timeseries.actual_observation_range})
                </div>
              )}
            </>
          )}

          <p className="mt-2.5 text-[15px] text-[#B0D4EC] italic">
            {isSimple
              ? "Tip: Click anywhere on the spinning Earth to check that exact spot!"
              : "Tip: Click anywhere on the 3D globe to sample coordinate-level data."}
          </p>
        </section>

        {/* Kid-Friendly Cool Fact OR Technical Methodology */}
        {isSimple ? (
          <section className="rounded-2xl border border-[#34D399]/35 bg-[#092C44]/85 p-4 space-y-2.5 text-[17px]">
            <div className="flex items-center gap-2 font-bold text-[#6EE7B7]">
              <Lightbulb className="w-5 h-5 text-[#FBBF24]" />
              <span>Cool Planet Fact</span>
            </div>
            <p className="text-[17px] leading-relaxed text-[#EEF7FF]">
              {simple?.funFact || layer.measurement}
            </p>
            <button
              type="button"
              onClick={() => setAudienceMode("technical")}
              className="mt-1 inline-flex items-center gap-1.5 rounded-xl border border-[#38BDF8]/35 bg-[#0B2E4F] px-3 py-1.5 text-[15px] font-bold text-[#67E8F9] hover:bg-[#113D66] cursor-pointer"
            >
              Want sensor formulas &amp; citations? Switch to Technical Mode →
            </button>
          </section>
        ) : (
          <section className="rounded-2xl border border-[#38BDF8]/25 bg-[#0A2A48]/80 p-4 space-y-2.5 text-[17px]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#EEF7FF] inline-flex items-center gap-2">
                <Info className="w-5 h-5 text-[#22D3EE]" />
                Methodology &amp; Limitations
              </span>
              <button
                type="button"
                onClick={() => openProvenanceModal(layer.provenance_id)}
                className="inline-flex items-center gap-1.5 text-[16px] font-bold text-[#38BDF8] hover:underline cursor-pointer"
              >
                <span>Full Citation</span>
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[16px] leading-relaxed text-[#B0D4EC]">{layer.methodology}</p>
            <div className="rounded-xl bg-[#072038]/85 p-3 text-[16px] text-[#B0D4EC]">
              <strong className="text-[#EEF7FF]">Limitations:</strong> {layer.limitations}
            </div>
            <div className="text-[15px] font-mono-tech text-[#B0D4EC]">
              Provider: {layer.source} · {layer.product_version}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
