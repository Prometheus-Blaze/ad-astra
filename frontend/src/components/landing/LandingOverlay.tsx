import { motion } from "framer-motion";
import {
  Compass,
  Clock,
  Flame,
  ArrowRight,
  Globe2,
  Sparkles,
  Microscope,
  UserCircle2,
} from "lucide-react";
import { useAtlasStore } from "../../store/useAtlasStore";

export function LandingOverlay() {
  const setMode = useAtlasStore((s) => s.setMode);
  const audienceMode = useAtlasStore((s) => s.audienceMode);
  const setAudienceMode = useAtlasStore((s) => s.setAudienceMode);
  const setAboutOpen = useAtlasStore((s) => s.setAboutOpen);
  const catalog = useAtlasStore((s) => s.catalog);
  const paleoPeriods = useAtlasStore((s) => s.paleoPeriods);
  const availableCount = catalog.filter((l) => l.status === "available").length;
  const isSimple = audienceMode === "simple";

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-start p-3 sm:p-5 lg:p-7 pointer-events-none">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-auto atlas-panel paper-grain relative w-full max-w-[650px] rounded-3xl p-5 sm:p-6 overflow-y-auto max-h-[calc(100vh-1.5rem)] atlas-scroll"
      >
        {/* Top cool ocean glow ribbon */}
        <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#22D3EE] via-[#34D399] to-[#818CF8] rounded-t-3xl" />

        {/* Top Bar: Simple/Technical Switch + About Me Button */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded-full border border-[#38BDF8]/40 bg-[#061A2E] p-1">
            <button
              type="button"
              onClick={() => setAudienceMode("simple")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[15px] font-bold transition-colors cursor-pointer ${
                isSimple
                  ? "bg-gradient-to-r from-[#10B981] to-[#0891B2] text-white"
                  : "text-[#B0D4EC] hover:text-[#EEF7FF]"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Simple Mode</span>
            </button>
            <button
              type="button"
              onClick={() => setAudienceMode("technical")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[15px] font-bold transition-colors cursor-pointer ${
                !isSimple
                  ? "bg-gradient-to-r from-[#4F46E5] to-[#0891B2] text-white"
                  : "text-[#B0D4EC] hover:text-[#EEF7FF]"
              }`}
            >
              <Microscope className="w-4 h-4" />
              <span>Technical Mode</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="landing-about-me"
            onClick={() => setAboutOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#818CF8]/45 bg-[#4F46E5]/25 hover:bg-[#4F46E5]/45 px-3.5 py-1 text-[15px] font-bold text-[#E0E7FF] transition-colors cursor-pointer"
          >
            <UserCircle2 className="w-4 h-4 text-[#A5B4FC]" />
            <span>About Creator</span>
          </button>
        </div>

        <h1 className="font-display mt-3 text-[42px] sm:text-5xl font-bold tracking-tight text-[#EEF7FF] leading-none">
          Terra Codex
        </h1>
        <p className="font-display text-[21px] sm:text-[24px] font-medium text-[#38BDF8] mt-1">
          {isSimple
            ? "Explore Our Living Planet, Past & Future!"
            : "Atlas of Earth’s Health, History & Futures"}
        </p>

        <p className="mt-2 text-[18px] leading-snug text-[#C4E1F5] font-medium">
          {isSimple
            ? "Spin the 3D globe! Layer storms, green jungles, melting ice, and invisible gases on Earth today, travel back to the dinosaurs, or test ways to cool our future."
            : "Explore live NASA/NOAA satellite rasters, 800 kyr ice-core paleoclimate proxies, GPlates reconstructions, and an AR6-calibrated FaIR v2.2.5 ensemble climate model."}
        </p>

        {/* Telemetry Strip */}
        <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-2xl atlas-panel-subtle p-2.5 text-center">
          <div>
            <div className="font-mono-tech text-[24px] font-bold text-[#EEF7FF]">
              {availableCount || 14}
            </div>
            <div className="text-[15px] font-bold text-[#B0D4EC]">
              {isSimple ? "Planet Maps" : "Live Indicators"}
            </div>
          </div>
          <div className="border-x border-[#38BDF8]/25">
            <div className="font-mono-tech text-[24px] font-bold text-[#A5B4FC]">
              {paleoPeriods.length || 7} {isSimple ? "Worlds" : "Epochs"}
            </div>
            <div className="text-[15px] font-bold text-[#B0D4EC]">
              {isSimple ? "Up to 90M yrs ago" : "800 kyr + 90 Ma"}
            </div>
          </div>
          <div>
            <div className="font-mono-tech text-[24px] font-bold text-[#22D3EE]">
              {isSimple ? "Real Physics" : "FaIR v2.2"}
            </div>
            <div className="text-[15px] font-bold text-[#B0D4EC]">
              {isSimple ? "Future Predictor" : "AR6 Ensemble"}
            </div>
          </div>
        </div>

        {/* Three Principal Exploration Destinations */}
        <div className="mt-3.5 space-y-2.5">
          <button
            type="button"
            onClick={() => setMode("explore")}
            data-testid="enter-explore-earth"
            className="group w-full flex items-center justify-between gap-3.5 rounded-2xl border border-[#34D399]/35 bg-[#0A2C4B]/80 hover:bg-gradient-to-r hover:from-[#0891B2] hover:to-[#10B981] p-3.5 text-left transition-all duration-200 shadow-sm hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0891B2] to-[#10B981] text-white shadow-sm group-hover:bg-white/25">
                <Compass className="h-6 w-6" />
              </div>
              <div>
                <div className="font-display text-[22px] font-semibold text-[#EEF7FF]">
                  Explore Earth
                </div>
                <p className="text-[17px] text-[#B0D4EC] group-hover:text-white/95 leading-snug">
                  {isSimple
                    ? "Paint live rain, heat, forests, and gases onto Earth and slide through time!"
                    : "Stack multi-sensor overlays, scrub decades, sample coordinates, and diff dates."}
                </p>
              </div>
            </div>
            <ArrowRight className="h-6 w-6 shrink-0 text-[#34D399] group-hover:text-white group-hover:translate-x-1 transition-all" />
          </button>

          <button
            type="button"
            onClick={() => setMode("time")}
            data-testid="enter-earth-through-time"
            className="group w-full flex items-center justify-between gap-3.5 rounded-2xl border border-[#818CF8]/35 bg-[#0A2C4B]/80 hover:bg-gradient-to-r hover:from-[#4F46E5] hover:to-[#0891B2] p-3.5 text-left transition-all duration-200 shadow-sm hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#0891B2] text-white shadow-sm group-hover:bg-white/25">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <div className="font-display text-[22px] font-semibold text-[#EEF7FF]">
                  Earth Through Time
                </div>
                <p className="text-[17px] text-[#B0D4EC] group-hover:text-white/95 leading-snug">
                  {isSimple
                    ? "Visit ancient Ice Age mammoths, a lush Green Sahara, and dinosaur-era oceans!"
                    : "Inspect EPICA 800 kyr ice cores & GPlates PALEOMAP continental configurations."}
                </p>
              </div>
            </div>
            <ArrowRight className="h-6 w-6 shrink-0 text-[#818CF8] group-hover:text-white group-hover:translate-x-1 transition-all" />
          </button>

          <button
            type="button"
            onClick={() => setMode("future")}
            data-testid="enter-shape-the-future"
            className="group w-full flex items-center justify-between gap-3.5 rounded-2xl border border-[#FB923C]/40 bg-[#0A2C4B]/80 hover:bg-gradient-to-r hover:from-[#F97316] hover:to-[#E11D48] p-3.5 text-left transition-all duration-200 shadow-sm hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F97316] to-[#E11D48] text-white shadow-sm group-hover:bg-white/25">
                <Flame className="h-6 w-6" />
              </div>
              <div>
                <div className="font-display text-[22px] font-semibold text-[#EEF7FF]">
                  Shape the Future
                </div>
                <p className="text-[17px] text-[#B0D4EC] group-hover:text-white/95 leading-snug">
                  {isSimple
                    ? "Cut pollution and plant giant forests to see how much cooler Earth gets by 2100!"
                    : "Simulate CO₂, CH₄, N₂O, aerosol & forest CDR pathways across RCMIP SSP baselines."}
                </p>
              </div>
            </div>
            <ArrowRight className="h-6 w-6 shrink-0 text-[#FB923C] group-hover:text-white group-hover:translate-x-1 transition-all" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between text-[16px] font-bold text-[#B0D4EC]">
          <span className="inline-flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-[#22D3EE]" />
            Drag Earth to rotate · Scroll to zoom
          </span>
          <span className="font-mono-tech text-[15px] text-[#38BDF8]">
            {isSimple ? "KID-FRIENDLY & LIVE" : "OPEN SCIENTIFIC DATA"}
          </span>
        </div>
      </motion.div>
    </div>
  );
}
