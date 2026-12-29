import { LOCATION_LABELS, LOCATIONS } from "@deera/shared/lib/marketDay";
import { warnaName } from "../../shared/warna";
import { DEFAULT_PRODUCT_FILTER, type ProductFilter } from "./store";
import { BADGE_META, BADGE_ORDER } from "./utils";

const LOC_LABELS: Record<string, string | undefined> = LOCATION_LABELS;

export interface Option {
  value: string;
  label: string;
}

export const SORT_OPTIONS: Option[] = [
  { value: "terbaru", label: "Terbaru" },
  { value: "terlama", label: "Terlama" },
  { value: "terlaris", label: "Terlaris" },
  { value: "paling-sedikit", label: "Paling jarang laku" },
  { value: "stok-terbanyak", label: "Stok terbanyak" },
  { value: "stok-sedikit", label: "Stok paling sedikit" },
  { value: "kode-az", label: "Kode A sampai Z" },
  { value: "kode-za", label: "Kode Z sampai A" },
];

export const STATUS_OPTIONS: Option[] = [
  { value: "aktif", label: "Aktif" },
  { value: "nonaktif", label: "Sold out permanen" },
  { value: "semua", label: "Semua" },
];

export const STOK_OPTIONS: Option[] = [
  { value: "semua", label: "Semua" },
  { value: "ada", label: "Ada stok" },
  { value: "habis", label: "Habis" },
];

export const LOKASI_OPTIONS: Option[] = [
  { value: "semua", label: "Semua" },
  ...LOCATIONS.map((loc: string) => ({ value: loc, label: LOC_LABELS[loc] ?? loc })),
];

export const PASAR_OPTIONS: Option[] = [
  { value: "semua", label: "Semua" },
  { value: "cideng", label: "Belum ke Cideng" },
  { value: "tegalgubug", label: "Belum ke Tegalgubug" },
];

export const FOTO_OPTIONS: Option[] = [
  { value: "semua", label: "Semua" },
  { value: "kolase", label: "Ada kolase" },
  { value: "tanpa-kolase", label: "Belum ada kolase" },
  { value: "ada-foto", label: "Ada foto" },
  { value: "tanpa-foto", label: "Tanpa foto" },
];

const labelOf = (options: Option[], value: string) =>
  options.find((o) => o.value === value)?.label ?? value;

const BADGE_PREFIX = "lencana:";

/** Chips above the grid. Only badges that some product has right now. */
export function quickChips(badges: Record<string, string>): Option[] {
  const inUse = new Set(Object.values(badges));
  return [
    { value: "stok:ada", label: "Ada stok" },
    { value: "stok:habis", label: "Habis" },
    { value: "pasar:cideng", label: "Belum ke Cideng" },
    { value: "pasar:tegalgubug", label: "Belum ke Tegalgubug" },
    { value: `${BADGE_PREFIX}any`, label: "Istimewa" },
    ...BADGE_ORDER.filter((b) => inUse.has(b)).map((b) => ({
      value: BADGE_PREFIX + b,
      label: BADGE_META[b]!.label,
    })),
  ];
}

/** The chip that is on, or null when none or several of these filters are on. */
export function quickValue(filter: ProductFilter, badge: string | null): string | null {
  const on: string[] = [];
  if (filter.stokStatus !== "semua") on.push(`stok:${filter.stokStatus}`);
  if (filter.belumKePasar !== "semua") on.push(`pasar:${filter.belumKePasar}`);
  if (badge) on.push(BADGE_PREFIX + badge);
  return on.length === 1 ? on[0]! : null;
}

export function quickPatch(value: string | null): {
  patch: Pick<ProductFilter, "stokStatus" | "belumKePasar">;
  badge: string | null;
} {
  const [kind, key = ""] = (value ?? "").split(":");
  return {
    patch: {
      stokStatus: kind === "stok" ? key : "semua",
      belumKePasar: kind === "pasar" ? key : "semua",
    },
    badge: kind === "lencana" ? key : null,
  };
}

const range = (name: string, min: string, max: string) => {
  const rp = (n: string) => Number(n).toLocaleString("id-ID");
  if (min && max) return `${name} ${rp(min)} sampai ${rp(max)}`;
  return min ? `${name} mulai ${rp(min)}` : `${name} sampai ${rp(max)}`;
};

/** Every filter that is on and not already shown by a chip. */
export function activePills(
  f: ProductFilter,
  badge: string | null,
): { key: string; label: string }[] {
  const several = quickValue(f, badge) === null;
  const pills: { key: string; label: string }[] = [];
  const add = (on: boolean, key: string, label: string) => on && pills.push({ key, label });
  add(several && f.stokStatus !== "semua", "stokStatus", labelOf(STOK_OPTIONS, f.stokStatus));
  add(
    several && f.belumKePasar !== "semua",
    "belumKePasar",
    labelOf(PASAR_OPTIONS, f.belumKePasar),
  );
  add(
    several && !!badge,
    "badge",
    badge === "any" ? "Istimewa" : (BADGE_META[badge ?? ""]?.label ?? ""),
  );
  add(!!f.size, "size", f.size);
  add(!!f.warna, "warna", warnaName(f.warna));
  add(f.lokasi !== "semua", "lokasi", `Ada di ${labelOf(LOKASI_OPTIONS, f.lokasi)}`);
  add(f.statusProduk !== "aktif", "statusProduk", statusLabel(f.statusProduk));
  add(f.foto !== "semua", "foto", labelOf(FOTO_OPTIONS, f.foto));
  add(!!(f.hargaMin || f.hargaMax), "harga", range("Harga", f.hargaMin, f.hargaMax));
  add(!!(f.hppMin || f.hppMax), "hpp", range("HPP", f.hppMin, f.hppMax));
  add(f.sort !== "terbaru", "sort", labelOf(SORT_OPTIONS, f.sort));
  return pills;
}

const statusLabel = (v: string) =>
  v === "semua" ? "Termasuk sold out" : labelOf(STATUS_OPTIONS, v);

export function clearPill(key: string): Partial<ProductFilter> {
  if (key === "harga") return { hargaMin: "", hargaMax: "" };
  if (key === "hpp") return { hppMin: "", hppMax: "" };
  const field = key as keyof ProductFilter;
  return field in DEFAULT_PRODUCT_FILTER ? { [field]: DEFAULT_PRODUCT_FILTER[field] } : {};
}
