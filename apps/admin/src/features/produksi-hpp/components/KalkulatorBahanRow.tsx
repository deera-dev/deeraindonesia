import { NumberField } from "@deera/shared/components/aurum";
import type { BahanStat } from "../utils";

export type KalkulatorJenis = "motif" | "polos";

export interface KalkulatorRow {
  id: number;
  jenis: KalkulatorJenis;
  cari: boolean;
  pakai: string | null;
  harga: string | null;
}

export default function KalkulatorBahanRow({
  row,
  stat,
  fmtRp,
  fieldFullCls,
  canRemove,
  onChange,
  onJenis,
  onRemove,
}: {
  row: KalkulatorRow;
  stat: BahanStat | null | undefined;
  fmtRp: (n: number | string | null | undefined) => string;
  fieldFullCls: string;
  canRemove: boolean;
  onChange: (patch: Partial<KalkulatorRow>) => void;
  onJenis: (jenis: KalkulatorJenis) => void;
  onRemove: () => void;
}) {
  const pakai = row.pakai ?? (stat ? String(stat.avg) : "");
  const harga = row.harga ?? (stat?.avgHarga ? String(stat.avgHarga) : "");
  const jenisBtn = (value: KalkulatorJenis, label: string) => (
    <button
      type="button"
      onClick={() => onJenis(value)}
      className={`px-3 py-1.5 text-[11px] font-body transition ${
        row.jenis === value
          ? "bg-aurum-accent text-aurum-on-accent"
          : "text-aurum-text-muted hover:text-aurum-text"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="border border-aurum-border p-3 space-y-2" data-testid="kalkulator-bahan-row">
      <div className="flex items-center justify-between gap-2">
        <div className="flex border border-aurum-border">
          {jenisBtn("motif", "Motif")}
          {jenisBtn("polos", "Polos")}
        </div>
        <label className="flex items-center gap-1.5 text-[11px] text-aurum-text cursor-pointer">
          <input
            type="checkbox"
            checked={row.cari}
            onChange={(e) => onChange({ cari: e.target.checked })}
            className="accent-aurum-accent"
          />
          Cari harga maksimal
        </label>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label="Hapus bahan"
            className="text-aurum-danger hover:text-aurum-danger text-xl leading-none"
          >
            ×
          </button>
        )}
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <NumberField
            kind="decimal"
            min={0}
            value={pakai}
            onChange={(v) => onChange({ pakai: v })}
            aria-label="Pemakaian (yard)"
            placeholder="Pemakaian (yard)"
            className={fieldFullCls}
          />
        </div>
        <div className="flex-1">
          {row.cari ? (
            <div className="px-3 py-2 text-xs text-aurum-accent border border-dashed border-aurum-accent/50">
              harga dicari
            </div>
          ) : (
            <NumberField
              kind="money"
              min={0}
              value={harga}
              onChange={(v) => onChange({ harga: v })}
              aria-label="Harga per yard"
              placeholder="Harga / yard"
              className={fieldFullCls}
            />
          )}
        </div>
      </div>
      <p className="text-[10px] text-aurum-text-muted/70">
        {stat
          ? `Rata-rata ${stat.n} bahan ${row.jenis}: ${stat.avg} yard${stat.avgHarga ? `, ${fmtRp(stat.avgHarga)} / yard` : ""} (rentang ${stat.min}–${stat.max}).`
          : `Belum ada data ${row.jenis} di template HPP — isi manual.`}
      </p>
    </div>
  );
}
