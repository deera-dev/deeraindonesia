import {
  type BahanDraft,
  draftBahan,
  type ProdukEntry,
  recompute,
  withWarnaQtys,
} from "./formUtils";
import type { BahanItem, HppTemplate, ProduksiBatchLike, WarnaQty } from "./schema";
import { getBatchSiblingKodes, hasHpp } from "./utils";

const SHOWN = 3;

/** "D-117-RTW" gives "RTW": the letters stand for the fabric. */
export const fabricLetters = (kode: string) => {
  const parts = kode.trim().toUpperCase().split("-");
  return parts.length > 2 ? parts[parts.length - 1]! : "";
};

export interface SimilarTemplate {
  tpl: HppTemplate;
  sameBatch: boolean;
}

/** Codes to copy from: cut together first, then the newest with the same fabric letters. */
export function similarTemplates(
  templates: HppTemplate[],
  kodes: string[],
  siblings: string[],
): SimilarTemplate[] {
  const kode = kodes[0];
  if (!kode) return [];
  const letters = fabricLetters(kode);
  return templates
    .filter((t) => hasHpp(t) && !kodes.includes(t.kode_produk))
    .map((tpl) => ({ tpl, sameBatch: siblings.includes(tpl.kode_produk) }))
    .filter((s) => s.sameBatch || (letters !== "" && fabricLetters(s.tpl.kode_produk) === letters))
    .sort(
      (a, b) =>
        Number(b.sameBatch) - Number(a.sameBatch) ||
        (b.tpl.updated_at ?? "").localeCompare(a.tpl.updated_at ?? "") ||
        b.tpl.kode_produk.localeCompare(a.tpl.kode_produk, "id", { numeric: true }),
    )
    .slice(0, SHOWN);
}

const colourRows = (b: BahanItem): WarnaQty[] =>
  (b.warna_qtys ?? []).filter((w) => Number(w.qty) > 0);

/**
 * Usage per colour, put on this product's own colours. The amount per piece stays the
 * same, or the rows stay empty: a guess here would end up in the cost.
 */
function usageOnWarna(source: BahanItem, warnas: string[]) {
  const rows = colourRows(source);
  const n = Number(source.untuk_n_baju) || 1;
  if (rows.length === 0 || warnas.length === 0) return { rows: source.warna_qtys ?? [], n };
  if (rows.length === warnas.length) {
    const byName = new Map(rows.map((r) => [r.warna, r.qty]));
    const spare = rows.filter((r) => !warnas.includes(r.warna));
    return {
      rows: warnas.map((warna) => ({ warna, qty: byName.get(warna) ?? spare.shift()!.qty })),
      n,
    };
  }
  const first = Number(rows[0]!.qty);
  const scaled = (n * warnas.length) / rows.length;
  const isEven = rows.every((r) => Number(r.qty) === first) && Number.isInteger(scaled);
  return isEven
    ? { rows: warnas.map((warna) => ({ warna, qty: rows[0]!.qty })), n: scaled }
    : { rows: warnas.map((warna) => ({ warna, qty: "" })), n: "" };
}

function withUsage(own: BahanDraft, source: BahanDraft, warnas: string[]): BahanDraft {
  const base = { ...own, jenis: source.jenis, satuan_ukur: source.satuan_ukur };
  if (source.jenis !== "motif") {
    return recompute({
      ...base,
      warna_qtys: [],
      qty_dipakai: source.qty_dipakai,
      untuk_n_baju: source.untuk_n_baju,
    });
  }
  const { rows, n } = usageOnWarna(source, warnas);
  return withWarnaQtys({ ...base, untuk_n_baju: n }, rows);
}

/**
 * Fabrics already recorded when this code was cut keep their own name and price and only
 * take over the usage. The others are copied whole, with the price marked.
 */
export function copyBahan(own: BahanDraft[], tpl: HppTemplate, warnas: string[]): BahanDraft[] {
  const left = draftBahan(tpl.bahan_items);
  const take = (b: BahanDraft) => {
    const sameUnit = (s: BahanDraft) => s.satuan === b.satuan;
    const i = [
      left.findIndex((s) => sameUnit(s) && s.nama_bahan === b.nama_bahan),
      left.findIndex((s) => sameUnit(s) && s.jenis === b.jenis),
    ].find((x) => x >= 0);
    return i === undefined ? null : left.splice(i, 1)[0]!;
  };
  const kept = own.map((b) => {
    const source = take(b);
    return source ? withUsage(b, source, warnas) : b;
  });
  const copied = left.map((s) => withUsage({ ...s, priceFrom: tpl.kode_produk }, s, warnas));
  return [...kept, ...copied];
}

/** Costs per piece; the studio share is left out because it depends on each code's own count. */
export const copyCosts = (p: ProdukEntry, tpl: HppTemplate): ProdukEntry => ({
  ...p,
  upah_jahit: tpl.upah_jahit ?? 0,
  bordir: tpl.bordir ?? 0,
  kancing_qty: tpl.kancing_qty ?? 0,
  kancing_extra: tpl.kancing_extra ?? [],
});

const bahanKey = (tpl: HppTemplate | undefined) =>
  (tpl?.bahan_items ?? [])
    .map((b) => `${b.bahan_type}:${b.bahan_id}`)
    .sort()
    .join("|");

/** Codes to fill together: cut in the same batch, still without HPP, and from the same fabric. */
export function startKodes(
  kode: string,
  batches: ProduksiBatchLike[],
  templates: HppTemplate[],
): string[] {
  const byKode = new Map(templates.map((t) => [t.kode_produk, t]));
  const own = bahanKey(byKode.get(kode));
  const together = getBatchSiblingKodes(batches, kode).filter((k) => {
    const tpl = byKode.get(k);
    return !tpl || (!hasHpp(tpl) && bahanKey(tpl) === own);
  });
  return [kode, ...together];
}
