import type {
  BahanItem,
  HppConfigRow,
  HppFilter,
  HppTemplate,
  KancingExtra,
  ProduksiBatchLike,
} from "./schema";

export function fmtRp(n: number | string | null | undefined): string {
  return `Rp ${(Number(n) || 0).toLocaleString("id-ID")}`;
}

export const fmtDay = (d: string): string =>
  new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

export function fmt4(n: number | string): string {
  return Number(n)
    .toFixed(4)
    .replace(/\.?0+$/, "");
}

export const LENGTH_UNITS = new Set(["yard", "meter", "m", "cm"]);

export function convertUnit(
  value: number,
  fromUnit: string | null | undefined,
  toUnit: string | null | undefined,
): number {
  if (!fromUnit || !toUnit) return value;
  const norm = (u: string) => (u === "m" ? "meter" : u);
  const f = norm(fromUnit);
  const t = norm(toUnit);
  if (f === t) return value;
  if (!LENGTH_UNITS.has(f) || !LENGTH_UNITS.has(t)) return value;
  const toMeter: Record<string, number> = { yard: 0.9144, meter: 1, cm: 0.01 };
  const fromMeter: Record<string, number> = { yard: 1 / 0.9144, meter: 1, cm: 100 };
  return value * (toMeter[f] ?? 1) * (fromMeter[t] ?? 1);
}

export function satuanUkurOptions(satuanBeli: string): string[] {
  if (LENGTH_UNITS.has(satuanBeli)) return ["yard", "meter", "cm"];
  return [satuanBeli];
}

export function calcQtyPerBaju(item: BahanItem): number {
  const qtyRaw = Number(item.qty_dipakai) || 0;
  const nBaju = Math.max(Number(item.untuk_n_baju) || 1, 1);
  const perBaju = qtyRaw / nBaju;
  return convertUnit(perBaju, item.satuan_ukur || item.satuan, item.satuan);
}

export function normItem(b: BahanItem): BahanItem {
  const hasTambahan = b.qty_dipakai !== undefined && b.untuk_n_baju !== undefined;
  const jenis = b.jenis ?? (hasTambahan ? "tambahan" : "motif");
  const warna_qtys = b.warna_qtys ?? [];
  const qty_dipakai =
    jenis === "motif" && warna_qtys.length > 0
      ? String(warna_qtys.reduce((s, w) => s + (Number(w.qty) || 0), 0))
      : (b.qty_dipakai ?? b.qty_per_baju ?? "");
  return {
    ...b,
    jenis,
    warna_qtys,
    qty_dipakai,
    satuan_ukur: b.satuan_ukur ?? b.satuan ?? "yard",
    untuk_n_baju: b.untuk_n_baju ?? 1,
  };
}

export interface BiayaLainBreakdownParams {
  upah_jahit: number | string;
  bordir: number | string;
  kancing_qty: number | string;
  kancing_extra?: KancingExtra[];
  biaya_studio: number | string;
  config?: Record<string, number> | null;
}

export interface BiayaLainRow {
  label: string;
  val: number;
}

export function biayaLainBreakdown({
  upah_jahit,
  bordir,
  kancing_qty,
  kancing_extra,
  biaya_studio,
  config,
}: BiayaLainBreakdownParams): BiayaLainRow[] {
  const kancingSatuan = config?.kancing_satuan ?? 500;
  const kancingQty = Number(kancing_qty) || 0;
  const biayaKancing = kancingQty * kancingSatuan;
  const extraKancing = (kancing_extra ?? []).filter((k) => k.qty > 0 && k.harga_per > 0);

  return [
    { label: "Upah Jahit", val: Number(upah_jahit) || 0 },
    { label: "Bordir", val: Number(bordir) || 0 },
    { label: "Biaya Studio", val: Number(biaya_studio) || 0 },
    { label: `Kancing (${kancingQty} × ${fmtRp(kancingSatuan)})`, val: biayaKancing },
    ...extraKancing.map((k) => ({
      label: `${k.label || "Aksesoris lain"} (${k.qty} ${k.satuan || "biji"} × ${fmtRp(k.harga_per)})`,
      val: k.qty * k.harga_per,
    })),
    { label: "Plastik", val: config?.plastik ?? 1800 },
    { label: "Hangtag", val: config?.hangtag ?? 200 },
    { label: "Tali Hangtag", val: config?.tali_hangtag ?? 100 },
    { label: "Merk", val: config?.merk ?? 200 },
    { label: "Pin", val: config?.pin ?? 2800 },
    { label: "Kain Keras", val: config?.kain_keras ?? 200 },
    { label: "Poin Denny", val: config?.poin_denny ?? 10000 },
    { label: "Poin Haikal", val: config?.poin_haikal ?? 10000 },
  ];
}

