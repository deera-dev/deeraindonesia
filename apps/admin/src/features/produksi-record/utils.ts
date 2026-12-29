import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import type {
  BatchFilter,
  BatchSize,
  CreateBatchesResult,
  HppTemplate,
  ProduksiBatch,
} from "./schema";

export function fmtRp(n: number | string | null | undefined): string {
  return `Rp ${(Number(n) || 0).toLocaleString("id-ID")}`;
}

export function fmtDate(d: string | null | undefined): string {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function genBatchNo(): string {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `PROD-${d}-${Math.floor(Math.random() * 900 + 100)}`;
}

export function buildKode(
  angka: string | number | null | undefined,
  bahan: string | null | undefined,
): string {
  const a = String(angka ?? "").trim();
  const b = String(bahan ?? "")
    .trim()
    .toUpperCase();
  if (!a && !b) return "";
  return `D-${a}-${b}`;
}

/** Digits, with room for a letter behind them: 118 or 118A. */
export const cleanAngka = (value: string) => value.toUpperCase().replace(/[^0-9A-Z]/g, "");

/** An error whose message is already written for the person. */
export class BatchStoppedError extends Error {}

/** Some codes were saved before one failed, so a retry has to leave those out. */
export class PartialBatchError extends Error {
  constructor(
    readonly reason: unknown,
    /** How many codes from the start of the list are saved. */
    readonly saved: number,
    readonly result: CreateBatchesResult,
  ) {
    super(reason instanceof Error ? reason.message : String(reason));
  }
}

export function batchErrorText(action: string, err: unknown): string {
  if (err instanceof PartialBatchError) return batchErrorText(action, err.reason);
  return err instanceof BatchStoppedError ? err.message : friendlyError(action, err);
}

export const inputCls =
  "w-full px-3 py-2.5 bg-aurum-surface border border-aurum-border text-aurum-text text-sm focus:outline-none focus:border-aurum-accent transition";
export const labelCls = "block text-xs font-body text-aurum-text-muted mb-1";

export function parseKode(kode: string | null | undefined): { angka: string; bahan: string } {
  const m = (kode ?? "").match(/^D-(\w+)-([A-Z]+)$/i);
  return m ? { angka: m[1]!, bahan: m[2]!.toUpperCase() } : { angka: "", bahan: "" };
}

export function initVariants(sizes: BatchSize[] | null | undefined) {
  const aktifSet = new Set((sizes ?? []).map((s) => s.size));
  return SIZE_PRESETS.map((p: { size: string; ld: number; pb: number }) => ({
    ...p,
    aktif: aktifSet.has(p.size),
  }));
}

export function initWarnaList(sizes: BatchSize[] | null | undefined): string[] {
  const warnas = new Set<string>();
  for (const sz of sizes ?? []) {
    for (const w of sz.warna ?? []) {
      if (w.warna !== "_") warnas.add(w.warna);
    }
  }
  return [...warnas];
}

export function initQtyMap(
  sizes: BatchSize[] | null | undefined,
): Record<string, Record<string, number>> {
  const map: Record<string, Record<string, number>> = {};
  for (const sz of sizes ?? []) {
    map[sz.size] = {};
    for (const w of sz.warna ?? []) {
      map[sz.size]![w.warna] = w.qty;
    }
  }
  return map;
}

export type QtyMap = Record<string, Record<string, number | string>>;

/** Only the cells on screen: hidden sizes and removed colors never count. */
export function visibleQty(qtyMap: QtyMap, sizes: string[], warna: string[]): QtyMap {
  return Object.fromEntries(
    sizes.map((size) => [
      size,
      Object.fromEntries(
        warna.flatMap((w) => {
          const qty = qtyMap[size]?.[w];
          return qty === undefined ? [] : [[w, qty]];
        }),
      ),
    ]),
  );
}

export function toBatchSizes(qtyMap: QtyMap, sizes: string[], warna: string[]): BatchSize[] {
  return sizes
    .map((size) => ({
      size,
      warna: warna
        .map((w) => ({ warna: w, qty: Number(qtyMap[size]?.[w]) || 0 }))
        .filter((w) => w.qty > 0),
    }))
    .filter((s) => s.warna.length > 0);
}

export function sizesTotal(sizes: BatchSize[]): number {
  return sizes.reduce((sum, s) => sum + s.warna.reduce((n, w) => n + w.qty, 0), 0);
}

export function newestWage(batches: ProduksiBatch[]): number {
  const paid = batches.filter((b) => Number(b.upah_jahit) > 0);
  const newest = paid.reduce<ProduksiBatch | null>(
    (kept, b) => (!kept || (b.created_at ?? "") > (kept.created_at ?? "") ? b : kept),
    null,
  );
  return Number(newest?.upah_jahit) || 0;
}

/** Rows with amount 0 come from an HPP whose usage was still empty: nothing was counted. */
export const isBahanUnsynced = (b: Pick<ProduksiBatch, "bahan_dipakai">): boolean =>
  (b.bahan_dipakai ?? []).every((x) => Number(x.jumlah) === 0);

export interface DraftEntry {
  _key: number;
  kodeAngka: string;
  kodeBahan: string;
  bahan: string;
  variants: Array<{ size: string; ld: number; pb: number; aktif: boolean }>;
  warnaInput: string;
  warnaList: string[];
  qtyMap: Record<string, Record<string, number | string>>;
  template: HppTemplate | false | null;
  loadingTpl: boolean;
  templateFetched: string;
  expanded: boolean;
  upahJahit: string;
}

export function newEntry(): DraftEntry {
  return {
    _key: Math.random(),
    kodeAngka: "",
    kodeBahan: "",
    bahan: "",
    variants: SIZE_PRESETS.map((s: { size: string; ld: number; pb: number }) => ({
      ...s,
      aktif: false,
    })),
    warnaInput: "",
    warnaList: [],
    qtyMap: {},
    template: null,
    loadingTpl: false,
    templateFetched: "",
    expanded: true,
    upahJahit: "",
  };
}

export function entryTotalKain(entry: DraftEntry): number {
  return Object.values(entry.qtyMap).reduce(
    (s, wMap) => s + Object.values(wMap).reduce<number>((a, v) => a + (Number(v) || 0), 0),
    0,
  );
}

export const BAHAN_STATUS_OPTIONS = [
  { value: "semua", label: "Semua" },
  { value: "sinkron", label: "Sudah dihitung" },
  { value: "belum", label: "Belum dihitung" },
];

export const SORT_OPTIONS = [
  { value: "terbaru", label: "Terbaru" },
  { value: "terlama", label: "Terlama" },
  { value: "potong-terbanyak", label: "Potong terbanyak" },
  { value: "potong-tersedikit", label: "Potong tersedikit" },
  { value: "hpp-tertinggi", label: "HPP tertinggi" },
  { value: "hpp-terendah", label: "HPP terendah" },
];

const RANGE_LABELS: Array<{
  key: string;
  label: string;
  min: keyof BatchFilter;
  max: keyof BatchFilter;
}> = [
  { key: "tanggal", label: "Tanggal", min: "tanggalMin", max: "tanggalMax" },
  { key: "potong", label: "Jumlah potong", min: "potongMin", max: "potongMax" },
  { key: "hpp", label: "HPP", min: "hppMin", max: "hppMax" },
  { key: "upahJahit", label: "Upah jahit", min: "upahJahitMin", max: "upahJahitMax" },
];

/** The filters in use, each with the patch that switches it off. */
export function activeBatchFilters(
  f: BatchFilter,
): Array<{ key: string; label: string; clear: Partial<BatchFilter> }> {
  const list: Array<{ key: string; label: string; clear: Partial<BatchFilter> }> = [];
  if (f.sort !== "terbaru") {
    const label = SORT_OPTIONS.find((o) => o.value === f.sort)?.label ?? f.sort;
    list.push({ key: "sort", label, clear: { sort: "terbaru" } });
  }
  if (f.bahanStatus !== "semua") {
    const label = f.bahanStatus === "belum" ? "Bahan belum dihitung" : "Bahan sudah dihitung";
    list.push({ key: "bahanStatus", label, clear: { bahanStatus: "semua" } });
  }
  for (const r of RANGE_LABELS) {
    const [min, max] = [f[r.min], f[r.max]];
    if (min === "" && max === "") continue;
    list.push({
      key: r.key,
      label: `${r.label} ${min || "berapa pun"} sampai ${max || "berapa pun"}`,
      clear: { [r.min]: "", [r.max]: "" },
    });
  }
  return list;
}

export function filterAndSortBatches(
  batches: ProduksiBatch[] | null | undefined,
  filter: BatchFilter,
  { search = "" }: { search?: string } = {},
): ProduksiBatch[] {
  const q = search.trim().toLowerCase();
  const tanggalMin = filter.tanggalMin || null;
  const tanggalMax = filter.tanggalMax || null;
  const potongMin = filter.potongMin === "" ? null : Number(filter.potongMin);
  const potongMax = filter.potongMax === "" ? null : Number(filter.potongMax);
  const hppMin = filter.hppMin === "" ? null : Number(filter.hppMin);
  const hppMax = filter.hppMax === "" ? null : Number(filter.hppMax);
  const upahMin = filter.upahJahitMin === "" ? null : Number(filter.upahJahitMin);
  const upahMax = filter.upahJahitMax === "" ? null : Number(filter.upahJahitMax);

  const filtered = (batches ?? []).filter((b) => {
    if (q) {
      const bahanNames = (b.bahan_dipakai ?? []).map((x) => (x.nama_bahan ?? "").toLowerCase());
      const matchSearch =
        (b.kode_produk ?? "").toLowerCase().includes(q) ||
        (b.batch_no ?? "").toLowerCase().includes(q) ||
        (b.catatan ?? "").toLowerCase().includes(q) ||
        bahanNames.some((n) => n.includes(q));
      if (!matchSearch) return false;
    }

    const tgl = b.tanggal_produksi ?? "";
    if (tanggalMin !== null && tgl < tanggalMin) return false;
    if (tanggalMax !== null && tgl > tanggalMax) return false;

    const potong = Number(b.total_kain) || 0;
    if (potongMin !== null && potong < potongMin) return false;
    if (potongMax !== null && potong > potongMax) return false;

    const hpp = Number(b.hpp_per_item) || 0;
    if (hppMin !== null && hpp < hppMin) return false;
    if (hppMax !== null && hpp > hppMax) return false;

    const upah = Number(b.upah_jahit) || 0;
    if (upahMin !== null && upah < upahMin) return false;
    if (upahMax !== null && upah > upahMax) return false;

    if (filter.bahanStatus === "belum" && !isBahanUnsynced(b)) return false;
    if (filter.bahanStatus === "sinkron" && isBahanUnsynced(b)) return false;

    return true;
  });

  const byTanggal = (a: ProduksiBatch, b: ProduksiBatch) =>
    (a.tanggal_produksi ?? "").localeCompare(b.tanggal_produksi ?? "");
  const byPotong = (a: ProduksiBatch, b: ProduksiBatch) =>
    (Number(a.total_kain) || 0) - (Number(b.total_kain) || 0);
  const byHpp = (a: ProduksiBatch, b: ProduksiBatch) =>
    (Number(a.hpp_per_item) || 0) - (Number(b.hpp_per_item) || 0);

  switch (filter.sort) {
    case "terlama":
      return [...filtered].sort(byTanggal);
    case "potong-terbanyak":
      return [...filtered].sort((a, b) => -byPotong(a, b));
    case "potong-tersedikit":
      return [...filtered].sort(byPotong);
    case "hpp-tertinggi":
      return [...filtered].sort((a, b) => -byHpp(a, b));
    case "hpp-terendah":
      return [...filtered].sort(byHpp);
    case "terbaru":
    default:
      return [...filtered].sort((a, b) => -byTanggal(a, b));
  }
}
