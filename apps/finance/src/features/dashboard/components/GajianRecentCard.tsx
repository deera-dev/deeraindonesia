import { StatusBadge } from "@deera/shared/components/aurum";
import { fmtRp, fmtTanggalPendek } from "../../../shared/lib/format";
import type { GajianMinggu } from "../../gajian/schema";

const BREAKDOWN: [keyof GajianMinggu, string][] = [
  ["total_potong", "Potong"],
  ["total_jahit", "Jahit"],
  ["total_finishing", "Finishing"],
  ["total_kreatif", "Kreatif"],
  ["total_cmt", "CMT"],
];

export default function GajianRecentCard({ g, onClick }: { g: GajianMinggu; onClick: () => void }) {
  return (
    <div
      className="bg-aurum-surface border border-aurum-border p-4 cursor-pointer hover:border-aurum-accent transition"
      onClick={onClick}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <p className="font-body text-sm font-semibold text-aurum-text">
          Sabtu, {fmtTanggalPendek(g.tanggal_sabtu)}
        </p>
        {g.status === "final" ? (
          <StatusBadge status="selesai" label="Final" />
        ) : (
          <StatusBadge status="draf" />
        )}
      </div>
      <p className="font-body tabular-nums text-aurum-accent text-lg leading-none">
        {fmtRp(g.total_gaji)}
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-2">
        {BREAKDOWN.map(([key, label]) => {
          const val = g[key] as number | null | undefined;
          if (!val) return null;
          return (
            <p key={key} className="font-body text-xs text-aurum-text-muted">
              {label}: <span className="font-body tabular-nums">{fmtRp(val)}</span>
            </p>
          );
        })}
      </div>
    </div>
  );
}
