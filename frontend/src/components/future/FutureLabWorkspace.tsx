import { useMemo, useState } from "react";
import { AlertTriangle, Flame, Play, RefreshCw, Sparkles, Trees } from "lucide-react";
import { useAtlasStore } from "../../store/useAtlasStore";
import { EChartBox } from "../charts/EChartBox";
import { EpistemicBadge } from "../shared/EpistemicBadge";

type ChartTab = "temperature" | "concentrations" | "emissions" | "restoration" | "assumptions";

export function FutureLabWorkspace() {
  const mode = useAtlasStore((s) => s.mode);
  const audienceMode = useAtlasStore((s) => s.audienceMode);
  const scenarioDraft = useAtlasStore((s) => s.scenarioDraft);
  const updateScenarioDraft = useAtlasStore((s) => s.updateScenarioDraft);
  const executeScenario = useAtlasStore((s) => s.executeScenario);
  const scenarioRunning = useAtlasStore((s) => s.scenarioRunning);
  const scenarioError = useAtlasStore((s) => s.scenarioError);
  const activeScenarioResults = useAtlasStore((s) => s.activeScenarioResults);
  const savedScenarios = useAtlasStore((s) => s.savedScenarios);
  const activeScenarioId = useAtlasStore((s) => s.activeScenarioId);
  const selectSavedScenario = useAtlasStore((s) => s.selectSavedScenario);
  const futureGlobeTarget = useAtlasStore((s) => s.futureGlobeTarget);
  const setFutureGlobeTarget = useAtlasStore((s) => s.setFutureGlobeTarget);
  const futureGlobeYear = useAtlasStore((s) => s.futureGlobeYear);
  const setFutureGlobeYear = useAtlasStore((s) => s.setFutureGlobeYear);

  const [tab, setTab] = useState<ChartTab>("temperature");
  const isSimple = audienceMode === "simple";
  const activeTab: ChartTab = isSimple && tab === "assumptions" ? "temperature" : tab;

  const tempChartOption = useMemo(() => {
    if (!activeScenarioResults) return null;
    const yrs = activeScenarioResults.years_timebounds;
    const base = activeScenarioResults.series.temperature_anomaly.baseline;
    const scen = activeScenarioResults.series.temperature_anomaly.scenario;

    const baseName = isSimple ? "If We Don’t Change" : "Baseline Median";
    const scenName = isSimple ? "With Your Plan" : "Scenario Median";

    const series: Record<string, unknown>[] = [];
    if (!isSimple) {
      series.push(
        {
          name: "Scenario 5–95% CI",
          type: "line",
          data: scen.p95,
          showSymbol: false,
          lineStyle: { opacity: 0.35, type: "dashed", color: "#38BDF8" },
        },
        {
          name: "Scenario p05",
          type: "line",
          data: scen.p05,
          showSymbol: false,
          lineStyle: { opacity: 0.35, type: "dashed", color: "#38BDF8" },
        }
      );
    }
    series.push(
      {
        name: baseName,
        type: "line",
        data: base.median,
        showSymbol: false,
        lineStyle: { color: "#FB923C", width: 2.5 },
      },
      {
        name: scenName,
        type: "line",
        data: scen.median,
        showSymbol: false,
        lineStyle: { color: "#34D399", width: 2.8 },
        markLine: {
          silent: true,
          symbol: "none",
          lineStyle: { color: "#818CF8", type: "dotted" },
          label: { position: "insideEndTop", formatter: "{b}", color: "#C7D2FE", fontSize: 13 },
          data: [{ yAxis: 1.5, name: "1.5°C" }, { yAxis: 2.0, name: "2.0°C" }],
        },
      }
    );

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
        data: isSimple
          ? [baseName, scenName]
          : ["Baseline Median", "Scenario Median", "Scenario 5–95% CI"],
      },
      grid: { top: 44, right: 26, bottom: 30, left: 56 },
      xAxis: { type: "category", data: yrs, axisLabel: { color: "#B0D4EC", fontSize: 13 } },
      yAxis: {
        type: "value",
        name: "Temp (°C)",
        position: "left",
        nameLocation: "middle",
        nameGap: 38,
        nameTextStyle: { color: "#B0D4EC", fontSize: 13 },
        axisLabel: { color: "#B0D4EC", fontSize: 13 },
        splitLine: { lineStyle: { color: "rgba(56,189,248,0.14)" } },
      },
      series,
    };
  }, [activeScenarioResults, isSimple]);

  const concChartOption = useMemo(() => {
    if (!activeScenarioResults) return null;
    const yrs = activeScenarioResults.years_timebounds;
    const co2Base = activeScenarioResults.series.co2_concentration.baseline;
    const co2Scen = activeScenarioResults.series.co2_concentration.scenario;
    const ch4Base = activeScenarioResults.series.ch4_concentration.baseline;
    const ch4Scen = activeScenarioResults.series.ch4_concentration.scenario;
    const lCo2B = isSimple ? "CO₂ Old Path" : "CO₂ Baseline (ppm)";
    const lCo2S = isSimple ? "CO₂ Your Plan" : "CO₂ Scenario (ppm)";
    const lCh4B = isSimple ? "CH₄ Old Path" : "CH₄ Baseline (ppb)";
    const lCh4S = isSimple ? "CH₄ Your Plan" : "CH₄ Scenario (ppb)";
    return {
      tooltip: { trigger: "axis", backgroundColor: "#05192D", borderColor: "rgba(56,189,248,0.35)", textStyle: { color: "#EEF7FF", fontSize: 15 } },
      legend: {
        top: 0,
        left: "center",
        textStyle: { color: "#EEF7FF", fontSize: 13 },
        data: [lCo2B, lCo2S, lCh4B, lCh4S],
      },
      grid: { top: 48, right: 60, bottom: 30, left: 60 },
      xAxis: { type: "category", data: yrs, axisLabel: { color: "#B0D4EC", fontSize: 13 } },
      yAxis: [
        { type: "value", name: "CO₂ (ppm)", position: "left", nameLocation: "middle", nameGap: 42, nameTextStyle: { color: "#34D399", fontSize: 13 }, scale: true, axisLabel: { color: "#B0D4EC", fontSize: 13 }, splitLine: { lineStyle: { color: "rgba(56,189,248,0.14)" } } },
        { type: "value", name: "CH₄ (ppb)", position: "right", nameLocation: "middle", nameGap: 42, nameTextStyle: { color: "#22D3EE", fontSize: 13 }, scale: true, axisLabel: { color: "#B0D4EC", fontSize: 13 }, splitLine: { show: false } },
      ],
      series: [
        { name: lCo2B, type: "line", yAxisIndex: 0, data: co2Base.median, showSymbol: false, lineStyle: { color: "#FB923C", width: 2.4 } },
        { name: lCo2S, type: "line", yAxisIndex: 0, data: co2Scen.median, showSymbol: false, lineStyle: { color: "#34D399", width: 2.6 } },
        { name: lCh4B, type: "line", yAxisIndex: 1, data: ch4Base.median, showSymbol: false, lineStyle: { color: "#A5B4FC", width: 1.8, type: "dashed" } },
        { name: lCh4S, type: "line", yAxisIndex: 1, data: ch4Scen.median, showSymbol: false, lineStyle: { color: "#22D3EE", width: 2.0, type: "dashed" } },
      ],
    };
  }, [activeScenarioResults, isSimple]);

  const emissionsChartOption = useMemo(() => {
    if (!activeScenarioResults) return null;
    const yrs = activeScenarioResults.years_timepoints;
    const em = activeScenarioResults.series.emissions;
    const cum = activeScenarioResults.series.cumulative_co2;
    return {
      tooltip: { trigger: "axis", backgroundColor: "#05192D", borderColor: "rgba(56,189,248,0.35)", textStyle: { color: "#EEF7FF", fontSize: 15 } },
      legend: {
        top: 0,
        left: "center",
        textStyle: { color: "#EEF7FF", fontSize: 13 },
        data: ["CO₂ Base (Gt/yr)", "CO₂ Scen (Gt/yr)", "Cum. CO₂ Base", "Cum. CO₂ Scen"],
      },
      grid: { top: 48, right: 62, bottom: 30, left: 60 },
      xAxis: { type: "category", data: yrs, axisLabel: { color: "#B0D4EC", fontSize: 13 } },
      yAxis: [
        { type: "value", name: "GtCO₂/yr", position: "left", nameLocation: "middle", nameGap: 42, nameTextStyle: { color: "#34D399", fontSize: 13 }, axisLabel: { color: "#B0D4EC", fontSize: 13 }, splitLine: { lineStyle: { color: "rgba(56,189,248,0.14)" } } },
        { type: "value", name: "Total Gt", position: "right", nameLocation: "middle", nameGap: 44, nameTextStyle: { color: "#22D3EE", fontSize: 13 }, scale: true, axisLabel: { color: "#B0D4EC", fontSize: 13 }, splitLine: { show: false } },
      ],
      series: [
        { name: "CO₂ Base (Gt/yr)", type: "line", yAxisIndex: 0, data: em.co2_total_baseline, showSymbol: false, lineStyle: { color: "#FB923C", width: 2.4 } },
        { name: "CO₂ Scen (Gt/yr)", type: "line", yAxisIndex: 0, data: em.co2_total_scenario, showSymbol: false, lineStyle: { color: "#34D399", width: 2.6 } },
        { name: "Cum. CO₂ Base", type: "line", yAxisIndex: 1, data: cum.baseline, showSymbol: false, lineStyle: { color: "#A5B4FC", width: 1.8, type: "dotted" } },
        { name: "Cum. CO₂ Scen", type: "line", yAxisIndex: 1, data: cum.scenario, showSymbol: false, lineStyle: { color: "#22D3EE", width: 2.0, type: "dotted" } },
      ],
    };
  }, [activeScenarioResults]);

  const restorationChartOption = useMemo(() => {
    if (!activeScenarioResults) return null;
    const yrs = activeScenarioResults.years_timepoints;
    const rest = activeScenarioResults.series.forest_restoration;
    const erfBase = activeScenarioResults.series.effective_radiative_forcing.baseline;
    const erfScen = activeScenarioResults.series.effective_radiative_forcing.scenario;
    return {
      tooltip: { trigger: "axis", backgroundColor: "#05192D", borderColor: "rgba(56,189,248,0.35)", textStyle: { color: "#EEF7FF", fontSize: 15 } },
      legend: {
        top: 0,
        left: "center",
        textStyle: { color: "#EEF7FF", fontSize: 13 },
        data: isSimple
          ? ["Forest CO₂ Capture (Gt/yr)", "Cum. Capture"]
          : ["Forest CDR (GtCO₂/yr)", "Cum. CDR (GtCO₂)", "ERF Base (W/m²)", "ERF Scen (W/m²)"],
      },
      grid: { top: 48, right: 56, bottom: 30, left: 60 },
      xAxis: { type: "category", data: yrs, axisLabel: { color: "#B0D4EC", fontSize: 13 } },
      yAxis: [
        { type: "value", name: "GtCO₂/yr", position: "left", nameLocation: "middle", nameGap: 42, nameTextStyle: { color: "#34D399", fontSize: 13 }, axisLabel: { color: "#B0D4EC", fontSize: 13 }, splitLine: { lineStyle: { color: "rgba(56,189,248,0.14)" } } },
        { type: "value", name: isSimple ? "Index" : "W/m²", position: "right", nameLocation: "middle", nameGap: 38, nameTextStyle: { color: "#22D3EE", fontSize: 13 }, axisLabel: { color: "#B0D4EC", fontSize: 13 }, splitLine: { show: false } },
      ],
      series: isSimple
        ? [
            { name: "Forest CO₂ Capture (Gt/yr)", type: "bar", yAxisIndex: 0, data: rest.annual_removal_gtco2_yr, itemStyle: { color: "rgba(52, 211, 153, 0.7)" } },
            { name: "Cum. Capture", type: "line", yAxisIndex: 1, data: rest.cumulative_removal_gtco2.map((v) => Number((v / 20).toFixed(2))), showSymbol: false, lineStyle: { color: "#34D399", width: 2.2, type: "dashed" } },
          ]
        : [
            { name: "Forest CDR (GtCO₂/yr)", type: "bar", yAxisIndex: 0, data: rest.annual_removal_gtco2_yr, itemStyle: { color: "rgba(52, 211, 153, 0.65)" } },
            { name: "Cum. CDR (GtCO₂)", type: "line", yAxisIndex: 1, data: rest.cumulative_removal_gtco2.map((v) => Number((v / 20).toFixed(2))), showSymbol: false, lineStyle: { color: "#34D399", width: 2.0, type: "dashed" } },
            { name: "ERF Base (W/m²)", type: "line", yAxisIndex: 1, data: erfBase.median.slice(0, yrs.length), showSymbol: false, lineStyle: { color: "#FB923C", width: 2.4 } },
            { name: "ERF Scen (W/m²)", type: "line", yAxisIndex: 1, data: erfScen.median.slice(0, yrs.length), showSymbol: false, lineStyle: { color: "#22D3EE", width: 2.4 } },
          ],
    };
  }, [activeScenarioResults, isSimple]);

  if (mode !== "future") return null;

  return (
    <>
      {/* Left Climate Scenario Controls */}
      <aside
        data-testid="future-controls"
        className="atlas-panel paper-grain fixed left-3 top-22 bottom-4 z-20 flex w-[445px] max-w-[calc(100vw-24px)] flex-col rounded-3xl overflow-hidden"
      >
        <div className="border-b border-[#38BDF8]/25 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Flame className="w-6 h-6 text-[#FB923C]" />
            <div>
              <h2 className="font-display text-[23px] font-bold text-[#EEF7FF]">
                {isSimple ? "Build Earth’s Future!" : "Climate Scenario Lab"}
              </h2>
              <p className="text-[15px] text-[#B0D4EC]">
                {isSimple
                  ? "Move the sliders below to design a cooler planet"
                  : "FaIR v2.2.5 Emissions-Driven Ensemble"}
              </p>
            </div>
          </div>
          {!isSimple && <EpistemicBadge type="MODELLED" />}
        </div>

        <div className="flex-1 overflow-y-auto atlas-scroll p-5 space-y-4 text-[17px]">
          {/* Name & Baseline SSP */}
          <div className="space-y-3">
            <label className="block font-bold text-[#B0D4EC] text-[16px]">
              {isSimple ? "Name Your Future Plan" : "Scenario Title"}
              <input
                type="text"
                value={scenarioDraft.name}
                onChange={(e) => updateScenarioDraft({ name: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#38BDF8]/35 bg-[#082440] px-3 py-2 text-[17px] text-[#EEF7FF]"
              />
            </label>
            <label className="block font-bold text-[#B0D4EC] text-[16px]">
              {isSimple ? "Compare Against Which World?" : "Baseline Reference Pathway (RCMIP)"}
              <select
                aria-label="Baseline Reference Pathway"
                value={scenarioDraft.baseline_pathway}
                onChange={(e) => updateScenarioDraft({ baseline_pathway: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#38BDF8]/35 bg-[#082440] px-3 py-2 text-[17px] font-bold text-[#EEF7FF]"
              >
                <option value="ssp119">
                  {isSimple
                    ? "SSP1-1.9 (Super-Clean Green World)"
                    : "SSP1-1.9 (1.5°C Sustainability)"}
                </option>
                <option value="ssp126">
                  {isSimple ? "SSP1-2.6 (Low Pollution Path)" : "SSP1-2.6 (Low Emissions)"}
                </option>
                <option value="ssp245">
                  {isSimple
                    ? "SSP2-4.5 (Usual Path · Default)"
                    : "SSP2-4.5 (Middle of the Road · Default)"}
                </option>
                <option value="ssp370">
                  {isSimple ? "SSP3-7.0 (Hot & Smoky Path)" : "SSP3-7.0 (High Emissions)"}
                </option>
                <option value="ssp585">
                  {isSimple ? "SSP5-8.5 (Heavy Fossil Fuels)" : "SSP5-8.5 (Fossil-Fueled Growth)"}
                </option>
              </select>
            </label>
          </div>

          {/* Explicit Start / Target / End Years */}
          <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-[#38BDF8]/25 bg-[#0A2A48]/80 p-3">
            <label className="text-[15px] font-bold text-[#B0D4EC]">
              {isSimple ? "Starts" : "Start Year"}
              <input
                type="number"
                min={2020}
                max={2040}
                value={scenarioDraft.start_year}
                onChange={(e) => updateScenarioDraft({ start_year: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-[#38BDF8]/35 bg-[#082440] px-2 py-1.5 font-mono-tech text-[17px] text-[#EEF7FF]"
              />
            </label>
            <label className="text-[15px] font-bold text-[#B0D4EC]">
              {isSimple ? "Goal Year" : "Target Year"}
              <input
                type="number"
                min={2026}
                max={2090}
                value={scenarioDraft.target_year}
                onChange={(e) => updateScenarioDraft({ target_year: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-[#38BDF8]/35 bg-[#082440] px-2 py-1.5 font-mono-tech text-[17px] text-[#EEF7FF]"
              />
            </label>
            <label className="text-[15px] font-bold text-[#B0D4EC]">
              {isSimple ? "Ends" : "End Year"}
              <input
                type="number"
                min={2050}
                max={2100}
                value={scenarioDraft.end_year}
                onChange={(e) => updateScenarioDraft({ end_year: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-[#38BDF8]/35 bg-[#082440] px-2 py-1.5 font-mono-tech text-[17px] text-[#EEF7FF]"
              />
            </label>
          </div>

          {/* Primary Policy Levers */}
          <div className="space-y-3.5 rounded-2xl border border-[#38BDF8]/25 bg-[#0A2A48]/80 p-4">
            {[
              {
                key: "co2_reduction_pct" as const,
                label: isSimple ? "Cut Smokestack & Car CO₂" : "CO₂ Emissions Reduction",
                testId: "slider-co2-reduction",
                accent: "accent-[#FB923C]",
                desc: isSimple
                  ? `Switch from coal, oil & gas by ${scenarioDraft.target_year}`
                  : `Linear ramp 0% (${scenarioDraft.start_year}) → target (${scenarioDraft.target_year})`,
              },
              {
                key: "ch4_reduction_pct" as const,
                label: isSimple ? "Stop Methane Gas Leaks" : "Methane (CH₄) Reduction",
                testId: "slider-ch4-reduction",
                accent: "accent-[#818CF8]",
                desc: isSimple
                  ? "Stops a strong fast-warming gas quickly!"
                  : "Short-lived climate forcer reduction",
              },
              {
                key: "forest_restoration_pct" as const,
                label: isSimple ? "Plant Giant Forests" : "Forest Restoration Effort",
                testId: "slider-forest-restoration",
                accent: "accent-[#34D399]",
                desc: isSimple
                  ? "Growing trees drink up extra CO₂ out of the sky!"
                  : "% of 678 Mha sustainable biophysical pathway (logistic growth + saturation)",
              },
              {
                key: "deforestation_reduction_pct" as const,
                label: isSimple ? "Protect Ancient Rainforests" : "Deforestation Reduction",
                testId: "slider-deforestation-reduction",
                accent: "accent-[#34D399]",
                desc: isSimple
                  ? "Stops cutting down big jungle carbon vaults"
                  : "Reduces gross AFOLU land-clearing CO₂",
              },
              {
                key: "n2o_reduction_pct" as const,
                label: isSimple ? "Clean-Air Farming (N₂O)" : "Nitrous Oxide (N₂O) Reduction",
                testId: "slider-n2o-reduction",
                accent: "accent-[#22D3EE]",
                desc: isSimple
                  ? "Uses smarter fertilizers with less sky gas"
                  : "Agricultural & industrial N₂O abatement",
              },
              {
                key: "renewable_transition_pct" as const,
                label: isSimple ? "Switch to Solar & Wind Power" : "Renewable Energy Transition",
                testId: "slider-renewable-transition",
                accent: "accent-[#22D3EE]",
                desc: isSimple
                  ? "Clean electricity from sunshine and wind!"
                  : "Scales co-emitted SO₂/BC fossil aerosol phaseout",
              },
            ].map((item) => (
              <div key={item.key}>
                <div className="flex justify-between font-bold text-[17px] text-[#EEF7FF]">
                  <span>{item.label}</span>
                  <span className="font-mono-tech">{scenarioDraft[item.key]}%</span>
                </div>
                <input
                  aria-label={item.label}
                  data-testid={item.testId}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={scenarioDraft[item.key]}
                  onChange={(e) =>
                    updateScenarioDraft({ [item.key]: Number(e.target.value) })
                  }
                  className={`w-full h-2 mt-1.5 cursor-pointer ${item.accent}`}
                />
                <div className="text-[15px] text-[#B0D4EC]">{item.desc}</div>
              </div>
            ))}
          </div>

          {scenarioError && (
            <div className="rounded-xl border border-[#FB923C] bg-[#F97316]/20 p-3 text-[16px] text-[#FED7AA]">
              {scenarioError}
            </div>
          )}

          <button
            type="button"
            disabled={scenarioRunning}
            data-testid="run-fair-scenario-btn"
            onClick={executeScenario}
            className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#E11D48] hover:opacity-95 disabled:opacity-60 px-5 py-3.5 text-[20px] font-bold text-white shadow-md transition-opacity cursor-pointer"
          >
            {scenarioRunning ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>
                  {isSimple ? "Running Future Planet Sim…" : "Running FaIR v2.2.5 Ensemble…"}
                </span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                <span>
                  {isSimple ? "Run Future Planet Sim!" : "Execute Climate Model"}
                </span>
              </>
            )}
          </button>

          {/* Saved Scenarios History */}
          {savedScenarios.length > 0 && (
            <div className="pt-3 border-t border-[#38BDF8]/25 space-y-2">
              <div className="text-[15px] font-bold uppercase tracking-wider text-[#B0D4EC]">
                Saved Scenario Runs ({savedScenarios.length})
              </div>
              {savedScenarios.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectSavedScenario(s.id)}
                  className={`w-full rounded-xl border p-2.5 text-left text-[17px] cursor-pointer ${
                    s.id === activeScenarioId
                      ? "border-[#22D3EE] bg-[#0C375E] font-bold text-[#EEF7FF]"
                      : "border-[#38BDF8]/25 bg-[#0A2A48]/80 text-[#EEF7FF] hover:bg-[#113D66]"
                  }`}
                >
                  <div className="flex justify-between">
                    <span className="truncate">{s.name}</span>
                    <span className="font-mono-tech text-[#34D399]">
                      {s.results.summary.scenario_end_temp_c.toFixed(2)}°C
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Right Scientific Model Outputs & Charts */}
      <aside
        data-testid="future-results"
        className="atlas-panel paper-grain fixed right-3 top-22 bottom-4 z-20 flex w-[580px] max-w-[calc(100vw-24px)] flex-col rounded-3xl overflow-hidden"
      >
        {!activeScenarioResults ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <Sparkles className="w-12 h-12 text-[#22D3EE] mb-3" />
            <h3 className="font-display text-[28px] font-bold text-[#EEF7FF]">
              {isSimple ? "Ready to Build a Cooler Future!" : "Ready to Run FaIR v2.2.5"}
            </h3>
            <p className="mt-2.5 text-[18px] text-[#B0D4EC] max-w-md leading-relaxed">
              {isSimple ? (
                <>
                  Slide CO₂, methane, and forest planting levers on the left, then hit{" "}
                  <strong>Run Future Planet Sim!</strong> to watch your future Earth light up!
                </>
              ) : (
                <>
                  Adjust CO₂, methane, and forest restoration sliders on the left (defaulting to
                  50% / 50% / 50% against SSP2-4.5) and click <strong>Execute Climate Model</strong>{" "}
                  to compute a genuine 75-member AR6-calibrated ensemble projection.
                </>
              )}
            </p>
          </div>
        ) : (
          <>
            {/* Globe Comparator Header */}
            <div className="border-b border-[#38BDF8]/25 px-5 py-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-[23px] font-bold text-[#EEF7FF]">
                    {isSimple
                      ? "Your Future vs Usual Path"
                      : `Scenario vs ${activeScenarioResults.baseline_pathway.id.toUpperCase()} Baseline`}
                  </h3>
                  <p className="text-[15px] text-[#B0D4EC]">
                    {isSimple
                      ? "Real climate science simulator running live on the server"
                      : `${activeScenarioResults.model} · ${activeScenarioResults.ensemble_members} AR6 ensemble members`}
                  </p>
                </div>

                <div className="flex rounded-xl border border-[#38BDF8]/35 bg-[#082440] p-1 text-[16px] font-bold">
                  {(["scenario", "baseline", "split"] as const).map((tgt) => (
                    <button
                      key={tgt}
                      type="button"
                      onClick={() => setFutureGlobeTarget(tgt)}
                      className={`rounded-lg px-3 py-1 capitalize cursor-pointer ${
                        futureGlobeTarget === tgt
                          ? "bg-gradient-to-r from-[#0891B2] to-[#10B981] text-white"
                          : "text-[#B0D4EC]"
                      }`}
                    >
                      {tgt === "split"
                        ? "Split Earth"
                        : isSimple
                          ? tgt === "scenario"
                            ? "Your Earth"
                            : "Old Path"
                          : `${tgt} Earth`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Year selector for globe pattern scaling */}
              <div className="flex items-center gap-3 text-[17px]">
                <span className="text-[#B0D4EC] font-bold">
                  {isSimple ? "See Year:" : "Globe Year:"}
                </span>
                <input
                  type="range"
                  aria-label="Future projection globe year"
                  min={2025}
                  max={scenarioDraft.end_year}
                  step={5}
                  value={futureGlobeYear}
                  onChange={(e) => setFutureGlobeYear(Number(e.target.value))}
                  className="flex-1 h-2 accent-[#22D3EE] cursor-pointer"
                />
                <span className="font-mono-tech font-bold text-[19px] text-[#EEF7FF]">
                  {futureGlobeYear}
                </span>
              </div>

              {isSimple ? (
                <div className="flex items-start gap-2 rounded-xl bg-[#10B981]/20 border border-[#34D399]/40 px-3 py-2 text-[15px] text-[#D1FAE5]">
                  <Sparkles className="w-5 h-5 shrink-0 mt-0.5 text-[#34D399]" />
                  <span>
                    <strong>Nice work!</strong> Your choices stop{" "}
                    <strong>
                      {activeScenarioResults.summary.avoided_warming_end_c.toFixed(2)}°C
                    </strong>{" "}
                    of extra heat by {scenarioDraft.end_year}! Drag the year slider above to watch
                    Earth warm or cool.
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-xl bg-[#6366F1]/20 border border-[#818CF8]/40 px-3 py-2 text-[15px] text-[#E0E7FF]">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#A5B4FC]" />
                  <span>
                    <strong>Model-Informed Approximation:</strong> FaIR predicts global mean ΔT; the 3D
                    globe applies empirical GISTEMP spatial ratios pattern-scaled by FaIR ΔT (not a GCM).
                  </span>
                </div>
              )}

              {/* Calibrated Pattern-Scaled Warming Legend matching Image-2 smooth palette */}
              <div className="space-y-1.5">
                <div
                  className="h-3.5 w-full rounded-full border border-white/20"
                  style={{
                    background:
                      "linear-gradient(90deg, #123E6C 0%, #489ACD 22%, #F7F3EB 46%, #EE9466 66%, #CE4129 84%, #7D1016 100%)",
                  }}
                />
                <div className="flex justify-between font-mono-tech text-[14px] font-bold text-[#B0D4EC]">
                  <span>+0.4°C Ocean</span>
                  <span>+1.8°C</span>
                  <span>+2.6°C Land</span>
                  <span>+4.2+°C Arctic</span>
                </div>
              </div>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-4 gap-2 border-b border-[#38BDF8]/25 bg-[#0A2A48]/80 px-4 py-3 text-center">
              <div>
                <div className="text-[15px] text-[#B0D4EC]">
                  {isSimple ? `Old Path ${scenarioDraft.end_year}` : `Base ${scenarioDraft.end_year}`}
                </div>
                <div className="font-mono-tech text-[22px] font-bold text-[#FB923C]">
                  +{activeScenarioResults.summary.baseline_end_temp_c.toFixed(2)}°C
                </div>
                {!isSimple && (
                  <div className="font-mono-tech text-[14px] text-[#B0D4EC]">
                    {activeScenarioResults.summary.baseline_end_temp_p05.toFixed(1)}–{activeScenarioResults.summary.baseline_end_temp_p95.toFixed(1)}
                  </div>
                )}
              </div>
              <div>
                <div className="text-[15px] text-[#B0D4EC]">
                  {isSimple ? `Your Plan ${scenarioDraft.end_year}` : `Scen ${scenarioDraft.end_year}`}
                </div>
                <div className="font-mono-tech text-[22px] font-bold text-[#34D399]">
                  +{activeScenarioResults.summary.scenario_end_temp_c.toFixed(2)}°C
                </div>
                {!isSimple && (
                  <div className="font-mono-tech text-[14px] text-[#B0D4EC]">
                    {activeScenarioResults.summary.scenario_end_temp_p05.toFixed(1)}–{activeScenarioResults.summary.scenario_end_temp_p95.toFixed(1)}
                  </div>
                )}
              </div>
              <div>
                <div className="text-[15px] text-[#B0D4EC]">
                  {isSimple ? "Heat Stopped!" : "Avoided ΔT"}
                </div>
                <div className="font-mono-tech text-[22px] font-bold text-[#EEF7FF]">
                  −{activeScenarioResults.summary.avoided_warming_end_c.toFixed(2)}°C
                </div>
                <div className="font-mono-tech text-[14px] text-[#B0D4EC]">
                  CO₂ {activeScenarioResults.summary.scenario_end_co2_ppm} ppm
                </div>
              </div>
              <div>
                <div className="text-[15px] text-[#B0D4EC]">
                  {isSimple ? "Forest CO₂ Eaten" : "Forest CDR"}
                </div>
                <div className="font-mono-tech text-[22px] font-bold text-[#22D3EE]">
                  {activeScenarioResults.summary.cumulative_restoration_cdr_gtco2} Gt
                </div>
                <div className="font-mono-tech text-[14px] text-[#B0D4EC]">
                  {isSimple ? "Saved by trees!" : `Peak ${activeScenarioResults.summary.peak_annual_restoration_gtco2_yr} Gt/yr`}
                </div>
              </div>
            </div>

            {/* Chart Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-[#38BDF8]/25 px-4 py-2.5 text-[16px] font-bold">
              {(
                isSimple
                  ? [
                      { id: "temperature" as const, label: "How Hot Earth Gets" },
                      { id: "concentrations" as const, label: "Sky Gases" },
                      { id: "emissions" as const, label: "Pollution Drop" },
                      { id: "restoration" as const, label: "Forest Power" },
                    ]
                  : [
                      { id: "temperature" as const, label: "Warming (°C)" },
                      { id: "concentrations" as const, label: "CO₂ & CH₄" },
                      { id: "emissions" as const, label: "Emissions" },
                      { id: "restoration" as const, label: "Restoration & ERF" },
                      { id: "assumptions" as const, label: "Assumptions" },
                    ]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 cursor-pointer ${
                    activeTab === t.id
                      ? "bg-gradient-to-r from-[#0891B2] to-[#10B981] text-white"
                      : "text-[#B0D4EC] hover:bg-[#0D365C]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Chart Canvas / Assumptions */}
            <div className="flex-1 overflow-y-auto atlas-scroll p-4">
              {activeTab === "temperature" && tempChartOption && (
                <div>
                  <h4 className="text-[17px] font-bold text-[#EEF7FF] mb-1.5">
                    {isSimple
                      ? "How Warm Earth Gets Compared to Before Factories Existed"
                      : "Global Mean Surface Temperature Anomaly (°C rel. 1850–1900)"}
                  </h4>
                  <EChartBox option={tempChartOption} height={270} />
                </div>
              )}
              {activeTab === "concentrations" && concChartOption && (
                <div>
                  <h4 className="text-[17px] font-bold text-[#EEF7FF] mb-1.5">
                    {isSimple
                      ? "Heat-Trapping CO₂ and Methane Floating in the Sky"
                      : "Atmospheric CO₂ (ppm) & CH₄ (ppb) Concentrations"}
                  </h4>
                  <EChartBox option={concChartOption} height={270} />
                </div>
              )}
              {activeTab === "emissions" && emissionsChartOption && (
                <div>
                  <h4 className="text-[17px] font-bold text-[#EEF7FF] mb-1.5">
                    {isSimple
                      ? "Yearly & Total CO₂ Pollution Going Into the Air"
                      : "Annual & Cumulative CO₂ Emissions (GtCO₂)"}
                  </h4>
                  <EChartBox option={emissionsChartOption} height={270} />
                </div>
              )}
              {activeTab === "restoration" && restorationChartOption && (
                <div>
                  <h4 className="text-[17px] font-bold text-[#EEF7FF] mb-1.5 flex items-center gap-2">
                    <Trees className="w-5 h-5 text-[#34D399]" />
                    <span>
                      {isSimple
                        ? "How Much CO₂ Newly Planted Forests Pull Out of the Sky"
                        : "Forest Restoration CDR & Effective Radiative Forcing"}
                    </span>
                  </h4>
                  <EChartBox option={restorationChartOption} height={270} />
                </div>
              )}
              {activeTab === "assumptions" && (
                <div className="space-y-3.5 text-[17px] text-[#B0D4EC]">
                  <div className="rounded-xl border border-[#38BDF8]/25 bg-[#0A2A48]/85 p-4">
                    <div className="font-bold text-[#EEF7FF]">Emissions Ramp Assumption</div>
                    <p className="mt-1">{String(activeScenarioResults.assumptions.emissions_ramp)}</p>
                  </div>
                  <div className="rounded-xl border border-[#38BDF8]/25 bg-[#0A2A48]/85 p-4">
                    <div className="font-bold text-[#EEF7FF]">
                      Biophysical Forest Restoration Parameters (Zero Double-Counting)
                    </div>
                    <p className="mt-1 text-[16px]">
                      Max sustainable area: 678 Mha · Peak uptake: 4.8 GtCO₂/yr · Logistic canopy
                      maturation (18 yr midpoint) · Saturation ceiling: 210 GtCO₂ · Permanence
                      disturbance discount: 15%.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#38BDF8]/25 bg-[#0A2A48]/85 p-4">
                    <div className="font-bold text-[#EEF7FF]">Aerosol Unmasking Physics</div>
                    <p className="mt-1 text-[16px]">
                      {String(activeScenarioResults.assumptions.aerosol_coemission_coupling)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </aside>
    </>
  );
}
