import { mergeSpreads, splitSpreads } from "./extraSpread";
import type {
  BahanItem,
  BahanOption,
  HppConfigMap,
  HppTemplate,
  KancingExtra,
  SaveHppTemplatePayload,
  WarnaQty,
} from "./schema";
import {
  calcBiayaStudioPerBaju,
  calcQtyPerBaju,
  calcTotal,
  normItem,
  resolveJumlahBajuStudio,
} from "./utils";

export interface KancingExtraDraft {
  label?: string;
  qty: number | string;
  harga_per: number | string;
  satuan?: string;
}

/** What belongs to one code. The other fabrics are shared by every code in the form. */
export interface ProdukEntry {
  kode: string;
  upah_jahit: number;
  bordir: number;
  jumlah_baju_studio: string;
  kancing_qty: number;
  kancing_extra: KancingExtraDraft[];
  /** Spreads cut for this code only, on top of the shared one. */
  extra_bahan: BahanDraft[];
}

/** `priceFrom` names the code a price was copied from. It is never saved. */
export type BahanDraft = BahanItem & { priceFrom?: string };

const DEFAULT_UPAH_JAHIT = 35000;
const DEFAULT_KANCING_QTY = 4;

export const newProdukEntry = (kode: string): ProdukEntry => ({
  kode,
  upah_jahit: DEFAULT_UPAH_JAHIT,
  bordir: 0,
  jumlah_baju_studio: "",
  kancing_qty: DEFAULT_KANCING_QTY,
  kancing_extra: [],
  extra_bahan: [],
});

/** Before cutting, an unknown count is saved as 1 without studio cost. That is not a real 1. */
const savedStudioCount = (tpl: HppTemplate): string => {
  const n = Number(tpl.jumlah_baju_studio);
  const isUnknown = n === 1 && !Number(tpl.biaya_studio);
  return n > 0 && !isUnknown ? String(tpl.jumlah_baju_studio) : "";
};

export const entryFromTemplate = (tpl: HppTemplate): ProdukEntry => ({
  kode: tpl.kode_produk,
  upah_jahit: tpl.upah_jahit ?? 0,
  bordir: tpl.bordir ?? 0,
  jumlah_baju_studio: savedStudioCount(tpl),
  kancing_qty: tpl.kancing_qty ?? 0,
  kancing_extra: tpl.kancing_extra ?? [],
  extra_bahan: splitSpreads(tpl.bahan_items).extras.map(normItem),
});

export const sumWarnaQty = (rows: WarnaQty[] | undefined) =>
  (rows ?? []).reduce((s, w) => s + (Number(w.qty) || 0), 0);

export const subtotalOf = (b: BahanItem) =>
  Math.round(calcQtyPerBaju(b) * (Number(b.harga_satuan) || 0));

export const recompute = (b: BahanDraft): BahanDraft => ({
  ...b,
  qty_per_baju: calcQtyPerBaju(b),
  subtotal: subtotalOf(b),
});

export const withWarnaQtys = (b: BahanDraft, warna_qtys: WarnaQty[]): BahanDraft =>
  recompute({ ...b, warna_qtys, qty_dipakai: String(sumWarnaQty(warna_qtys)) });

const emptyRows = (warnas: string[]): WarnaQty[] => warnas.map((warna) => ({ warna, qty: "" }));

/** Adds colours the fabric has no row for yet. Rows already there are never touched. */
export function addMissingWarna(items: BahanDraft[], warnas: string[]): BahanDraft[] {
  return items.map((b) => {
    if (b.jenis !== "motif") return b;
    const rows = b.warna_qtys ?? [];
    const known = new Set(rows.map((w) => w.warna));
    const missing = emptyRows(warnas.filter((w) => !known.has(w)));
    return missing.length === 0 ? b : withWarnaQtys(b, [...rows, ...missing]);
  });
}

export function bahanFromOption(opt: BahanOption, isFirst: boolean, warnas: string[]): BahanDraft {
  return recompute({
    bahan_id: opt.id,
    bahan_type: opt._type,
    nama_bahan: opt.nama_bahan,
    kode_bahan: opt.kode_bahan ?? "",
    satuan: opt.satuan,
    harga_satuan: opt.harga_satuan,
    jenis: isFirst ? "motif" : "tambahan",
    qty_dipakai: "",
    satuan_ukur: opt.satuan,
    untuk_n_baju: "",
    warna_qtys: isFirst ? emptyRows(warnas) : [],
    qty_per_baju: 0,
    subtotal: 0,
  });
}

