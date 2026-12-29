import { PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { Check } from "lucide-react";
import { fmtRp, linkCls } from "../../../shared/lib/format";
import type { SewerGroup } from "../jahitTeam";
import KartuLine from "./KartuLine";

interface SewerRowProps {
  g: SewerGroup;
  open: boolean;
  onOpen: () => void;
  onToggle: () => void;
  onCard: (index: number) => void;
  onMore: () => void;
}

/** One sewer with cards that are not paid yet. */
export default function SewerRow({ g, open, onOpen, onToggle, onCard, onMore }: SewerRowProps) {
  return (
    <div className="relative">
      <button
        type="button"
        role="checkbox"
        aria-checked={g.on}
        aria-label={`Masukkan ${g.nama}`}
        onClick={onToggle}
        className="absolute left-1 top-3 z-10 w-11 h-11 flex items-center justify-center"
      >
        <span
          className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center ${
            g.on
              ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
              : "border-aurum-border-strong"
          }`}
        >
          {g.on && <Check size={16} strokeWidth={3} aria-hidden="true" />}
        </span>
      </button>
      <PhotoRow
        showPhoto={false}
        className={`pl-12 ${g.missingRate + g.paidBefore > 0 ? "ring-2 ring-aurum-warning" : ""}`}
        title={g.nama}
        aside={fmtRp(g.total)}
        onOpen={onOpen}
        openLabel={`${open ? "Tutup" : "Lihat"} kartu ${g.nama}`}
        footer={
          open && (
            <div className="-ml-9 pl-1 pr-1.5 mt-2 border-t border-aurum-border divide-y divide-aurum-border">
              {g.cards.map((it, i) => (
                <KartuLine key={it.jahitCardId} it={it} onOpen={() => onCard(i)} />
              ))}
              <button
                type="button"
                onClick={onMore}
                className={`${linkCls} w-full min-h-11 text-left`}
              >
                + Permak atau tambahan
              </button>
            </div>
          )
        }
      >
        <RowMeta>
          {g.cards.length} kartu, {g.pcs} pcs
        </RowMeta>
        {g.existing && <RowMeta>Ditambahkan ke gajian yang sudah ada</RowMeta>}
        {g.missingRate > 0 && (
          <RowMeta tone="warning">{g.missingRate} kartu belum ada upah di batch</RowMeta>
        )}
        {g.paidBefore > 0 && (
          <RowMeta tone="warning">{g.paidBefore} kartu sudah pernah digajikan</RowMeta>
        )}
        <span className={linkCls}>{open ? "Tutup" : "Lihat kartu"}</span>
      </PhotoRow>
    </div>
  );
}
