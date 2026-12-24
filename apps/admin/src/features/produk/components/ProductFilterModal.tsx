import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { LOCATION_LABELS, LOCATIONS } from "@deera/shared/lib/marketDay";
import type { ProductFilter } from "../store";

const STOK_STATUS_OPTIONS = [
  { value: "semua", label: "Semua" },
  { value: "ada", label: "Ada Stok" },
  { value: "habis", label: "Habis" },
];

const STATUS_PRODUK_OPTIONS = [
  { value: "aktif", label: "Aktif (sembunyikan sold out)" },
  { value: "nonaktif", label: "Sold Out Permanen Saja" },
  { value: "semua", label: "Semua (termasuk sold out)" },
];

const BELUM_KE_PASAR_OPTIONS = [
  { value: "semua", label: "Semua" },
  { value: "cideng", label: "Belum Pernah ke Cideng" },
  { value: "tegalgubug", label: "Belum Pernah ke Tegalgubug" },
];

const SORT_OPTIONS = [
  { value: "terbaru", label: "Tanggal: Terbaru" },
  { value: "terlama", label: "Tanggal: Terlama" },
  { value: "terlaris", label: "Terlaris (Banyak → Sedikit)" },
  { value: "paling-sedikit", label: "Terlaris (Sedikit → Banyak)" },
  { value: "nama-az", label: "Nama (A-Z)" },
  { value: "nama-za", label: "Nama (Z-A)" },
];

const labelCls = "block mb-2 font-body text-xs tracking-[0.15em] text-aurum-text-muted uppercase";
const selectCls =
  "w-full px-4 py-3 text-sm font-body border-2 border-aurum-border bg-aurum-surface text-aurum-text focus:outline-none focus:border-aurum-accent transition cursor-pointer";
const numberCls =
  "w-full px-3 py-3 text-sm font-body border-2 border-aurum-border bg-aurum-surface text-aurum-text focus:outline-none focus:border-aurum-accent transition";

export interface ProductFilterModalProps {
  draft: ProductFilter;
  onChange: (patch: Partial<ProductFilter>) => void;
  allWarna: string[];
  previewCount: number;
  onApply: () => void;
  onReset: () => void;
  onClose: () => void;
}

export default function ProductFilterModal({
  draft,
  onChange,
  allWarna,
  previewCount,
  onApply,
  onReset,
  onClose,
}: ProductFilterModalProps) {
  useBackButtonClose(true, onClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <h2 className="font-body text-sm tracking-[0.2em] uppercase text-aurum-text">
            Filter Produk
          </h2>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-2xl w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          <div>
            <label className={labelCls}>Ukuran</label>
            <select
              value={draft.size}
              onChange={(e) => onChange({ size: e.target.value })}
              className={selectCls}
            >
              <option value="">Semua Ukuran</option>
              {SIZE_PRESETS.map((preset: { size: string }) => (
                <option key={preset.size} value={preset.size}>
                  {preset.size}
                </option>
              ))}
            </select>
          </div>

          {allWarna.length > 0 && (
            <div>
              <label className={labelCls}>Warna</label>
              <select
                value={draft.warna}
                onChange={(e) => onChange({ warna: e.target.value })}
                className={selectCls}
              >
                <option value="">Semua Warna</option>
                {allWarna.map((warna) => (
                  <option key={warna} value={warna}>
                    {warna}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="filter-status-produk" className={labelCls}>
              Status Produk
            </label>
            <select
              id="filter-status-produk"
              value={draft.statusProduk}
              onChange={(e) => onChange({ statusProduk: e.target.value })}
              className={selectCls}
            >
              {STATUS_PRODUK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Status Stok</label>
            <select
              value={draft.stokStatus}
              onChange={(e) => onChange({ stokStatus: e.target.value })}
              className={selectCls}
            >
              {STOK_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Lokasi Stok</label>
            <select
              value={draft.lokasi}
              onChange={(e) => onChange({ lokasi: e.target.value })}
              className={selectCls}
            >
              <option value="semua">Semua Lokasi</option>
              {LOCATIONS.map((loc: string) => (
                <option key={loc} value={loc}>
                  Ada di {(LOCATION_LABELS as Record<string, string>)[loc] ?? loc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-belum-ke-pasar" className={labelCls}>
              Belum Pernah Ke Pasar
            </label>
            <select
              id="filter-belum-ke-pasar"
              value={draft.belumKePasar}
              onChange={(e) => onChange({ belumKePasar: e.target.value })}
              className={selectCls}
            >
              {BELUM_KE_PASAR_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Rentang Harga Jual</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                placeholder="Min"
                value={draft.hargaMin}
                onChange={(e) => onChange({ hargaMin: e.target.value })}
                className={numberCls}
              />
              <span className="text-aurum-text-muted/70 flex-shrink-0">—</span>
              <input
                type="number"
                inputMode="numeric"
                placeholder="Max"
                value={draft.hargaMax}
                onChange={(e) => onChange({ hargaMax: e.target.value })}
                className={numberCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Rentang HPP</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                placeholder="Min"
                value={draft.hppMin}
                onChange={(e) => onChange({ hppMin: e.target.value })}
                className={numberCls}
              />
              <span className="text-aurum-text-muted/70 flex-shrink-0">—</span>
              <input
                type="number"
                inputMode="numeric"
                placeholder="Max"
                value={draft.hppMax}
                onChange={(e) => onChange({ hppMax: e.target.value })}
                className={numberCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Urutkan</label>
            <select
              value={draft.sort}
              onChange={(e) => onChange({ sort: e.target.value })}
              className={selectCls}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-4 flex gap-2">
          <button
            onClick={onReset}
            className="flex-1 py-3 font-body text-sm tracking-[0.2em] uppercase border-2 border-aurum-border text-aurum-text transition"
          >
            Reset
          </button>
          <button
            onClick={onApply}
            className="flex-1 py-3 font-body text-sm tracking-[0.2em] uppercase text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition"
          >
            Terapkan ({previewCount})
          </button>
        </div>
      </div>
    </div>
  );
}
