import { useMemo } from "react";
import type { JahitCard as JahitCardType, KodeGroup } from "../schema";
import { groupCardsByKode } from "../utils";
import JahitCard from "./JahitCard";

export default function JahitColumn({
  label,
  cards,
  active = true,
  onPrintGroup,
  onMarkGroupDone,
  ...cardHandlers
}: {
  label: string;
  cards: JahitCardType[];
  active?: boolean;
  onPrintGroup?: (cards: JahitCardType[]) => void;
  onMarkGroupDone?: (group: KodeGroup) => void;
  onUnassign?: (card: JahitCardType) => void;
  onMarkDone?: (card: JahitCardType) => void;
  onPrint?: (card: JahitCardType) => void;
  onReceive?: (card: JahitCardType) => void;
}) {
  const groups = useMemo(() => groupCardsByKode(cards), [cards]);

  return (
    <div
      className={`${active ? "block" : "hidden"} md:block flex-1 min-w-0 bg-aurum-surface-raised border border-aurum-border`}
    >
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-aurum-border">
        <p className="font-body text-[11px] text-aurum-text">{label}</p>
        <span className="text-xs font-semibold text-aurum-text-muted">{cards.length}</span>
      </div>
      <div className="p-2 space-y-3">
        {cards.length === 0 ? (
          <p className="text-xs text-aurum-text-muted text-center py-6">Belum ada kartu.</p>
        ) : (
          groups.map((group) => (
            <div key={group.kode}>
              <div className="flex items-start justify-between gap-2 px-0.5 pb-1.5">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-aurum-text truncate">{group.kode}</p>
                  <p className="text-xs text-aurum-text-muted truncate">{group.nama}</p>
                </div>
                <p className="shrink-0 text-xs font-semibold text-aurum-accent">
                  {group.totalQty} pcs
                </p>
              </div>
              {onPrintGroup && (
                <button
                  type="button"
                  onClick={() => onPrintGroup(group.cards)}
                  className="w-full mb-2 py-1.5 text-[11px] font-body text-aurum-accent border border-aurum-accent/50 hover:bg-aurum-accent/10 transition"
                >
                  🖶 Cetak Semua Kartu ({group.cards.length})
                </button>
              )}
              {onMarkGroupDone && (
                <button
                  type="button"
                  onClick={() => onMarkGroupDone(group)}
                  className="w-full mb-2 py-1.5 text-[11px] font-body text-aurum-success border border-aurum-success/50 hover:bg-aurum-success/10 transition"
                >
                  ✓ Tandai Selesai Semua ({group.cards.length})
                </button>
              )}
              <div className="space-y-2">
                {group.cards.map((card) => (
                  <JahitCard key={card.id} card={card} showKode={false} {...cardHandlers} />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
