import { Suspense, lazy, useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { useAtlasStore } from "./store/useAtlasStore";
import { PlanetaryGlobe } from "./components/globe/PlanetaryGlobe";
import { LandingOverlay } from "./components/landing/LandingOverlay";
import { TopCommandBar } from "./components/layout/TopCommandBar";
import { IndicatorExplorer } from "./components/explore/IndicatorExplorer";
import { InspectorPanel } from "./components/explore/InspectorPanel";
import { TimelineBar } from "./components/explore/TimelineBar";

const PaleoWorkspace = lazy(() =>
  import("./components/paleo/PaleoWorkspace").then((m) => ({ default: m.PaleoWorkspace }))
);
const FutureLabWorkspace = lazy(() =>
  import("./components/future/FutureLabWorkspace").then((m) => ({
    default: m.FutureLabWorkspace,
  }))
);
const ProvenanceModal = lazy(() =>
  import("./components/modals/ProvenanceModal").then((m) => ({
    default: m.ProvenanceModal,
  }))
);
const AboutMeModal = lazy(() =>
  import("./components/modals/AboutMeModal").then((m) => ({
    default: m.AboutMeModal,
  }))
);

export function App() {
  const mode = useAtlasStore((s) => s.mode);
  const bootstrapData = useAtlasStore((s) => s.bootstrapData);

  useEffect(() => {
    bootstrapData();
  }, [bootstrapData]);

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative h-screen w-screen overflow-hidden bg-[#061826]">
        {/* Persistent Interactive 3D CesiumJS Globe */}
        <PlanetaryGlobe />

        {/* Landing Editorial Folio */}
        {mode === "landing" && <LandingOverlay />}

        {/* Top Floating Mode & Command Bar */}
        <TopCommandBar />

        {/* Mode 1: Explore Earth */}
        <IndicatorExplorer />
        <InspectorPanel />
        <TimelineBar />

        {/* Mode 2 & 3 + Provenance lazy loaded */}
        <Suspense fallback={null}>
          {mode === "time" && <PaleoWorkspace />}
          {mode === "future" && <FutureLabWorkspace />}
          <ProvenanceModal />
          <AboutMeModal />
        </Suspense>
      </main>
    </MotionConfig>
  );
}

export default App;