export interface CalcTotalParams extends BiayaLainBreakdownParams {
  bahanItems: BahanItem[];
}

export interface CalcTotalResult {
  total: number;
  biayaKain: number;
  breakdown: BiayaLainRow[];
}

export function calcTotal({
  bahanItems,
  upah_jahit,
  bordir,
  kancing_qty,
  kancing_extra,
  biaya_studio,
  config,
}: CalcTotalParams): CalcTotalResult {
  const biayaKain = bahanItems.reduce(
    (s, b) => s + calcQtyPerBaju(b) * (Number(b.harga_satuan) || 0),
    0,
  );
  const breakdown = biayaLainBreakdown({
    upah_jahit,
    bordir,
    kancing_qty,
    kancing_extra,
    biaya_studio,
    config,
  });
  const total = Math.round(biayaKain + breakdown.reduce((s, b) => s + b.val, 0));

  return { total, biayaKain, breakdown };
}

/** Cutting a batch can leave a row with only the fabrics and a total of 0: not filled in yet. */
export const hasHpp = (tpl: Pick<HppTemplate, "total_hpp"> | null | undefined): boolean =>
  Number(tpl?.total_hpp) > 0;

export interface KodeWithoutHpp {
  kode: string;
  /** Pieces cut so far; 0 when the code was never cut. */
  pcs: number;
  /** Last day it was cut. */
  tanggal: string | null;
}

/** Codes that still need an HPP, the ones cut last on top, never cut at the end. */
export function kodesWithoutHpp(
  batches: ProduksiBatchLike[],
  templates: HppTemplate[],
  products: ProductLike[],
): { cut: KodeWithoutHpp[]; notCut: KodeWithoutHpp[] } {
  const done = new Set(templates.filter(hasHpp).map((t) => t.kode_produk));
  const pcs = produksiTotalPcsByKode(batches);
  const lastCut = new Map<string, string>();
  for (const b of batches) {
    if (!b.kode_produk || done.has(b.kode_produk)) continue;
    const day = b.tanggal_produksi ?? "";
    if (day >= (lastCut.get(b.kode_produk) ?? "")) lastCut.set(b.kode_produk, day);
  }
  return {
    cut: [...lastCut]
      .map(([kode, day]) => ({ kode, pcs: pcs[kode] ?? 0, tanggal: day || null }))
      .sort((a, b) => (b.tanggal ?? "").localeCompare(a.tanggal ?? "")),
    notCut: products
      .filter((p) => !done.has(p.kode) && !lastCut.has(p.kode))
      .map((p) => ({ kode: p.kode, pcs: 0, tanggal: null })),
  };
}

export function produksiTotalPcsByKode(
  batches: ProduksiBatchLike[] | null | undefined,
): Record<string, number> {
  const map: Record<string, number> = {};
  for (const b of batches ?? []) {
    if (!b.kode_produk) continue;
    const batchQty = (b.sizes ?? []).reduce(
      (s, sz) => s + (sz.warna ?? []).reduce((ss, w) => ss + (Number(w.qty) || 0), 0),
      0,
    );
    map[b.kode_produk] = (map[b.kode_produk] ?? 0) + batchQty;
  }
  return map;
}

export function resolveJumlahBajuStudio(
  inputVal: number | string | null | undefined,
  produksiTotalPcs: number | string | null | undefined,
): number {
  if (inputVal !== "" && inputVal != null) return Number(inputVal) || 0;
  return Number(produksiTotalPcs) || 0;
}

