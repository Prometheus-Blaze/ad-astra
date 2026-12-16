export interface CreatorSocialLink {
  id: "github" | "vercel" | "linkedin" | "instagram";
  label: string;
  subtitle: string;
  url: string;
  placeholderHandle: string;
}

export const CREATOR_PROFILE = {
  name: "Aditya Tomar",
  initials: "AT",
  handle: "Prometheus-Blaze",
  email: "aditya7tomar.2909@gmail.com",
  role: "Full-Stack Engineer · Geospatial Systems & Scientific Visualization",
  headline: "Turning planetary telemetry and climate physics into living interactive worlds.",
  bio: "I engineered Terra Codex end-to-end—spanning a FastAPI + Xarray/Rasterio satellite tile engine, an IPCC AR6 FaIR v2.2.5 Monte Carlo climate modeler, and a laptop-optimized 3D CesiumJS globe—designed to delight both curious learners and technical teams.",
  highlights: [
    {
      title: "Geospatial Tile Engine",
      detail:
        "FastAPI + Xarray + SciPy pipeline with NASA GIBS v1.3 XML inverse-LUT decoding and Gaussian contour smoothing.",
    },
    {
      title: "3D WebGL Atlas",
      detail:
        "CesiumJS globe with GPlates 90 Ma terrain synthesis, split-globe comparison, and MX250-tuned on-demand rendering.",
    },
    {
      title: "Dual-Audience Design",
      detail:
        "Live toggle seamlessly adapts UI between kid-friendly storytelling and full provenance, uncertainty CI, and equations.",
    },
  ],
  stack: [
    "React 19",
    "TypeScript",
    "CesiumJS WebGL",
    "FastAPI",
    "Python 3.13",
    "FaIR v2.2.5",
    "Xarray & Rasterio",
    "Apache ECharts",
    "Tailwind CSS v4",
  ],
  links: [
    {
      id: "github",
      label: "GitHub",
      subtitle: "@Prometheus-Blaze",
      url: "https://github.com/Prometheus-Blaze",
      placeholderHandle: "github.com/Prometheus-Blaze",
    },
    {
      id: "vercel",
      label: "Vercel",
      subtitle: "aditya-tomars-projects-4ec9fa97",
      url: "https://vercel.com/aditya-tomars-projects-4ec9fa97",
      placeholderHandle: "vercel.com/aditya-tomars-projects-4ec9fa97",
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      subtitle: "in/aditya-tomar-547-spa",
      url: "https://www.linkedin.com/in/aditya-tomar-547-spa",
      placeholderHandle: "linkedin.com/in/aditya-tomar-547-spa",
    },
    {
      id: "instagram",
      label: "Instagram",
      subtitle: "@adi.tya_t0mar",
      url: "https://www.instagram.com/adi.tya_t0mar/",
      placeholderHandle: "instagram.com/adi.tya_t0mar",
    },
  ] as CreatorSocialLink[],
};
