import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, KeyRound, X } from "lucide-react";
import { api } from "../../api/client";
import { useAtlasStore } from "../../store/useAtlasStore";
import type { ProvenanceRecord } from "../../types";
import { EpistemicBadge } from "../shared/EpistemicBadge";

export function ProvenanceModal() {
  const provenanceId = useAtlasStore((s) => s.provenanceModalDatasetId);
  const openProvenanceModal = useAtlasStore((s) => s.openProvenanceModal);
  const integrationsOpen = useAtlasStore((s) => s.integrationsOpen);
  const setIntegrationsOpen = useAtlasStore((s) => s.setIntegrationsOpen);
  const integrations = useAtlasStore((s) => s.integrations);

  const [record, setRecord] = useState<ProvenanceRecord | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!provenanceId) {
      setRecord(null);
      return;
    }
    setLoading(true);
    api
      .getProvenance(provenanceId)
      .then((res) => {
        setRecord(res);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [provenanceId]);

  if (!provenanceId && !integrationsOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#03101D]/80 p-4">
      <div className="atlas-panel paper-grain w-full max-w-4xl rounded-3xl p-7 max-h-[88vh] overflow-y-auto atlas-scroll">
        <div className="flex items-start justify-between gap-4 border-b border-[#38BDF8]/25 pb-4">
          <div>
            <h2 className="font-display text-[28px] font-bold text-[#EEF7FF]">
              {provenanceId ? "Scientific Provenance & Citation" : "Scientific Data Sources & API Integrations"}
            </h2>
            <p className="text-[17px] text-[#B0D4EC]">
              Transparent data lineage, measurement certainty, and external service configuration
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => {
              openProvenanceModal(null);
              setIntegrationsOpen(false);
            }}
            className="rounded-xl p-2 text-[#B0D4EC] hover:bg-[#0D365C] hover:text-[#EEF7FF] cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {provenanceId && (
          <div className="mt-5 space-y-4 text-[18px]">
            {loading && <div className="py-8 text-center text-[#B0D4EC]">Loading provenance…</div>}
            {record && (
              <>
                <div className="flex flex-wrap items-center gap-2.5">
                  <EpistemicBadge type={record.epistemic_type} />
                  <span className="font-mono-tech text-[16px] text-[#B0D4EC]">{record.product_version}</span>
                </div>
                <h3 className="font-display text-[25px] font-bold text-[#EEF7FF]">{record.title}</h3>
                <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#0A2A48]/85 p-4 border border-[#38BDF8]/25 text-[17px]">
                  <div><strong className="text-[#EEF7FF]">Provider:</strong> <span className="text-[#B0D4EC]">{record.provider}</span></div>
                  <div><strong className="text-[#EEF7FF]">Units:</strong> <span className="text-[#B0D4EC]">{record.units}</span></div>
                  <div><strong className="text-[#EEF7FF]">Spatial Res:</strong> <span className="text-[#B0D4EC]">{record.spatial_resolution}</span></div>
                  <div><strong className="text-[#EEF7FF]">Temporal Res:</strong> <span className="text-[#B0D4EC]">{record.temporal_resolution}</span></div>
                </div>
                <div>
                  <strong className="text-[#EEF7FF]">Methodology:</strong>
                  <p className="mt-1 text-[#B0D4EC] leading-relaxed">{record.methodology}</p>
                </div>
                <div>
                  <strong className="text-[#EEF7FF]">Quality Flags:</strong>
                  <p className="mt-1 text-[#B0D4EC] leading-relaxed">{record.quality_flags}</p>
                </div>
                <div>
                  <strong className="text-[#EEF7FF]">Known Limitations:</strong>
                  <p className="mt-1 text-[#B0D4EC] leading-relaxed">{record.limitations}</p>
                </div>
                <div className="rounded-xl bg-[#072038]/90 border border-[#38BDF8]/25 p-3.5 font-mono-tech text-[16px] text-[#EEF7FF]">
                  {record.citation}
                </div>
                <a
                  href={record.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 font-bold text-[#22D3EE] hover:underline"
                >
                  <span>Visit Authoritative Source Documentation</span>
                  <ExternalLink className="w-5 h-5" />
                </a>
              </>
            )}
          </div>
        )}

        {integrationsOpen && integrations && (
          <div className="mt-5 space-y-6 text-[18px]">
            <div>
              <h3 className="text-[17px] font-bold uppercase tracking-wider text-[#34D399] mb-2.5">
                Active Open Scientific Providers (No Key Required)
              </h3>
              <div className="space-y-2.5">
                {integrations.open_providers.map((p) => (
                  <div
                    key={p.provider}
                    className="flex items-start gap-3 rounded-xl border border-[#34D399]/35 bg-[#0A2A48]/85 p-3.5"
                  >
                    <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0 mt-1" />
                    <div>
                      <div className="font-bold text-[#EEF7FF]">{p.provider}</div>
                      <div className="text-[17px] text-[#B0D4EC]">{p.message}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-[17px] font-bold uppercase tracking-wider text-[#A5B4FC] mb-2.5">
                Authenticated Integrations (Honest Status — Never Simulated)
              </h3>
              <div className="space-y-2.5">
                {integrations.authenticated_providers.map((p) => (
                  <div
                    key={p.provider}
                    className="flex items-start gap-3 rounded-xl border border-[#38BDF8]/25 bg-[#0A2A48]/85 p-3.5"
                  >
                    <KeyRound
                      className={`w-5 h-5 shrink-0 mt-1 ${
                        p.configured ? "text-[#34D399]" : "text-[#A5B4FC]"
                      }`}
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#EEF7FF]">{p.provider}</span>
                        <span className="font-mono-tech text-[15px] uppercase text-[#B0D4EC]">
                          {p.status}
                        </span>
                      </div>
                      <p className="text-[17px] text-[#B0D4EC] mt-0.5">{p.message}</p>
                      <a
                        href={p.docs_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 mt-1.5 text-[16px] font-bold text-[#22D3EE] hover:underline"
                      >
                        <span>Setup Guide</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