export function calcBiayaStudioPerBaju(
  inputVal: number | string | null | undefined,
  produksiTotalPcs: number | string | null | undefined,
  studioConfig: number | string | null | undefined,
): number {
  const n = resolveJumlahBajuStudio(inputVal, produksiTotalPcs);
  return n > 0 ? Math.round((Number(studioConfig) || 0) / n) : 0;
}

export function getBatchSiblingKodes(
  batches: ProduksiBatchLike[] | null | undefined,
  kodeProduk: string | null | undefined,
): string[] {
  if (!kodeProduk) return [];
  const ownBatches = (batches ?? [])
    .filter((b) => b.kode_produk === kodeProduk && b.batch_no)
    .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
  const latest = ownBatches[0];
  if (!latest) return [];
  const siblingKodes = new Set<string>();
  for (const b of batches ?? []) {
    if (b.batch_no === latest.batch_no && b.kode_produk && b.kode_produk !== kodeProduk) {
      siblingKodes.add(b.kode_produk);
    }
  }
  return [...siblingKodes];
}

export const CONFIG_GROUPS = [
  { label: "Ongkos Jahit", keys: ["jahit_midi", "jahit_gamis"] },
  { label: "Bordir & Finishing", keys: ["bordir"] },
  {
    label: "Kemasan & Aksesoris",
    keys: ["plastik", "hangtag", "tali_hangtag", "merk", "pin", "kain_keras", "kancing_satuan"],
  },
  { label: "Studio & Lainnya", keys: ["studio", "poin_denny", "poin_haikal"] },
];

export interface ConfigGroupResult {
  label: string;
  rows: HppConfigRow[];
}

export function groupConfigRows(rows: HppConfigRow[] | null | undefined): ConfigGroupResult[] {
  const byKey = new Map((rows ?? []).map((r) => [r.key, r]));
  const used = new Set<string>();
  const groups: ConfigGroupResult[] = [];

  for (const g of CONFIG_GROUPS) {
    const groupRows: HppConfigRow[] = [];
    for (const key of g.keys) {
      const row = byKey.get(key);
      if (row) {
        groupRows.push(row);
        used.add(key);
      }
    }
    if (groupRows.length > 0) groups.push({ label: g.label, rows: groupRows });
  }

  const sisa = (rows ?? []).filter((r) => !used.has(r.key));
  if (sisa.length > 0) groups.push({ label: "Lainnya", rows: sisa });

  return groups;
}

export interface ProductLike {
  kode: string;
  bahan?: string | null;
}

export const SORT_OPTIONS = [
  { value: "terbaru", label: "Terbaru" },
  { value: "kode-az", label: "Kode A ke Z" },
  { value: "kode-za", label: "Kode Z ke A" },
  { value: "hpp-tertinggi", label: "HPP tertinggi" },
  { value: "hpp-terendah", label: "HPP terendah" },
];

export function activeHppFilters(
  f: HppFilter,
): Array<{ key: string; label: string; clear: Partial<HppFilter> }> {
  const list: Array<{ key: string; label: string; clear: Partial<HppFilter> }> = [];
  if (f.sort !== "terbaru") {
    const label = SORT_OPTIONS.find((o) => o.value === f.sort)?.label ?? f.sort;
    list.push({ key: "sort", label, clear: { sort: "terbaru" } });
  }
  if (f.hppMin !== "" || f.hppMax !== "") {
    const rp = (v: string | number) => (v === "" ? "berapa pun" : fmtRp(v));
    list.push({
      key: "hpp",
      label: `HPP ${rp(f.hppMin)} sampai ${rp(f.hppMax)}`,
      clear: { hppMin: "", hppMax: "" },
    });
  }
  return list;
}

