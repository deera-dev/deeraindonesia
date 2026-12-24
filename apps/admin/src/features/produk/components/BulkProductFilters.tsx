import { LOCATION_LABELS, LOCATIONS } from "@deera/shared/lib/marketDay";
import { useMemo, useState } from "react";
import { type BulkFilter, countActiveBulkFilters, DEFAULT_BULK_FILTER } from "../utils";

const LOC_LABELS: Record<string, string | undefined> = LOCATION_LABELS;

const SORT_OPTIONS = [
  { value: "terbaru", label: "Terbaru" },
  { value: "terlama", label: "Terlama" },
  { value: "nama-az", label: "Nama A-Z" },
  { value: "nama-za", label: "Nama Z-A" },
  { value: "stok-terbanyak", label: "Stok terbanyak" },
  { value: "stok-sedikit", label: "Stok paling sedikit" },
  { value: "terlaris", label: "Terlaris" },
  { value: "paling-sedikit", label: "Paling jarang laku" },
];

const STOK_OPTIONS = [
  { value: "semua", label: "Semua stok" },
  { value: "ada", label: "Ada stok" },
  { value: "habis", label: "Stok habis" },
];

const FOTO_OPTIONS = [
  { value: "semua", label: "Semua foto" },
  { value: "kolase", label: "Ada kolase" },
  { value: "tanpa-kolase", label: "Belum ada kolase" },
  { value: "ada-foto", label: "Ada foto" },
  { value: "tanpa-foto", label: "Tanpa foto" },
];

const STATUS_OPTIONS = [
  { value: "aktif", label: "Aktif saja" },
  { value: "nonaktif", label: "Sold out permanen" },
  { value: "semua", label: "Semua status" },
];

const selectCls =
  "w-full bg-aurum-bg border border-aurum-border px-2 py-2 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent disabled:opacity-60";
const labelCls =
  "block text-[10px] font-body tracking-[0.08em] uppercase text-aurum-text-muted mb-1";

export interface BulkProductFiltersProps {
  filter: BulkFilter;
  onChange: (patch: Partial<BulkFilter>) => void;
  products: { variants?: { size?: string | null }[] | null }[] | null | undefined;
  disabled?: boolean;
}

export default function BulkProductFilters({
  filter,
  onChange,
  products,
  disabled = false,
}: BulkProductFiltersProps) {
  const [open, setOpen] = useState(false);
  const activeCount = countActiveBulkFilters(filter);

  const sizeOptions = useMemo(() => {
    const sizes = new Set<string>();
    (products ?? []).forEach((p) => (p.variants ?? []).forEach((v) => v.size && sizes.add(v.size)));
    return [...sizes].sort();
  }, [products]);

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <label htmlFor="bulk-sort" className={labelCls}>
            Urutkan
          </label>
          <select
            id="bulk-sort"
            value={filter.sort}
            onChange={(e) => onChange({ sort: e.target.value })}
            disabled={disabled}
            className={selectCls}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          disabled={disabled}
          aria-expanded={open}
          className={`px-3 py-2 text-xs font-body tracking-[0.08em] uppercase border transition disabled:opacity-40 ${
            activeCount > 0
              ? "border-aurum-accent text-aurum-accent"
              : "border-aurum-border text-aurum-text"
          }`}
        >
          {activeCount > 0 ? `Filter (${activeCount})` : "Filter"}
        </button>
      </div>

      {open && (
        <div className="flex flex-wrap gap-2">
          <div className="flex-1 min-w-[45%]">
            <label htmlFor="bulk-stok" className={labelCls}>
              Stok
            </label>
            <select
              id="bulk-stok"
              value={filter.stokStatus}
              onChange={(e) => onChange({ stokStatus: e.target.value })}
              disabled={disabled}
              className={selectCls}
            >
              {STOK_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[45%]">
            <label htmlFor="bulk-lokasi" className={labelCls}>
              Lokasi stok
            </label>
            <select
              id="bulk-lokasi"
              value={filter.lokasi}
              onChange={(e) => onChange({ lokasi: e.target.value })}
              disabled={disabled}
              className={selectCls}
            >
              <option value="semua">Semua lokasi</option>
              {LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  Ada di {LOC_LABELS[loc] ?? loc}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[45%]">
            <label htmlFor="bulk-foto" className={labelCls}>
              Foto
            </label>
            <select
              id="bulk-foto"
              value={filter.foto}
              onChange={(e) => onChange({ foto: e.target.value })}
              disabled={disabled}
              className={selectCls}
            >
              {FOTO_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[45%]">
            <label htmlFor="bulk-size" className={labelCls}>
              Ukuran
            </label>
            <select
              id="bulk-size"
              value={filter.size}
              onChange={(e) => onChange({ size: e.target.value })}
              disabled={disabled}
              className={selectCls}
            >
              <option value="">Semua ukuran</option>
              {sizeOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[45%]">
            <label htmlFor="bulk-status" className={labelCls}>
              Status produk
            </label>
            <select
              id="bulk-status"
              value={filter.statusProduk}
              onChange={(e) => onChange({ statusProduk: e.target.value })}
              disabled={disabled}
              className={selectCls}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_BULK_FILTER, sort: filter.sort })}
              disabled={disabled}
              className="self-end text-xs font-body tracking-[0.08em] uppercase text-aurum-text-muted hover:text-aurum-danger underline py-2"
            >
              Reset filter
            </button>
          )}
        </div>
      )}
    </div>
  );
}
