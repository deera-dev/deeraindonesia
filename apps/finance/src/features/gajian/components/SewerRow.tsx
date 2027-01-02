import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { Check } from "lucide-react";
import { useEffect, useRef } from "react";
import { fmtRp, linkCls } from "../../../shared/lib/format";
import { cardKey } from "../jahitDraft";
import type { SewerGroup } from "../jahitTeam";
import KartuLine from "./KartuLine";
import RowLinks from "./RowLinks";

interface SewerRowProps {
  g: SewerGroup;
  open: boolean;
  onOpen: () => void;
  onToggle: () => void;
  onCard: (index: number) => void;
  onAdd: () => void;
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
      {g.existing && (
        <RowMeta>Ditambah ke {fmtRp(g.existing.total_upah)} yang sudah masuk gajian</RowMeta>
      )}
      {g.missingRate > 0 && (
        <RowMeta tone="warning">{g.missingRate} kartu belum ada upahnya, pilih dulu</RowMeta>
      )}
      {g.paidBefore > 0 && (
        <RowMeta tone="warning">{g.paidBefore} kartu sudah pernah digaji, cek dulu</RowMeta>
      )}
    </>
  );
}

export function SewerCards({
  g,
  onCard,
  onAdd,
  onMore,
}: Pick<SewerRowProps, "g" | "onCard" | "onAdd" | "onMore">) {
  return (
    <>
      <div className="divide-y divide-aurum-border">
        {g.cards.map((it, i) => (
          <KartuLine key={cardKey(it)} it={it} onOpen={() => onCard(i)} />
        ))}
      </div>
      <Button variant="outline" className="mt-1 w-full" onClick={onAdd}>
        + Tambah kartu
      </Button>
      <button type="button" onClick={onMore} className={`${linkCls} w-full min-h-11 text-left`}>
        + Permak atau tambahan
      </button>
    </>
  );
}

/** One sewer with cards that are not paid yet. */
export default function SewerRow({
  g,
  open,
  onOpen,
  onToggle,
  onCard,
  onAdd,
  onMore,
}: SewerRowProps) {
  const row = useRef<HTMLDivElement>(null);

  // New cards open their person, who may be further down the list.
  useEffect(() => {
    if (open) row.current?.scrollIntoView?.({ block: "nearest" });
  }, [open]);

  return (
    <div ref={row} className="relative scroll-mt-20 scroll-mb-52">
      <SewerTick g={g} onToggle={onToggle} className="absolute left-1 top-3 z-10 flex" />
      <PhotoRow
        showPhoto={false}
        className={`pl-12 ${g.missingRate + g.paidBefore > 0 ? "ring-2 ring-aurum-warning" : ""}`}
        title={g.nama}
        aside={fmtRp(g.total)}
        onOpen={onOpen}
        openLabel={`${open ? "Tutup" : "Lihat"} kartu ${g.nama}`}
        footer={
          open ? (
            <div className="-ml-9 pl-1 pr-1.5 mt-2 border-t border-aurum-border">
              <SewerCards g={g} onCard={onCard} onAdd={onAdd} onMore={onMore} />
            </div>
          ) : (
            <RowLinks>
              <button type="button" onClick={onOpen} aria-hidden="true" tabIndex={-1}>
                Lihat kartu
              </button>
              <button type="button" onClick={onAdd} aria-label={`Tambah kartu ${g.nama}`}>
                + Tambah kartu
              </button>
            </RowLinks>
          )
        }
      >
        <RowMeta>
          {g.cards.length} kartu, {g.pcs} pcs
        </RowMeta>
        <SewerNotes g={g} />
        {open && <span className={linkCls}>Tutup</span>}
      </PhotoRow>
    </div>
  );
}