export function filterAndSortHppTemplates(
  templates: HppTemplate[] | null | undefined,
  filter: HppFilter,
  { products = [], search = "" }: { products?: ProductLike[]; search?: string } = {},
): HppTemplate[] {
  const q = search.trim().toLowerCase();
  const hppMin = filter.hppMin === "" ? null : Number(filter.hppMin);
  const hppMax = filter.hppMax === "" ? null : Number(filter.hppMax);

  const bahanByKode = new Map((products ?? []).map((p) => [p.kode, p.bahan ?? ""]));
  const kodeOrderIndex = new Map((products ?? []).map((p, i) => [p.kode, i]));

  const filtered = (templates ?? []).filter((tpl) => {
    if (q) {
      const bahan = (bahanByKode.get(tpl.kode_produk) ?? "").toLowerCase();
      const matchSearch = (tpl.kode_produk ?? "").toLowerCase().includes(q) || bahan.includes(q);
      if (!matchSearch) return false;
    }

    if (hppMin !== null || hppMax !== null) {
      const hpp = Number(tpl.total_hpp) || 0;
      if (hppMin !== null && hpp < hppMin) return false;
      if (hppMax !== null && hpp > hppMax) return false;
    }

    return true;
  });

  const byKode = (a: HppTemplate, b: HppTemplate) =>
    (a.kode_produk ?? "").localeCompare(b.kode_produk ?? "");
  const byHpp = (a: HppTemplate, b: HppTemplate) =>
    (Number(a.total_hpp) || 0) - (Number(b.total_hpp) || 0);
  const byTerbaruThenNama = (a: HppTemplate, b: HppTemplate) => {
    const ia = kodeOrderIndex.has(a.kode_produk) ? kodeOrderIndex.get(a.kode_produk)! : Infinity;
    const ib = kodeOrderIndex.has(b.kode_produk) ? kodeOrderIndex.get(b.kode_produk)! : Infinity;
    return ia !== ib ? ia - ib : byKode(a, b);
  };

  switch (filter.sort) {
    case "kode-az":
      return [...filtered].sort(byKode);
    case "kode-za":
      return [...filtered].sort((a, b) => -byKode(a, b));
    case "hpp-tertinggi":
      return [...filtered].sort((a, b) => -byHpp(a, b));
    case "hpp-terendah":
      return [...filtered].sort(byHpp);
    case "terbaru":
    default:
      return [...filtered].sort(byTerbaruThenNama);
  }
}

const r1 = (n: number) => Math.round(n * 100) / 100;

export interface BahanStat {
  n: number;
  avg: number;
  min: number;
  max: number;
  avgHarga: number | null;
}

export interface AvgPemakaianBahanResult {
  motif: BahanStat | null;
  polos: BahanStat | null;
}

export function avgPemakaianBahan(
  templates: HppTemplate[] | null | undefined,
): AvgPemakaianBahanResult {
  const acc: {
    motif: Array<{ qty: number; harga: number }>;
    polos: Array<{ qty: number; harga: number }>;
  } = {
    motif: [],
    polos: [],
  };
  for (const t of templates ?? []) {
    for (const raw of t.bahan_items ?? []) {
      if (raw.is_extra_spread) continue;
      const b = normItem(raw);
      const qty = raw.extra_spreads ? calcQtyPerBaju(raw) : Number(raw.qty_per_baju);
      if (b.satuan !== "yard" || !(qty > 0)) continue;
      acc[b.jenis === "motif" ? "motif" : "polos"].push({
        qty,
        harga: Number(raw.harga_satuan) || 0,
      });
    }
  }
  const stat = (list: Array<{ qty: number; harga: number }>): BahanStat | null => {
    if (list.length === 0) return null;
    const qs = list.map((x) => x.qty);
    const hs = list.map((x) => x.harga).filter((h) => h > 0);
    return {
      n: list.length,
      avg: r1(qs.reduce((s, q) => s + q, 0) / qs.length),
      min: r1(Math.min(...qs)),
      max: r1(Math.max(...qs)),
      avgHarga: hs.length ? Math.round(hs.reduce((s, h) => s + h, 0) / hs.length) : null,
    };
  };
  return { motif: stat(acc.motif), polos: stat(acc.polos) };
}

export function avgBiayaTetapTemplate(templates: HppTemplate[] | null | undefined): {
  kancingQty: number;
  biayaStudio: number;
} {
  const list = templates ?? [];
  if (list.length === 0) return { kancingQty: 4, biayaStudio: 0 };
  const avg = (key: "kancing_qty" | "biaya_studio") =>
    list.reduce((s, t) => s + (Number(t[key]) || 0), 0) / list.length;
  return {
    kancingQty: Math.round(avg("kancing_qty")),
    biayaStudio: Math.round(avg("biaya_studio")),
  };
}

