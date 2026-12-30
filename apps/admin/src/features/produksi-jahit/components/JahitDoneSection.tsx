import { useMemo, useState } from "react";
import { useDoneJahitCards } from "../hooks";
import type { JahitCard } from "../schema";
import { cardWarnaLabel, fmtDate, groupCardsByKode } from "../utils";

export default function JahitDoneSection({
  onPrint,
  onPrintGroup,
  embedded = false,
}: {
  onPrint?: (card: JahitCard) => void;
  onPrintGroup?: (cards: JahitCard[]) => void;
  embedded?: boolean;
}) {
  const [toggled, setOpen] = useState(false);
  const open = embedded || toggled;
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");

  const { cards, loading } = useDoneJahitCards({ dateFrom, dateTo, search }, open);
  const groups = useMemo(() => groupCardsByKode(cards), [cards]);

  return (
    <div className={embedded ? "" : "mt-4 bg-aurum-surface-raised border border-aurum-border"}>
      {!embedded && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3"
        >
          <span className="font-body text-[11px] text-aurum-text">Arsip Selesai</span>
          <span aria-hidden className="text-aurum-text-muted text-xs">
            {open ? "▾ Tutup" : "▸ Buka"}
          </span>
        </button>
      )}

      {open && (
        <div className={embedded ? "space-y-3" : "border-t border-aurum-border p-3 space-y-3"}>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-aurum-bg border border-aurum-border px-2 py-1.5 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent"
            />
            <span className="text-aurum-text-muted/70 text-xs">—</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-aurum-bg border border-aurum-border px-2 py-1.5 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode..."
              className="flex-1 lg:flex-none lg:w-72 min-w-[120px] bg-aurum-bg border border-aurum-border px-2 py-1.5 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent"
            />
          </div>

          {loading ? (
            <p className="text-xs text-aurum-text-muted text-center py-4">Memuat...</p>
          ) : cards.length === 0 ? (
            <p className="text-xs text-aurum-text-muted text-center py-4">
              Belum ada kartu selesai untuk filter ini.
            </p>
          ) : (
            <div className="space-y-3 lg:space-y-0 lg:columns-[380px] lg:gap-5">
              {groups.map((group) => (
                <div key={group.kode} className="lg:!mb-4 lg:break-inside-avoid">
                  <div className="flex items-center justify-between gap-2 px-0.5 pb-1">
                    <p className="font-medium text-aurum-text text-xs truncate">{group.kode}</p>
                    <div className="shrink-0 flex items-center gap-2">
                      <p className="text-aurum-text-muted/70 text-[10px]">
                        {group.cards.length} kartu
                      </p>
                      {onPrintGroup && (
                        <button
                          type="button"
                          onClick={() => onPrintGroup(group.cards)}
                          className="px-2 py-1 text-[10px] font-body text-aurum-accent border border-aurum-accent/50 hover:bg-aurum-accent/10 transition"
                        >
                          🖶 Cetak semua
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1">
                    {group.cards.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 bg-aurum-surface px-2.5 py-2 text-xs"
                      >
                        <p className="text-aurum-text-muted min-w-0 truncate">
                          {c.size} · {cardWarnaLabel(c.warna)} · {c.qty} pcs
                          {c.karyawan_nama ? ` · ${c.karyawan_nama}` : ""}
                        </p>
                        <div className="shrink-0 flex items-center gap-2">
                          <p className="text-aurum-text-muted/70">{fmtDate(c.done_at)}</p>
                          {onPrint && (
                            <button
                              type="button"
                              onClick={() => onPrint(c)}
                              aria-label={`Cetak kartu ${c.kode_produk} ${c.size} ${c.warna}`}
                              className="px-1.5 py-0.5 text-aurum-text-muted border border-aurum-border hover:border-aurum-accent hover:text-aurum-accent transition"
                            >
                              🖶
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
