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

export function SewerTick({
  g,
  onToggle,
  className,
}: {
  g: SewerGroup;
  onToggle: () => void;
  className: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={g.on}
      aria-label={`Masukkan ${g.nama}`}
      onClick={onToggle}
      className={`${className} w-11 h-11 items-center justify-center`}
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
  );
}

/** What to know before this person is added. */
export function SewerNotes({ g }: { g: SewerGroup }) {
  return (
    <>
      {g.existing && <RowMeta>Ditambahkan ke gajian yang sudah ada</RowMeta>}
      {g.missingRate > 0 && (
        <RowMeta tone="warning">{g.missingRate} kartu belum ada upah di batch</RowMeta>
      )}
      {g.paidBefore > 0 && (
        <RowMeta tone="warning">{g.paidBefore} kartu sudah pernah digajikan</RowMeta>
      )}
    </>
  );
}

export function SewerCards({ g, onCard, onMore }: Pick<SewerRowProps, "g" | "onCard" | "onMore">) {
  return (
    <>
      {g.cards.map((it, i) => (
        <KartuLine key={it.jahitCardId} it={it} onOpen={() => onCard(i)} />
      ))}
      <button type="button" onClick={onMore} className={`${linkCls} w-full min-h-11 text-left`}>
        + Permak atau tambahan
      </button>
    </>
  );
}

/** One sewer with cards that are not paid yet. */
export default function SewerRow({ g, open, onOpen, onToggle, onCard, onMore }: SewerRowProps) {
  return (
    <div className="relative">
      <SewerTick g={g} onToggle={onToggle} className="absolute left-1 top-3 z-10 flex" />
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
              <SewerCards g={g} onCard={onCard} onMore={onMore} />
            </div>
          )
        }
      >
        <RowMeta>
          {g.cards.length} kartu, {g.pcs} pcs
        </RowMeta>
        <SewerNotes g={g} />
        <span className={linkCls}>{open ? "Tutup" : "Lihat kartu"}</span>
      </PhotoRow>
    </div>
  );
}