export interface BiayaTetapKalkulatorParams {
  tipe?: "gamis" | "midi";
  config?: Record<string, number> | null;
  templates?: HppTemplate[] | null;
}

export function biayaTetapKalkulator({
  tipe = "gamis",
  config,
  templates,
}: BiayaTetapKalkulatorParams): { rows: BiayaLainRow[]; total: number } {
  const cfg = config ?? {};
  const upah = tipe === "midi" ? (cfg.jahit_midi ?? 35000) : (cfg.jahit_gamis ?? 45000);
  const { kancingQty, biayaStudio } = avgBiayaTetapTemplate(templates);
  const rows = biayaLainBreakdown({
    upah_jahit: upah,
    bordir: 0,
    kancing_qty: kancingQty,
    kancing_extra: [],
    biaya_studio: biayaStudio,
    config: cfg,
  }).filter((r) => r.val > 0);
  return { rows, total: rows.reduce((s, r) => s + r.val, 0) };
}

export interface HppTargetDariParams {
  mode?: "jual" | "hpp";
  hargaJual?: number | string;
  marginPct?: number | string;
  hppTarget?: number | string;
}

export function hppTargetDari({
  mode,
  hargaJual,
  marginPct,
  hppTarget,
}: HppTargetDariParams): number {
  const v =
    mode === "jual"
      ? (Number(hargaJual) || 0) * (1 - (Number(marginPct) || 0) / 100)
      : Number(hppTarget) || 0;
  return v > 0 ? Math.round(v) : 0;
}

export interface HitungBahanRow {
  cari?: boolean;
  pakai: number | string;
  harga: number | string;
}

export interface HitungBahanMultiParams {
  hppMaks: number | string;
  biayaTetap: number | string;
  rows: HitungBahanRow[];
}

export type HitungBahanResult =
  | {
      tipe: "cek";
      hppMaks: number;
      sisa: number;
      bahanDiketahui: number;
      selisih: number;
      over: boolean;
    }
  | {
      tipe: "cari";
      hppMaks: number;
      sisa: number;
      bahanDiketahui: number;
      budgetCari: number;
      over: boolean;
      hargaMaksPerYard: number;
    }
  | null;

export function hitungBahanMulti({
  hppMaks,
  biayaTetap,
  rows,
}: HitungBahanMultiParams): HitungBahanResult {
  const target = Number(hppMaks) || 0;
  const list = (rows ?? []).map((r) => ({
    cari: !!r.cari,
    pakai: Number(r.pakai) || 0,
    harga: Number(r.harga) || 0,
  }));
  if (target <= 0 || list.length === 0 || list.some((r) => r.pakai <= 0)) return null;
  const sisa = target - (Number(biayaTetap) || 0);
  const bahanDiketahui = list.filter((r) => !r.cari).reduce((s, r) => s + r.pakai * r.harga, 0);
  const cari = list.filter((r) => r.cari);
  if (cari.length === 0) {
    return {
      tipe: "cek",
      hppMaks: Math.round(target),
      sisa: Math.round(sisa),
      bahanDiketahui: Math.round(bahanDiketahui),
      selisih: Math.round(sisa - bahanDiketahui),
      over: sisa - bahanDiketahui < 0,
    };
  }
  const budgetCari = sisa - bahanDiketahui;
  const pakaiCari = cari.reduce((s, r) => s + r.pakai, 0);
  return {
    tipe: "cari",
    hppMaks: Math.round(target),
    sisa: Math.round(sisa),
    bahanDiketahui: Math.round(bahanDiketahui),
    budgetCari: Math.round(budgetCari),
    over: budgetCari <= 0,
    hargaMaksPerYard: budgetCari > 0 ? Math.floor(budgetCari / pakaiCari) : 0,
  };
}

export const AKSESORIS_SATUAN = ["biji", "cm", "meter", "pcs"];
