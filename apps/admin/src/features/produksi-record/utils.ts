import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import type { BatchFilter, BatchSize, HppTemplate, ProduksiBatch } from "./schema";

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

export const inputCls =
  "w-full px-3 py-2.5 bg-skin-input border border-skin-bdr text-skin-text text-sm focus:outline-none focus:border-skin-accent transition";
export const labelCls =
  "block text-xs font-editorial tracking-[0.15em] uppercase text-skin-text3 mb-1";

export function parseKode(kode: string | null | undefined): { angka: string; bahan: string } {
  const m = (kode ?? "").match(/^D-(\w+)-([A-Z]+)$/i);
  return m ? { angka: m[1]!, bahan: m[2]!.toUpperCase() } : { angka: "", bahan: "" };
}

export function initVariants(
  sizes: BatchSize[] | null | undefined,
): Array<{ size: string; ld: number; pb: number; aktif: boolean }> {
  const aktifSet = new Set((sizes ?? []).map((s) => s.size));
  return SIZE_PRESETS.map((p) => ({ ...p, aktif: aktifSet.has(p.size) }));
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

export interface DraftEntry {
  _key: number;
  kodeAngka: string;
  kodeBahan: string;
  nama: string;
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
    nama: "",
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
  return Object.values(entry.qtyMap).reduce<number>(
    (s, wMap) => s + Object.values(wMap).reduce<number>((a, v) => a + (Number(v) || 0), 0),
    0,
  );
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
        (b.nama_produk ?? "").toLowerCase().includes(q) ||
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

    const belumTersinkron = !b.bahan_dipakai || b.bahan_dipakai.length === 0;
    if (filter.bahanStatus === "belum" && !belumTersinkron) return false;
    if (filter.bahanStatus === "sinkron" && belumTersinkron) return false;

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
