import { useMemo } from "react";
import { BookOpen, Clock, Globe, Layers, Sparkles } from "lucide-react";
import { useAtlasStore } from "../../store/useAtlasStore";
import { SIMPLE_PALEO_COPY } from "../../data/layerCopy";
import { EChartBox } from "../charts/EChartBox";
import { EpistemicBadge } from "../shared/EpistemicBadge";

export function PaleoWorkspace() {
  const mode = useAtlasStore((s) => s.mode);
  const audienceMode = useAtlasStore((s) => s.audienceMode);
  const paleoPeriods = useAtlasStore((s) => s.paleoPeriods);
  const selectedPaleoPeriodId = useAtlasStore((s) => s.selectedPaleoPeriodId);
  const setSelectedPaleoPeriod = useAtlasStore((s) => s.setSelectedPaleoPeriod);
  const showPaleoCoastlines = useAtlasStore((s) => s.showPaleoCoastlines);
  const setShowPaleoCoastlines = useAtlasStore((s) => s.setShowPaleoCoastlines);
  const showPaleoOverlays = useAtlasStore((s) => s.showPaleoOverlays);
  const setShowPaleoOverlays = useAtlasStore((s) => s.setShowPaleoOverlays);
  const paleoTimeseries = useAtlasStore((s) => s.paleoTimeseries);
  const isSimple = audienceMode === "simple";

  const period = paleoPeriods.find((p) => p.id === selectedPaleoPeriodId) || paleoPeriods[0];

  const iceCoreOption = useMemo(() => {
    if (!paleoTimeseries) return null;
    const co2Data = paleoTimeseries.co2_record.map((p) => [p.age_ka, p.value]);
    const tempData = paleoTimeseries.temp_record.map((p) => [p.age_ka, p.value]);
    const ch4Data = paleoTimeseries.ch4_record.map((p) => [p.age_ka, p.value]);

    const co2Name = isSimple ? "Sky CO₂ (ppm)" : "CO₂ (ppm)";
    const tempName = isSimple ? "Earth Temp (°C)" : "Dome C ΔT (°C)";

    const series: Record<string, unknown>[] = [
      {
        name: co2Name,
        type: "line",
        yAxisIndex: 0,
        data: co2Data,
        showSymbol: false,
        lineStyle: { color: "#34D399", width: 2.2 },
      },
      {
        name: tempName,
        type: "line",
        yAxisIndex: 1,
        data: tempData,
        showSymbol: false,
        lineStyle: { color: "#22D3EE", width: 1.8 },
      },
    ];
    if (!isSimple) {
      series.splice(1, 0, {
        name: "CH₄ (ppb / 5)",
        type: "line",
        yAxisIndex: 0,
        data: ch4Data.map(([k, v]) => [k, Number((v / 5).toFixed(1))]),
        showSymbol: false,
        lineStyle: { color: "#818CF8", width: 1.7 },
      });
    }

    return {
      tooltip: {
        trigger: "axis",
        backgroundColor: "#05192D",
        borderColor: "rgba(56, 189, 248, 0.35)",
        textStyle: { color: "#EEF7FF", fontSize: 15 },
      },
      legend: {
        top: 0,
        left: "center",
        textStyle: { color: "#EEF7FF", fontSize: 13 },
        data: isSimple ? [co2Name, tempName] : [co2Name, "CH₄ (ppb / 5)", tempName],
      },
      grid: { top: 44, right: 56, bottom: 44, left: 56 },
      xAxis: {
        type: "value",
        name: isSimple ? "Thousands of Years Ago" : "kyr BP",
        nameLocation: "middle",
        nameGap: 25,
        nameTextStyle: { color: "#B0D4EC", fontSize: 13 },
        inverse: true,
        min: 0,
        max: 800,
        axisLabel: { color: "#B0D4EC", fontSize: 13 },
      },
      yAxis: [
        {
          type: "value",
          name: "CO₂ (ppm)",
          position: "left",
          nameLocation: "middle",
          nameGap: 38,
          nameTextStyle: { color: "#34D399", fontSize: 13 },
          min: 120,
          max: 320,
          axisLabel: { color: "#B0D4EC", fontSize: 13 },
          splitLine: { lineStyle: { color: "rgba(56,189,248,0.14)" } },
        },
        {
          type: "value",
          name: "Temp (°C)",
          position: "right",
          nameLocation: "middle",
          nameGap: 36,
          nameTextStyle: { color: "#22D3EE", fontSize: 13 },
          min: -12,
          max: 6,
          axisLabel: { color: "#B0D4EC", fontSize: 13 },
          splitLine: { show: false },
        },
      ],
      series,
    };
  }, [paleoTimeseries, isSimple]);

  if (mode !== "time" || !period) return null;

  const simple = SIMPLE_PALEO_COPY[period.id];

  return (
    <>
      {/* Left Geological Dossier */}
      <aside
        data-testid="paleo-dossier"
        className="atlas-panel paper-grain fixed left-3 top-22 bottom-40 z-20 flex w-[450px] max-w-[calc(100vw-24px)] flex-col rounded-3xl overflow-hidden"
      >
        <div className="border-b border-[#38BDF8]/25 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {isSimple ? (
              <span className="inline-block rounded-full bg-[#6366F1]/25 border border-[#818CF8]/40 px-2.5 py-0.5 text-[14px] font-bold text-[#C7D2FE]">
                Time Machine Chapter
              </span>
            ) : (
              <EpistemicBadge type={period.epistemic_type} />
            )}
            <span className="font-mono-tech text-[16px] font-bold text-[#A5B4FC] whitespace-nowrap">
              {isSimple && simple ? simple.age : period.age_label}
            </span>
          </div>
          <h2 className="font-display text-[28px] font-bold text-[#EEF7FF] mt-1.5 leading-tight">
            {isSimple && simple ? simple.title : period.name}
          </h2>
          <p className="text-[17px] font-bold text-[#B0D4EC]">
            {isSimple ? period.name : period.epoch}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto atlas-scroll p-5 space-y-4">
          <p className="text-[18px] leading-relaxed text-[#EEF7FF]">
            {isSimple && simple ? simple.story : period.summary}
          </p>

          {/* Globe Layer Toggles */}
          <div className="rounded-2xl border border-[#38BDF8]/25 bg-[#0A2A48]/80 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-[18px] font-bold text-[#EEF7FF]">
              <Globe className="w-5 h-5 text-[#818CF8]" />
              <span>
                {isSimple ? "Ancient World Layers" : "Reconstructed Globe Layers"}
              </span>
            </div>
            <label className="flex items-center justify-between text-[17px] text-[#EEF7FF] cursor-pointer">
              <span>
                {isSimple
                  ? "Ancient Continents & Shorelines"
                  : `GPlates PALEOMAP Coastlines (${period.gplates_age_ma} Ma)`}
              </span>
              <input
                type="checkbox"
                checked={showPaleoCoastlines}
                onChange={(e) => setShowPaleoCoastlines(e.target.checked)}
                className="w-4 h-4 accent-[#818CF8]"
              />
            </label>
            <label className="flex items-center justify-between text-[17px] text-[#EEF7FF] cursor-pointer">
              <span>
                {isSimple
                  ? "Ice Caps & Ancient Green Belts"
                  : "Ice-Sheet / Climate Zone Overlays"}
              </span>
              <input
                type="checkbox"
                checked={showPaleoOverlays}
                onChange={(e) => setShowPaleoOverlays(e.target.checked)}
                className="w-4 h-4 accent-[#818CF8]"
              />
            </label>
            <p className="text-[15px] text-[#B0D4EC] pt-2 border-t border-[#38BDF8]/20">
              {isSimple
                ? period.continental_configuration
                : `${period.continental_configuration} Surface relief and epoch biomes are reconstructed from GPlates PALEOMAP plates & paleoclimate belts (no satellite imagery).`}
            </p>
          </div>

          {/* Proxy Metrics Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#38BDF8]/25 bg-[#0A2A48]/80 p-3">
              <div className="text-[15px] text-[#B0D4EC]">
                {isSimple ? "Planet Warmth" : "Global ΔT (rel. PI)"}
              </div>
              <div className="font-mono-tech text-[22px] font-bold text-[#EEF7FF]">
                {period.global_temp_anomaly_c !== null
                  ? `${period.global_temp_anomaly_c > 0 ? "+" : ""}${period.global_temp_anomaly_c} °C`
                  : "N/A"}
              </div>
              <div className="text-[14px] text-[#B0D4EC] mt-0.5">
                {isSimple && simple ? simple.tempNote : period.temp_uncertainty_c}
              </div>
            </div>
            <div className="rounded-xl border border-[#38BDF8]/25 bg-[#0A2A48]/80 p-3">
              <div className="text-[15px] text-[#B0D4EC]">
                {isSimple ? "CO₂ in Sky" : "Atmospheric CO₂"}
              </div>
              <div className="font-mono-tech text-[22px] font-bold text-[#34D399]">
                {period.co2_ppm !== null ? `${Math.round(period.co2_ppm)} ppm` : "Unavailable"}
              </div>
              <div className="text-[14px] text-[#B0D4EC] mt-0.5">
                {isSimple ? "Heat-trapping gas" : period.co2_uncertainty_ppm}
              </div>
            </div>
            <div className="rounded-xl border border-[#38BDF8]/25 bg-[#0A2A48]/80 p-3">
              <div className="text-[15px] text-[#B0D4EC]">
                {isSimple ? "Methane Gas" : "Atmospheric CH₄"}
              </div>
              <div className="font-mono-tech text-[22px] font-bold text-[#A5B4FC]">
                {period.ch4_ppb !== null ? `${Math.round(period.ch4_ppb)} ppb` : "Unavailable"}
              </div>
              <div className="text-[14px] text-[#B0D4EC] mt-0.5">
                {isSimple
                  ? period.ch4_ppb !== null
                    ? "Ancient air bubbles"
                    : "Too ancient for ice cores"
                  : period.ch4_uncertainty_ppb}
              </div>
            </div>
            <div className="rounded-xl border border-[#38BDF8]/25 bg-[#0A2A48]/80 p-3">
              <div className="text-[15px] text-[#B0D4EC]">
                {isSimple ? "Ocean Height" : "Eustatic Sea Level"}
              </div>
              <div className="font-mono-tech text-[22px] font-bold text-[#22D3EE]">
                {period.sea_level_m !== null
                  ? `${period.sea_level_m > 0 ? "+" : ""}${period.sea_level_m} m`
                  : "N/A"}
              </div>
              <div className="text-[14px] text-[#B0D4EC] mt-0.5">
                {isSimple && simple ? simple.seaNote : period.sea_level_uncertainty_m}
              </div>
            </div>
          </div>

          {/* Variable-specific Layer Availability (Technical Mode) */}
          {!isSimple && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-[18px] font-bold text-[#EEF7FF]">
                <Layers className="w-5 h-5 text-[#818CF8]" />
                <span>Period Proxy &amp; Model Layers</span>
              </div>
              {period.available_layers.map((lyr) => (
                <div
                  key={lyr.id}
                  className="rounded-xl border border-[#38BDF8]/25 bg-[#0A2A48]/80 p-3 text-[17px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#EEF7FF]">{lyr.name}</span>
                    <EpistemicBadge type={lyr.epistemic_type} />
                  </div>
                  <div className="mt-1 text-[16px] text-[#B0D4EC]">
                    {lyr.methodology} · <span className="font-bold text-[#EEF7FF]">{lyr.source}</span>
                  </div>
                  <div className="mt-1 text-[15px] text-[#B0D4EC] italic">{lyr.notes}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Right EPICA 800kyr Ice Core & Evidence Card */}
      <aside className="atlas-panel paper-grain fixed right-3 top-22 bottom-40 z-20 hidden lg:flex w-[465px] flex-col rounded-3xl overflow-hidden">
        <div className="border-b border-[#38BDF8]/25 px-5 py-4 flex items-center gap-2.5">
          {isSimple ? (
            <Sparkles className="w-5 h-5 text-[#FBBF24]" />
          ) : (
            <BookOpen className="w-5 h-5 text-[#818CF8]" />
          )}
          <div>
            <h3 className="font-display text-[22px] font-bold text-[#EEF7FF]">
              {isSimple ? "800,000 Years of Ancient Air!" : "800,000-Year Ice Core Archive"}
            </h3>
            <p className="text-[15px] text-[#B0D4EC]">
              {isSimple
                ? "Tiny air bubbles trapped deep inside Antarctic ice"
                : "NOAA NCEI EPICA Dome C · Direct Ancient Air & δD"}
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto atlas-scroll p-5 space-y-4">
          {iceCoreOption && <EChartBox option={iceCoreOption} height={250} />}

          {isSimple ? (
            <div className="rounded-xl bg-[#072038]/85 border border-[#34D399]/30 p-3.5 text-[16px] text-[#B0D4EC]">
              <strong className="text-[#6EE7B7]">How Do Scientists Know This?</strong> Satellites
              didn’t exist back then! Instead, explorers drill deep frozen ice tubes in Antarctica
              and examine fossil leaves and ocean shells to reconstruct Earth’s ancient weather.
            </div>
          ) : (
            <div className="rounded-xl bg-[#072038]/85 border border-[#38BDF8]/25 p-3.5 text-[16px] text-[#B0D4EC]">
              <strong className="text-[#EEF7FF]">Scientific Integrity Note:</strong> Satellite
              observations do not exist before 1978. All values in this mode derive from physical
              paleo-archives (ice cores, marine sediment isotopes, fossil leaves, coral terraces) or
              coupled PMIP4/DeepMIP paleoclimate models.
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-[18px] font-bold text-[#EEF7FF]">
              {isSimple ? "Cool Facts From This Time" : "Evidence & Proxies"}
            </h4>
            <ul className="list-disc pl-5 space-y-1.5 text-[16px] text-[#B0D4EC]">
              {(isSimple && simple ? simple.bullets : period.scientific_evidence).map((ev, i) => (
                <li key={i}>{ev}</li>
              ))}
            </ul>
          </div>

          {!isSimple && (
            <div className="space-y-1.5 border-t border-[#38BDF8]/25 pt-3">
              <h4 className="text-[18px] font-bold text-[#EEF7FF]">Key Citations</h4>
              {period.citations.map((cit, i) => (
                <p key={i} className="text-[15px] text-[#B0D4EC]">
                  • {cit}
                </p>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Bottom Geological Epoch Scrubber */}
      <div
        data-testid="paleo-timeline"
        className="atlas-panel fixed bottom-3 left-3 right-3 z-20 mx-auto max-w-[1320px] rounded-3xl px-5 py-3.5"
      >
        <div className="flex items-center gap-2 mb-2.5 text-[18px] font-bold text-[#EEF7FF]">
          <Clock className="w-5 h-5 text-[#818CF8]" />
          <span>
            {isSimple
              ? "Pick an Ancient Earth Chapter"
              : "Geological & Paleoclimate Timeline"}
          </span>
          <span className="ml-auto font-mono-tech text-[17px] text-[#B0D4EC]">
            90 Ma → 6 ka
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {[...paleoPeriods].reverse().map((p) => {
            const active = p.id === period.id;
            const pSimple = SIMPLE_PALEO_COPY[p.id];
            return (
              <button
                key={p.id}
                type="button"
                data-testid={`paleo-period-${p.id}`}
                onClick={() => setSelectedPaleoPeriod(p.id)}
                className={`rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                  active
                    ? "border-[#818CF8] bg-gradient-to-r from-[#4F46E5] to-[#0891B2] text-white shadow-sm"
                    : "border-[#38BDF8]/30 bg-[#0A2A48]/85 text-[#EEF7FF] hover:bg-[#113D66]"
                }`}
              >
                <div className="font-mono-tech text-[14px] opacity-90">
                  {p.age_label.split(" ")[0]} {p.age_label.includes("million") ? "Ma" : "ka"}
                </div>
                <div className="text-[15px] leading-tight font-bold line-clamp-2">
                  {isSimple && pSimple
                    ? pSimple.title.replace(/!$/, "")
                    : p.name.split(" (")[0]}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
