import { InfoTip, NumberStepper } from "@deera/shared/components/aurum";
import { useState } from "react";
import { warnaName } from "../../../shared/warna";
import type { BukuPotonganData } from "../schema";
import {
  ALL_LOC,
  bukuRow,
  bukuSeharusnyaForLoc,
  bukuSummary,
  computeSizeCount,
  locLabelOf,
  NO_WARNA,
  parseCount,
  SIZE_COLORS,
  signed,
} from "../utils";

const round =
  "w-11 h-11 shrink-0 rounded-full bg-aurum-surface-raised font-body text-xl font-extrabold leading-none text-aurum-text disabled:opacity-30";
const linkButton =
  "min-h-11 font-body text-sm font-bold text-aurum-text underline underline-offset-4";
const asEntry = (n: number | null) => (n === null ? "" : String(n));

export default function SizeCountSection({
  kode,
  size,
  sizeRows,
  loc,
  entries,
  totalRaw,
  unchecked = {},
  missing,
  dikerjakan = 0,
  buku,
  onEntry,
  onTotal,
  twoColumns = false,
}: Parameters<typeof computeSizeCount>[0] & {
  dikerjakan?: number;
  buku?: BukuPotonganData;
  onEntry: (id: string | number, value: string) => void;
  onTotal: (size: string, value: string) => void;
  twoColumns?: boolean;
}) {
  const [opensTotal, setOpensTotal] = useState(false);
  const c = computeSizeCount({ kode, size, sizeRows, loc, entries, totalRaw, unchecked, missing });
  const book = bukuSummary(buku, kode, size);
  const showTotal = c.hasColors && (opensTotal || parseCount(totalRaw) !== null);
  const tip = [
    book &&
      `Buku potongan: dipotong ${book.expected}${book.reject ? `, reject ${book.reject}` : ""}, terjual ${book.sold}, dikirim ${book.dikirim ?? 0}, jadi seharusnya di ${loc === ALL_LOC.key ? "semua lokasi" : locLabelOf(loc)} masih ada ${bukuSeharusnyaForLoc(book, loc)} pcs.`,
    dikerjakan > 0 && `Tim jahit sudah mengerjakan ${dikerjakan} pcs.`,
  ]
    .filter(Boolean)
    .join(" ");

  function stepAll(by: number) {
    for (const it of c.items) onEntry(it.row.id, String(Math.max(0, it.counted + by)));
  }

  return (
    <section data-testid={`size-${size}`} className="pb-3">
      <div className="sticky top-0 z-10 bg-aurum-surface flex items-center gap-2 min-h-11">
        <h3
          className={`font-body text-base font-extrabold ${SIZE_COLORS[size] ?? "text-aurum-text"}`}
        >
          {size}
        </h3>
        <span className="font-body text-sm font-semibold tabular-nums text-aurum-text-muted">
          catatan {c.systemTotal}
          {book && (
            <span data-testid={`buku-${size}`}>, buku {bukuSeharusnyaForLoc(book, loc)}</span>
          )}
        </span>
        {tip && <InfoTip label={`Penjelasan ${size}`} text={tip} />}
        {c.hasColors && !showTotal && (
          <button
            type="button"
            onClick={() => setOpensTotal(true)}
            className={`${linkButton} ml-auto`}
          >
            Isi total saja
          </button>
        )}
      </div>

      {showTotal && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 mb-1 rounded-2xl bg-aurum-accent-soft">
          <span className="font-body text-[15px] font-bold leading-tight">
            Total dihitung
            <span className="block text-sm font-semibold text-aurum-text-muted">
              Warna boleh menyusul
            </span>
          </span>
          <NumberStepper
            label={`Total dihitung ${size}`}
            value={parseCount(totalRaw)}
            placeholder={String(c.systemTotal)}
            onChange={(n) => onTotal(size, asEntry(n))}
          />
        </div>
      )}

      <div
        className={`divide-y divide-aurum-border ${twoColumns ? "grid grid-cols-2 gap-x-8" : ""}`}
      >
        {c.items.map(({ row, old }) => {
          const hasColor = !!row.warna && row.warna !== NO_WARNA;
          const val = parseCount((entries ?? {})[String(row.id)]);
          const diff = val === null ? 0 : val - old;
          const rowBook = bukuRow(buku, row.kode, row.size, row.warna);
          return (
            <div
              key={row.id}
              className={`flex items-center gap-2 py-1 ${twoColumns ? "border-t border-aurum-border" : ""}`}
            >
              <span className="flex-1 min-w-0 font-body">
                <span className="block text-[15px] font-bold leading-tight break-words">
                  {hasColor ? warnaName(row.warna) : "Stok"}
                </span>
                <span className="block text-sm font-semibold leading-tight tabular-nums text-aurum-text-muted">
                  catatan {old}
                  {rowBook && `, buku ${bukuSeharusnyaForLoc(rowBook, loc)}`}
                  {!!unchecked[String(row.id)] && `, ${unchecked[String(row.id)]} belum dicek`}
                  {diff !== 0 && (
                    <b className={diff < 0 ? "text-aurum-danger" : "text-aurum-success"}>
                      {" "}
                      ({signed(diff)})
                    </b>
                  )}
                </span>
              </span>
              <NumberStepper
                label={`${hasColor ? row.warna : "Stok"}, ukuran ${size}`}
                value={val}
                placeholder={String(old)}
                changed={diff !== 0}
                onChange={(n) => onEntry(row.id, asEntry(n))}
              />
            </div>
          );
        })}
      </div>

      {c.items.length > 1 && (
        <div
          className={`flex items-center gap-2 pt-2 border-t border-aurum-border ${twoColumns ? "max-w-[calc(50%-1rem)] ml-auto" : ""}`}
        >
          <span className="flex-1 font-body text-[15px] font-bold leading-tight">
            1 seri
            <span className="block text-sm font-semibold text-aurum-text-muted">
              semua warna sekaligus
            </span>
          </span>
          <button
            type="button"
            aria-label={`Kurangi 1 seri ${size}`}
            disabled={c.items.every((it) => it.counted === 0)}
            onClick={() => stepAll(-1)}
            className={round}
          >
            −
          </button>
          <span aria-hidden="true" className="w-12" />
          <button
            type="button"
            aria-label={`Tambah 1 seri ${size}`}
            onClick={() => stepAll(1)}
            className={round}
          >
            +
          </button>
        </div>
      )}

      {c.pending && c.pending.next > 0 && (
        <p
          data-testid={`pending-${size}`}
          className="mt-2 px-3 py-2 rounded-2xl bg-aurum-danger-soft font-body text-sm font-bold text-aurum-danger"
        >
          {c.pending.next} pcs belum ada warna
        </p>
      )}
      {c.over && (
        <p className="mt-2 font-body text-sm font-semibold text-aurum-danger">
          Jumlah warna ({c.colorSum}) lebih besar dari total. Naikkan total atau kurangi warna.
        </p>
      )}
    </section>
  );
}
