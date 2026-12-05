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
} from "../utils";

const inputCls =
  "w-16 text-center py-2.5 px-1 text-base border focus:outline-none focus:border-skin-accent transition bg-skin-card text-skin-text placeholder:text-skin-text3";

function CountStepper({
  value,
  base,
  onChange,
  label,
  className,
}: {
  value: unknown;
  base: number;
  onChange: (value: string) => void;
  label: string;
  className: { placeholder: string; input: string };
}) {
  const cur = parseCount(value);
  const step = (d: number) => onChange(String(Math.max(0, (cur ?? base) + d)));
  const btn =
    "w-10 h-10 flex-shrink-0 border border-skin-bdr text-lg text-skin-text2 hover:border-skin-accent hover:text-skin-accent-text transition flex items-center justify-center";
  return (
    <div className="flex items-center gap-1.5 flex-shrink-0">
      <button
        type="button"
        onClick={() => step(-1)}
        aria-label={`Kurangi ${label}`}
        className={btn}
      >
        −
      </button>
      <input
        data-count-input
        type="number"
        inputMode="numeric"
        enterKeyHint="next"
        min="0"
        aria-label={label}
        value={(value as string | number | null | undefined) ?? ""}
        placeholder={className.placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={className.input}
      />
      <button type="button" onClick={() => step(1)} aria-label={`Tambah ${label}`} className={btn}>
        +
      </button>
    </div>
  );
}

export default function SizeCountSection({
  kode,
  size,
  sizeRows,
  loc,
  entries,
  totalRaw,
  dikerjakan = 0,
  buku,
  onEntry,
  onTotal,
}: Parameters<typeof computeSizeCount>[0] & {
  dikerjakan?: number;
  buku?: BukuPotonganData;
  onEntry: (id: string | number, value: string) => void;
  onTotal: (size: string, value: string) => void;
}) {
  const c = computeSizeCount({ kode, size, sizeRows, loc, entries, totalRaw });

  function plusOneAll() {
    for (const it of c.items) onEntry(it.row.id, String(it.next + 1));
  }

  return (
    <section className="px-4 py-3" data-testid={`size-${size}`}>
      <div className="flex items-center gap-2 flex-wrap mb-2">
        <h3 className={`text-sm font-black uppercase ${SIZE_COLORS[size] ?? "text-skin-text"}`}>
          {size}
        </h3>
        <span className="text-xs text-skin-text3">stok sekarang {c.systemTotal} pcs</span>
        {dikerjakan > 0 && (
          <span
            className="text-xs text-skin-text3"
            title="Sudah dikerjakan Tim Jahit (info pembanding)"
          >
            ✂ {dikerjakan} dikerjakan
          </span>
        )}
      </div>

      {bukuSummary(buku, kode, size) && (
        <p data-testid={`buku-${size}`} className="text-xs text-skin-text2 mb-2">
          📒 Buku potongan: dipotong {bukuSummary(buku, kode, size)!.expected}, terjual{" "}
          {bukuSummary(buku, kode, size)!.sold}, dikirim{" "}
          {bukuSummary(buku, kode, size)!.dikirim ?? 0} → seharusnya{" "}
          {loc === ALL_LOC.key ? "" : `di ${locLabelOf(loc)} `}masih ada{" "}
          <b>{bukuSeharusnyaForLoc(bukuSummary(buku, kode, size), loc)} pcs</b>
          {loc === ALL_LOC.key && " (semua lokasi)"}
        </p>
      )}

      {c.hasColors && (
        <div className="flex items-center justify-between gap-3 mb-2 px-3 py-2 bg-skin-gold border border-skin-bdr-gold">
          <label className="text-sm font-medium text-skin-text">
            Total dihitung{" "}
            <span className="text-xs text-skin-text3">(boleh dulu, warna menyusul)</span>
          </label>
          <CountStepper
            label={`Total dihitung ${size}`}
            value={totalRaw}
            base={c.systemTotal}
            onChange={(v) => onTotal(size, v)}
            className={{ placeholder: String(c.systemTotal), input: `${inputCls} border-skin-bdr` }}
          />
        </div>
      )}

      <div className="divide-y divide-skin-bdr-lt">
        {c.items.map(({ row, old, entered }) => {
          const warnaLabel = row.warna && row.warna !== NO_WARNA ? row.warna : "Stok";
          const val = parseCount((entries ?? {})[String(row.id)]);
          const diff = val === null ? 0 : val - old;
          return (
            <div key={row.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="text-sm text-skin-text truncate">{warnaLabel}</p>
                <p className="text-xs text-skin-text3">
                  stok sekarang {old}
                  {bukuRow(buku, row.kode, row.size, row.warna) && (
                    <span
                      title={`Menurut buku potongan: dipotong − terjual − dikirim${
                        loc === ALL_LOC.key ? ", semua lokasi" : `, di ${locLabelOf(loc)}`
                      }`}
                    >
                      {" "}
                      · seharusnya{" "}
                      {bukuSeharusnyaForLoc(bukuRow(buku, row.kode, row.size, row.warna), loc)}
                    </span>
                  )}
                  {entered && diff !== 0 && (
                    <span
                      className={
                        diff < 0 ? " text-red-500 font-bold" : " text-emerald-600 font-bold"
                      }
                    >
                      {" "}
                      ({diff > 0 ? "+" : ""}
                      {diff})
                    </span>
                  )}
                </p>
              </div>
              <CountStepper
                label={`${warnaLabel}, ukuran ${size}`}
                value={(entries ?? {})[String(row.id)]}
                base={old}
                onChange={(v) => onEntry(row.id, v)}
                className={{
                  placeholder: String(old ?? 0),
                  input: `${inputCls} ${entered ? "border-skin-accent" : "border-skin-bdr"}`,
                }}
              />
            </div>
          );
        })}
      </div>

      {c.hasColors && c.pending && (
        <div
          data-testid={`pending-${size}`}
          className={`flex items-center justify-between mt-2 px-3 py-2 text-sm ${
            c.pending.next > 0
              ? "bg-red-500/10 border border-red-500/40 text-red-600 dark:text-red-400"
              : "text-skin-text3"
          }`}
        >
          <span>{c.pending.next > 0 ? "⚠ Belum masukin warna" : "✓ Semua sudah berwarna"}</span>
          <span className="font-bold tabular-nums">{c.pending.next} pcs</span>
        </div>
      )}
      {c.over && (
        <p className="text-xs text-red-500 mt-1">
          Jumlah warna ({c.colorSum}) lebih besar dari total — naikkan total atau kurangi warna.
        </p>
      )}

      {c.items.length > 1 && (
        <button
          type="button"
          onClick={plusOneAll}
          className="mt-2 text-xs px-3 py-1.5 border border-skin-accent text-skin-accent-text hover:bg-skin-accent hover:text-white transition font-bold uppercase tracking-wide"
        >
          + Seri lengkap (tambah 1 tiap warna)
        </button>
      )}
    </section>
  );
}
