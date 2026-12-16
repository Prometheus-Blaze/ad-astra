import type { EpistemicType, LayerStatus } from "../../types";

const STYLES: Record<EpistemicType, string> = {
  OBSERVED: "bg-[#10B981]/20 text-[#6EE7B7] border-[#34D399]/45",
  REANALYSED: "bg-[#06B6D4]/20 text-[#67E8F9] border-[#22D3EE]/45",
  MODELLED: "bg-[#F97316]/20 text-[#FDBA74] border-[#FB923C]/45",
  RECONSTRUCTED: "bg-[#6366F1]/22 text-[#C7D2FE] border-[#818CF8]/45",
  ILLUSTRATIVE: "bg-[#64748B]/25 text-[#CBD5E1] border-[#94A3B8]/40",
};

export function EpistemicBadge({
  type,
  status,
}: {
  type: EpistemicType;
  status?: LayerStatus;
}) {
  if (status === "integration_required") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#818CF8]/45 bg-[#6366F1]/20 px-3 py-1 text-[15px] font-bold tracking-wider text-[#C7D2FE] uppercase">
        API KEY NEEDED
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-[15px] font-bold tracking-wider uppercase ${STYLES[type]}`}
      title={`Scientific evidence class: ${type}`}
    >
      {type}
    </span>
  );
}