/** A shared fabric used once more for one code: same price, usage still to fill in. */
export const emptySpreadOf = (b: BahanDraft, warnas: string[]): BahanDraft =>
  recompute({
    ...b,
    qty_dipakai: "",
    untuk_n_baju: "",
    warna_qtys: b.jenis === "motif" ? emptyRows(warnas) : [],
  });

export function setJenis(b: BahanDraft, jenis: "motif" | "tambahan", warnas: string[]): BahanDraft {
  if (b.jenis === jenis) return b;
  return recompute({
    ...b,
    jenis,
    warna_qtys: jenis === "motif" ? emptyRows(warnas) : [],
    qty_dipakai: jenis === "tambahan" ? (b.qty_dipakai ?? "") : "",
  });
}

export interface HppCalcInput {
  bahanItems: BahanDraft[];
  produksiTotalByKode: Record<string, number>;
  config: HppConfigMap;
}

export const studioPerBaju = (
  p: ProdukEntry,
  { produksiTotalByKode, config }: Pick<HppCalcInput, "produksiTotalByKode" | "config">,
) => calcBiayaStudioPerBaju(p.jumlah_baju_studio, produksiTotalByKode[p.kode], config?.studio);

export const entryTotal = (p: ProdukEntry, input: HppCalcInput) =>
  calcTotal({
    bahanItems: [...input.bahanItems, ...p.extra_bahan],
    upah_jahit: p.upah_jahit,
    bordir: p.bordir,
    kancing_qty: p.kancing_qty,
    kancing_extra: p.kancing_extra as KancingExtra[],
    biaya_studio: studioPerBaju(p, input),
    config: input.config,
  });

function cleanBahan(b: BahanDraft): BahanItem {
  return {
    bahan_id: b.bahan_id,
    bahan_type: b.bahan_type,
    nama_bahan: b.nama_bahan,
    kode_bahan: b.kode_bahan ?? "",
    satuan: b.satuan,
    harga_satuan: Number(b.harga_satuan) || 0,
    jenis: b.jenis ?? "tambahan",
    qty_dipakai: Number(b.qty_dipakai) || 0,
    satuan_ukur: b.satuan_ukur ?? b.satuan,
    untuk_n_baju: Number(b.untuk_n_baju) || 1,
    warna_qtys: b.jenis === "motif" ? (b.warna_qtys ?? []) : [],
    qty_per_baju: calcQtyPerBaju(b),
    subtotal: subtotalOf(b),
  };
}

export function buildHppPayloads(
  produkList: ProdukEntry[],
  input: HppCalcInput,
): SaveHppTemplatePayload[] {
  const shared = input.bahanItems.map(cleanBahan);
  return produkList.map((p) => ({
    kode_produk: p.kode,
    bahan_items: mergeSpreads(
      shared,
      p.extra_bahan.filter((b) => calcQtyPerBaju(b) > 0).map(cleanBahan),
    ),
    upah_jahit: Number(p.upah_jahit) || 0,
    bordir: Number(p.bordir) || 0,
    biaya_studio: studioPerBaju(p, input),
    jumlah_baju_studio:
      resolveJumlahBajuStudio(p.jumlah_baju_studio, input.produksiTotalByKode[p.kode]) || 1,
    kancing_qty: Number(p.kancing_qty) || 0,
    kancing_extra: (p.kancing_extra ?? [])
      .filter((k) => Number(k.qty) > 0 && Number(k.harga_per) > 0)
      .map((k) => ({ ...k, qty: Number(k.qty), harga_per: Number(k.harga_per) })),
    catatan: "",
    config_snapshot: input.config,
    total_hpp: entryTotal(p, input).total,
  }));
}

/** The shared fabrics of a saved HPP. */
export const draftBahan = (items: BahanItem[] | null | undefined): BahanDraft[] =>
  splitSpreads(items).shared.map(normItem);

/** Edits to one fabric, whether it is shared or belongs to one code. */
export function bahanActions(
  edit: (change: (b: BahanDraft) => BahanDraft) => void,
  remove: () => void,
  warnas: string[],
) {
  return {
    remove,
    patch: (patch: Partial<BahanDraft>) =>
      edit((b) =>
        recompute({ ...b, ...("harga_satuan" in patch && { priceFrom: undefined }), ...patch }),
      ),
    setJenis: (jenis: "motif" | "tambahan") => edit((b) => setJenis(b, jenis, warnas)),
    setWarnaQty: (wIdx: number, qty: string) =>
      edit((b) =>
        withWarnaQtys(
          b,
          (b.warna_qtys ?? []).map((w, i) => (i === wIdx ? { ...w, qty } : w)),
        ),
      ),
  };
}

export type BahanActions = ReturnType<typeof bahanActions>;
