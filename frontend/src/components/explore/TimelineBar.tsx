import { useEffect, useRef, useState } from "react";
import { Calendar, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useAtlasStore } from "../../store/useAtlasStore";
import { SIMPLE_LAYER_COPY } from "../../data/layerCopy";

export function TimelineBar() {
  const mode = useAtlasStore((s) => s.mode);
  const catalog = useAtlasStore((s) => s.catalog);
  const activeLayers = useAtlasStore((s) => s.activeLayers);
  const focusedLayerId = useAtlasStore((s) => s.focusedLayerId);
  const availabilityCache = useAtlasStore((s) => s.availabilityCache);
  const selectedDate = useAtlasStore((s) => s.selectedDate);
  const setSelectedDate = useAtlasStore((s) => s.setSelectedDate);
  const stepTimeline = useAtlasStore((s) => s.stepTimeline);
  const isPlaying = useAtlasStore((s) => s.isPlaying);
  const setIsPlaying = useAtlasStore((s) => s.setIsPlaying);
  const playbackSpeed = useAtlasStore((s) => s.playbackSpeed);
  const setPlaybackSpeed = useAtlasStore((s) => s.setPlaybackSpeed);
  const audienceMode = useAtlasStore((s) => s.audienceMode);
  const isSimple = audienceMode === "simple";

  const [draftDate, setDraftDate] = useState<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraftDate(null);
  }, [selectedDate, focusedLayerId]);

  useEffect(() => {
    if (!isPlaying || mode !== "explore") return;
    const ms = Math.round(1400 / playbackSpeed);
    const id = window.setInterval(() => {
      stepTimeline(1);
    }, ms);
    return () => window.clearInterval(id);
  }, [isPlaying, playbackSpeed, mode, stepTimeline]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  if (mode !== "explore") return null;

  const focusedLayer = catalog.find((l) => l.id === focusedLayerId);
  const avail = availabilityCache[focusedLayerId];
  const dates = avail?.available_dates ?? [];
  const enabledLayers = activeLayers.filter((l) => l.enabled);

  const displayedDate = draftDate ?? selectedDate;
  let currentIdx = Math.max(0, dates.length - 1);
  if (dates.length > 0) {
    const curMs = Date.parse(displayedDate) || Date.now();
    let bestDiff = Infinity;
    dates.forEach((d, i) => {
      const diff = Math.abs(Date.parse(d) - curMs);
      if (diff < bestDiff) {
        bestDiff = diff;
        currentIdx = i;
      }
    });
  }

  const handleSliderChange = (idx: number) => {
    const picked = dates[idx];
    if (!picked) return;
    setDraftDate(picked);
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      setSelectedDate(picked);
      setDraftDate(null);
    }, 150);
  };

  return (
    <div
      data-testid="timeline-bar"
      className="atlas-panel fixed bottom-3 left-3 right-3 z-20 mx-auto max-w-6xl rounded-3xl px-5 py-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Playback Controls */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => stepTimeline(-1)}
            aria-label="Previous observation"
            data-testid="timeline-prev"
            className="rounded-xl border border-[#38BDF8]/35 bg-[#0A2B4A]/90 p-2.5 text-[#EEF7FF] hover:bg-[#0F3C66] cursor-pointer"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? "Pause playback" : "Play playback"}
            data-testid="timeline-play-toggle"
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0891B2] to-[#10B981] px-4 py-2.5 text-[18px] font-bold text-white hover:opacity-95 cursor-pointer shadow-sm"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            <span>{isPlaying ? "Pause" : "Play"}</span>
          </button>

          <button
            type="button"
            onClick={() => stepTimeline(1)}
            aria-label="Next observation"
            data-testid="timeline-next"
            className="rounded-xl border border-[#38BDF8]/35 bg-[#0A2B4A]/90 p-2.5 text-[#EEF7FF] hover:bg-[#0F3C66] cursor-pointer"
          >
            <SkipForward className="w-5 h-5" />
          </button>

          <select
            aria-label="Playback speed"
            value={playbackSpeed}
            onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
            className="rounded-xl border border-[#38BDF8]/35 bg-[#0A2B4A]/90 px-3 py-2 font-mono-tech text-[17px] text-[#EEF7FF]"
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
            <option value={4}>4×</option>
          </select>
        </div>

        {/* Adaptive Timeline Slider (150ms debounced) */}
        <div className="flex-1 min-w-[240px] px-2">
          <div className="flex items-center justify-between text-[15px] font-mono-tech text-[#B0D4EC] mb-1.5">
            <span>{focusedLayer?.observation_start || "—"}</span>
            <span className="font-bold text-[#EEF7FF]">
              {isSimple
                ? `Time Slider · ${avail ? `${dates.length} snapshots` : "Loading…"}`
                : `Cadence: ${focusedLayer?.temporal_resolution || "Adaptive"} · ${
                    avail ? `${dates.length} steps` : "Loading steps…"
                  }`}
            </span>
            <span>{focusedLayer?.observation_end || "—"}</span>
          </div>
          <input
            aria-label="Observation timeline slider"
            data-testid="timeline-slider"
            type="range"
            min={0}
            max={Math.max(0, dates.length - 1)}
            step={1}
            value={currentIdx}
            onChange={(e) => handleSliderChange(Number(e.target.value))}
            className="w-full h-2.5 accent-[#22D3EE] cursor-pointer"
          />
        </div>

        {/* Exact Date Picker */}
        <label className="flex items-center gap-2 rounded-xl border border-[#38BDF8]/35 bg-[#0A2B4A]/90 px-3.5 py-2 text-[18px]">
          <Calendar className="w-5 h-5 text-[#22D3EE]" />
          <input
            type="date"
            aria-label="Select target observation date"
            value={displayedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-transparent font-mono-tech text-[18px] font-bold text-[#EEF7FF] focus:outline-none"
          />
        </label>
      </div>

      {/* Asynchronous Multi-Layer Actual Observation Dates Strip */}
      {enabledLayers.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#38BDF8]/25 pt-2 text-[15px]">
          <span className="font-bold text-[#B0D4EC]">
            {isSimple ? "Showing Earth on:" : "Actual Observation Dates Used:"}
          </span>
          {enabledLayers.map((cfg) => {
            const meta = catalog.find((m) => m.id === cfg.layerId);
            if (!meta) return null;
            const actual = cfg.actualObservationDate || meta.default_date || "—";
            const label =
              isSimple && SIMPLE_LAYER_COPY[cfg.layerId]
                ? SIMPLE_LAYER_COPY[cfg.layerId].title
                : meta.name.split(" (")[0];
            return (
              <span
                key={cfg.layerId}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0C3154] border border-[#38BDF8]/25 px-3 py-0.5 font-mono-tech text-[#EEF7FF]"
              >
                <span className="font-bold text-[#38BDF8]">{label}:</span>
                <span>{actual}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
