import type { SVGProps } from "react";
import { ExternalLink, Mail, Sparkles, X, Code2 } from "lucide-react";
import { CREATOR_PROFILE, type CreatorSocialLink } from "../../config/creatorProfile";
import { useAtlasStore } from "../../store/useAtlasStore";

function GitHubGlyph(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-2.14c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.07.78 2.15v3.18c0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function VercelGlyph(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 3 22.5 20.5h-21L12 3Z" />
    </svg>
  );
}

function LinkedInGlyph(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

function InstagramGlyph(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const ICON_MAP: Record<CreatorSocialLink["id"], typeof GitHubGlyph> = {
  github: GitHubGlyph,
  vercel: VercelGlyph,
  linkedin: LinkedInGlyph,
  instagram: InstagramGlyph,
};

const ACCENT_MAP: Record<CreatorSocialLink["id"], string> = {
  github: "border-[#38BDF8]/40 bg-[#0A2F52]/90 hover:border-[#22D3EE] hover:bg-[#0D3C68]",
  vercel: "border-[#34D399]/40 bg-[#0A2F52]/90 hover:border-[#34D399] hover:bg-[#0B3B55]",
  linkedin: "border-[#60A5FA]/45 bg-[#0A2F52]/90 hover:border-[#60A5FA] hover:bg-[#0D3C68]",
  instagram: "border-[#FB923C]/45 bg-[#0A2F52]/90 hover:border-[#FB923C] hover:bg-[#19304E]",
};

export function AboutMeModal() {
  const aboutOpen = useAtlasStore((s) => s.aboutOpen);
  const setAboutOpen = useAtlasStore((s) => s.setAboutOpen);

  if (!aboutOpen) return null;

  return (
    <div
      data-testid="about-me-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020B16]/82 p-4"
      onClick={() => setAboutOpen(false)}
    >
      <div
        className="atlas-panel paper-grain relative w-full max-w-4xl rounded-3xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto atlas-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top gradient highlight bar */}
        <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#22D3EE] via-[#818CF8] to-[#FB923C] rounded-t-3xl" />

        {/* Header Row */}
        <div className="flex items-start justify-between gap-4 border-b border-[#38BDF8]/25 pb-5">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0891B2] via-[#4F46E5] to-[#F97316] font-display text-[26px] font-bold text-white shadow-lg border border-white/25">
              {CREATOR_PROFILE.initials}
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/35 bg-[#0891B2]/20 px-3 py-0.5 text-[14px] font-bold text-[#67E8F9] uppercase tracking-wider mb-1">
                <Sparkles className="w-4 h-4 text-[#22D3EE]" />
                <span>Creator &amp; Architect</span>
              </div>
              <h2 className="font-display text-[32px] font-bold text-[#EEF7FF] leading-tight">
                {CREATOR_PROFILE.name}
              </h2>
              <p className="text-[18px] font-bold text-[#38BDF8]">
                {CREATOR_PROFILE.role}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close About Me modal"
            onClick={() => setAboutOpen(false)}
            className="rounded-xl p-2 text-[#B0D4EC] hover:bg-[#0D365C] hover:text-[#EEF7FF] cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Bio & Headline */}
        <div className="mt-5 space-y-4">
          <div className="rounded-2xl border border-[#38BDF8]/25 bg-[#0A2A48]/80 p-5">
            <p className="font-display text-[22px] font-semibold text-[#EEF7FF] leading-snug">
              “{CREATOR_PROFILE.headline}”
            </p>
            <p className="mt-2.5 text-[18px] leading-relaxed text-[#B0D4EC]">
              {CREATOR_PROFILE.bio}
            </p>
          </div>

          {/* 3 Engineering Highlights for Curious Visitors & Recruiters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {CREATOR_PROFILE.highlights.map((h) => (
              <div
                key={h.title}
                className="rounded-2xl border border-[#38BDF8]/25 bg-[#0A2A48]/75 p-4"
              >
                <div className="flex items-center gap-2 font-display text-[19px] font-bold text-[#EEF7FF]">
                  <Code2 className="w-5 h-5 text-[#22D3EE] shrink-0" />
                  <span>{h.title}</span>
                </div>
                <p className="mt-1.5 text-[16px] leading-snug text-[#B0D4EC]">
                  {h.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Stack Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {CREATOR_PROFILE.stack.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-[#38BDF8]/30 bg-[#082440] px-3.5 py-1 font-mono-tech text-[15px] font-bold text-[#BAE6FD]"
              >
                {tech}
              </span>
            ))}
          </div>

          {/* Interactive Profile Hyperlinks */}
          <div className="pt-2">
            <h3 className="text-[17px] font-bold uppercase tracking-wider text-[#B0D4EC] mb-3">
              Connect &amp; Explore Projects
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CREATOR_PROFILE.links.map((item) => {
                const Icon = ICON_MAP[item.id];
                const hasUrl = Boolean(item.url && item.url.trim().length > 0);
                if (hasUrl) {
                  return (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`profile-link-${item.id}`}
                      className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all hover:-translate-y-0.5 shadow-sm ${ACCENT_MAP[item.id]}`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#071D33] text-[#EEF7FF] border border-[#38BDF8]/30">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display text-[20px] font-bold text-[#EEF7FF]">
                            {item.label}
                          </div>
                          <div className="text-[15px] font-mono-tech text-[#B0D4EC] truncate">
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <ExternalLink className="w-5 h-5 shrink-0 text-[#38BDF8] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </a>
                  );
                }

                return (
                  <div
                    key={item.id}
                    data-testid={`profile-link-${item.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-[#38BDF8]/30 bg-[#082440]/60 p-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#071D33] text-[#7DD3FC]/70 border border-[#38BDF8]/25">
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-[20px] font-bold text-[#EEF7FF]">
                          {item.label}
                        </div>
                        <div className="text-[15px] text-[#B0D4EC] truncate">
                          {item.placeholderHandle}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {CREATOR_PROFILE.email && (
              <div className="mt-3 flex justify-end">
                <a
                  href={`mailto:${CREATOR_PROFILE.email}`}
                  className="inline-flex items-center gap-2 text-[16px] font-bold text-[#7DD3FC] hover:text-[#22D3EE] hover:underline"
                >
                  <Mail className="w-4 h-4" />
                  <span>{CREATOR_PROFILE.email}</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
