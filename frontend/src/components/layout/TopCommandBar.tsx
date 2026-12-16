import { useState } from "react";
import {
  Bookmark,
  Compass,
  Clock,
  Flame,
  GitCompare,
  Globe2,
  MapPin,
  ShieldCheck,
  Check,
  UserCircle2,
  Sparkles,
  Microscope,
} from "lucide-react";
import { api } from "../../api/client";
import { useAtlasStore } from "../../store/useAtlasStore";
import type { ExplorationMode } from "../../types";

export function TopCommandBar() {
  const mode = useAtlasStore((s) => s.mode);
  const setMode = useAtlasStore((s) => s.setMode);
  const audienceMode = useAtlasStore((s) => s.audienceMode);
  const setAudienceMode = useAtlasStore((s) => s.setAudienceMode);
  const setAboutOpen = useAtlasStore((s) => s.setAboutOpen);
  const regions = useAtlasStore((s) => s.regions);
  const selectedRegionId = useAtlasStore((s) => s.selectedRegionId);
  const setSelectedRegionId = useAtlasStore((s) => s.setSelectedRegionId);
  const comparisonMode = useAtlasStore((s) => s.comparisonMode);
  const setComparisonMode = useAtlasStore((s) => s.setComparisonMode);
  const setIntegrationsOpen = useAtlasStore((s) => s.setIntegrationsOpen);
  const activeLayers = useAtlasStore((s) => s.activeLayers);
  const selectedDate = useAtlasStore((s) => s.selectedDate);
  const selectedPaleoPeriodId = useAtlasStore((s) => s.selectedPaleoPeriodId);

  const [savedFeedback, setSavedFeedback] = useState(false);

  if (mode === "landing") return null;

  const navItems: Array<{ id: ExplorationMode; label: string; icon: typeof Compass; activeBg: string }> = [
    { id: "explore", label: "Explore Earth", icon: Compass, activeBg: "bg-gradient-to-r from-[#0891B2] to-[#10B981] text-white shadow-sm" },
    { id: "time", label: "Earth Through Time", icon: Clock, activeBg: "bg-gradient-to-r from-[#4F46E5] to-[#0891B2] text-white shadow-sm" },
    { id: "future", label: "Shape the Future", icon: Flame, activeBg: "bg-gradient-to-r from-[#F97316] to-[#E11D48] text-white shadow-sm" },
  ];

  const handleSaveSnapshot = async () => {
    const activeMode = mode === "time" || mode === "future" ? mode : "explore";
    try {
      await api.saveDiscovery({
        title:
          activeMode === "explore"
            ? `Atlas View · ${selectedDate}`
            : activeMode === "time"
            ? `Paleo Epoch · ${selectedPaleoPeriodId}`
            : `Future Lab Snapshot`,
        mode: activeMode,
        notes: `Saved from Terra Codex (${selectedRegionId})`,
        state: {
          selectedRegionId,
          selectedDate,
          activeLayers,
          selectedPaleoPeriodId,
        },
      });
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2000);
    } catch {
      // ignore quietly
    }
  };

  return (
    <header className="pointer-events-none absolute top-2.5 left-3 right-3 z-30 flex items-center justify-between gap-2 overflow-x-auto">
      {/* Brand + Mode Switcher */}
      <div className="pointer-events-auto atlas-panel flex shrink-0 items-center gap-1 rounded-2xl px-2.5 py-1.5">
        <button
          type="button"
          onClick={() => setMode("landing")}
          className="flex items-center gap-2 rounded-xl px-2 py-1 hover:bg-[#0D365C] transition-colors cursor-pointer whitespace-nowrap"
          title="Return to Terra Codex Title Plate"
        >
          <Globe2 className="w-5 h-5 text-[#22D3EE] shrink-0" />
          <span className="font-display font-bold text-[19px] 2xl:text-[21px] text-[#EEF7FF]">
            Terra Codex
          </span>
        </button>

        <div className="h-5 w-px bg-[#38BDF8]/30" />

        <nav className="flex items-center gap-1" aria-label="Exploration modes">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                data-testid={`nav-${item.id}`}
                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[15px] xl:text-[16px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? item.activeBg
                    : "text-[#B0D4EC] hover:bg-[#0D365C] hover:text-[#EEF7FF]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Audience Toggle + Contextual Tools + About Me */}
      <div className="pointer-events-auto atlas-panel flex shrink-0 items-center gap-1.5 rounded-2xl px-2.5 py-1.5">
        {/* Simple vs Technical Switch */}
        <div
          role="group"
          aria-label="Explanation depth mode"
          className="flex items-center rounded-xl border border-[#38BDF8]/35 bg-[#061A2E] p-0.5"
        >
          <button
            type="button"
            data-testid="audience-toggle-simple"
            onClick={() => setAudienceMode("simple")}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[15px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              audienceMode === "simple"
                ? "bg-gradient-to-r from-[#10B981] to-[#0891B2] text-white shadow-sm"
                : "text-[#B0D4EC] hover:text-[#EEF7FF]"
            }`}
            title="Kid-friendly & plain-English explanations"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Simple</span>
          </button>
          <button
            type="button"
            data-testid="audience-toggle-technical"
            onClick={() => setAudienceMode("technical")}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[15px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              audienceMode === "technical"
                ? "bg-gradient-to-r from-[#4F46E5] to-[#0891B2] text-white shadow-sm"
                : "text-[#B0D4EC] hover:text-[#EEF7FF]"
            }`}
            title="Full scientific metadata, uncertainties, and engineering details"
          >
            <Microscope className="w-3.5 h-3.5" />
            <span>Technical</span>
          </button>
        </div>

        {mode === "explore" && (
          <>
            <label className="flex items-center gap-1 text-[15px] xl:text-[16px] font-bold text-[#B0D4EC]">
              <MapPin className="w-4 h-4 text-[#22D3EE] shrink-0" />
              <span className="sr-only">Expedition Region</span>
              <select
                id="expedition-region-select"
                name="expedition-region"
                aria-label="Expedition Region"
                value={selectedRegionId}
                onChange={(e) => setSelectedRegionId(e.target.value)}
                className="max-w-[145px] xl:max-w-[165px] truncate rounded-xl border border-[#38BDF8]/35 bg-[#0A2B4A]/90 px-2 py-1 text-[15px] xl:text-[16px] font-bold text-[#EEF7FF] focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/50"
              >
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setComparisonMode(!comparisonMode)}
              data-testid="toggle-compare-mode"
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[15px] xl:text-[16px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                comparisonMode
                  ? "bg-gradient-to-r from-[#0891B2] to-[#10B981] text-white"
                  : "border border-[#38BDF8]/35 bg-[#0A2B4A]/85 text-[#EEF7FF] hover:bg-[#0F3C66]"
              }`}
            >
              <GitCompare className="w-4 h-4 shrink-0" />
              <span>{comparisonMode ? "Exit Compare" : "Compare"}</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={handleSaveSnapshot}
          className="flex items-center gap-1.5 rounded-xl border border-[#38BDF8]/35 bg-[#0A2B4A]/85 hover:bg-[#0F3C66] px-2.5 py-1.5 text-[15px] xl:text-[16px] font-bold text-[#EEF7FF] transition-colors cursor-pointer whitespace-nowrap"
          title="Save discovery state to local atlas archive"
        >
          {savedFeedback ? (
            <>
              <Check className="w-4 h-4 text-[#34D399]" />
              <span>Saved</span>
            </>
          ) : (
            <>
              <Bookmark className="w-4 h-4 text-[#B0D4EC]" />
              <span className="hidden 2xl:inline">Save Discovery</span>
              <span className="hidden xl:inline 2xl:hidden">Save</span>
            </>
          )}
        </button>

        {audienceMode === "technical" && (
          <button
            type="button"
            data-testid="open-sources-btn"
            onClick={() => setIntegrationsOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/45 bg-[#0891B2]/25 hover:bg-[#0891B2]/40 px-2.5 py-1.5 text-[15px] xl:text-[16px] font-bold text-[#7DD3FC] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline">Sources &amp; APIs</span>
          </button>
        )}

        <button
          type="button"
          data-testid="open-about-me"
          onClick={() => setAboutOpen(true)}
          className="flex items-center gap-1.5 rounded-xl border border-[#818CF8]/50 bg-[#4F46E5]/30 hover:bg-[#4F46E5]/50 px-2.5 py-1.5 text-[15px] xl:text-[16px] font-bold text-[#E0E7FF] transition-colors cursor-pointer whitespace-nowrap"
          title="About the developer & project architecture"
        >
          <UserCircle2 className="w-4 h-4 text-[#A5B4FC] shrink-0" />
          <span>About Me</span>
        </button>
      </div>
    </header>
  );
}
