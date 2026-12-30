import { aggregateKeepQtyByKode } from "@deera/shared/features/keep/utils";
import type { StokWarnaRow } from "@deera/shared/features/stok/schema";
import type { Transfer, TransferItem } from "@deera/shared/features/transfers/schema";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { warnaName } from "../../shared/warna";
import { itemKey, type SelectedMap, type SizeLine } from "../transfer/selection";
import { freeRows, groupBy, keptPieces, waitingPieces } from "./reserve";
import type { PackCandidate, PackProduct, PackSize, PackSources, SoldRow } from "./schema";

export const NGORDER = "ngorder";
export const DEFAULT_PACK: PackSize = { seri: 3, sample: 1 };
export const SALES_DAYS = 90;
export const AUTO_COUNT = 5;
/** Younger codes had no fair chance to sell yet. */
export const NEW_DAYS = 45;

/** Sales of this many days show whether a code has picked up again. */
const RECENT_DAYS = 30;
const DAY_MS = 86_400_000;
const NO_COLOR = "_";

export function daysAgo(days: number, now = new Date()): string {
  return localDateStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days));
}

/** So many of each color per size, plus the samples from the fullest colors. */
export function packSelection(
  rows: StokWarnaRow[],
  { seri, sample }: PackSize,
  colorCount: number,
): SelectedMap {
  const selected: SelectedMap = {};
  for (const sizeRows of groupBy(rows, (r) => r.size).values()) {
    const colored = sizeRows.filter((r) => r.warna !== NO_COLOR);
    const usable = colored.length > 0 ? colored : sizeRows;
    const perRow = colored.length > 0 ? seri : seri * Math.max(1, colorCount);
    const lines = usable.map((r) => ({
      key: itemKey(r),
      stok: r.gudang,
      qty: Math.min(perRow, r.gudang),
    }));
    for (let i = 0; i < sample; i++) {
      const fullest = lines.reduce((a, b) => (b.stok - b.qty > a.stok - a.qty ? b : a));
      if (fullest.qty < fullest.stok) fullest.qty += 1;
    }
    for (const { key, qty } of lines) if (qty > 0) selected[key] = qty;
  }
  return selected;
}

export const sumSelected = (selected: SelectedMap) =>
  Object.values(selected).reduce((s, n) => s + n, 0);

export function ofKode(selected: SelectedMap, kode: string): SelectedMap {
  return Object.fromEntries(Object.entries(selected).filter(([k]) => k.startsWith(`${kode}__`)));
}

export function isSameSelection(a: SelectedMap, b: SelectedMap): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k]);
}

/** Picks that no longer fit the stock are cut back. */
export function fitSelection(selected: SelectedMap, rows: StokWarnaRow[]): SelectedMap {
  const fitted: SelectedMap = {};
  const sizes = groupBy(rows, (r) => `${r.kode}__${r.size}__`);
  for (const [prefix, sizeRows] of sizes) {
    let left = sizeRows.reduce((s, r) => s + r.gudang, 0);
    const max = new Map(sizeRows.map((r) => [itemKey(r), r.gudang]));
    if (!max.has(prefix + NO_COLOR)) max.set(prefix + NO_COLOR, left);
    for (const [key, stok] of max) {
      const qty = Math.min(selected[key] ?? 0, stok, left);
      if (qty <= 0) continue;
      fitted[key] = qty;
      left -= qty;
    }
  }
  return fitted;
}

export function soldByKode(sales: SoldRow[]): Map<string, number> {
  const sold = new Map<string, number>();
  for (const { type, items } of sales) {
    const sign = type === "retur" ? -1 : 1;
    for (const [kode, qty] of Object.entries(aggregateKeepQtyByKode(items))) {
      sold.set(kode, (sold.get(kode) ?? 0) + sign * qty);
    }
  }
  return sold;
}

function sumByKode<T extends { kode: string }>(rows: T[], qty: (row: T) => number) {
  const total = new Map<string, number>();
  for (const row of rows) total.set(row.kode, (total.get(row.kode) ?? 0) + qty(row));
  return total;
}

function whyText(sold: number, days: number, left: number): string {
  const span = days >= SALES_DAYS ? "3 bulan" : `${days} hari`;
  return sold > 0 ? `Laku ${sold} dalam ${span}, sisa ${left}` : `Nggak laku ${span}, sisa ${left}`;
}

/** More than half a year of stock at this pace, and it has not picked up lately. */
export const isSlowPace = (left: number, soldIn90Days: number, soldIn30Days: number) =>
  left > 2 * soldIn90Days && left > 3 * soldIn30Days;

/** Every code that can leave Gudang: slow movers first, the most stuck on top. */
export function packCandidates(
  sources: PackSources,
  products: PackProduct[],
  size: PackSize,
  now = Date.now(),
): PackCandidate[] {
  const byKode = new Map(products.map((p) => [p.kode, p]));
  const sold = soldByKode(sources.sales);
  const recentFrom = daysAgo(RECENT_DAYS, new Date(now));
  const recent = soldByKode(sources.sales.filter((s) => (s.date ?? "") >= recentFrom));
  const left = sumByKode(sources.allStock, (r) => r.gudang + r.cideng + r.tegalgubug);
  const outside = sumByKode(sources.allStock, (r) => r.cideng + r.tegalgubug);
  const carried = sumByKode(sources.carried, (r) => r.ngorder);
  const kept = sumByKode(keptPieces(sources.kept), (r) => r.qty);
  const toNgorder = sumByKode(
    waitingPieces(sources.pending.filter((t) => t.to_location === NGORDER)),
    (r) => r.qty,
  );
  const free = freeRows(sources.gudang, [
    ...keptPieces(sources.kept),
    ...waitingPieces(sources.pending),
  ]);

  return [...groupBy(free, (r) => r.kode)]
    .map(([kode, rows]): PackCandidate => {
      const product = byKode.get(kode);
      const colorCount = product?.warna?.length ?? 0;
      const age = product?.created_at
        ? Math.floor((now - Date.parse(product.created_at)) / DAY_MS)
        : SALES_DAYS;
      const days = Math.max(1, Math.min(SALES_DAYS, age));
      const soldQty = Math.max(0, sold.get(kode) ?? 0);
      const total = left.get(kode) ?? 0;
      const nextMonths = (soldQty / days) * SALES_DAYS;
      const out = carried.get(kode) ?? 0;
      const waiting = toNgorder.get(kode) ?? 0;
      const isNew = age < NEW_DAYS;
      const isUntried = soldQty === 0 && !sources.everSold[kode] && out === 0 && !outside.get(kode);

      const pack = packSelection(rows, size, colorCount);
      const sizeCount = new Set(rows.map((r) => r.size)).size;
      const wanted = sizeCount * (size.seri * Math.max(1, colorCount) + size.sample);
      const isSlow =
        !isNew &&
        !isUntried &&
        isSlowPace(total, nextMonths, recent.get(kode) ?? 0) &&
        sumSelected(pack) >= wanted / 2;

      const notes = [
        isUntried && "Belum pernah keluar Gudang",
        isNew && !isUntried && `Baru ${Math.max(0, age)} hari`,
        out > 0 && `${out} pcs lagi di Ngorder`,
        waiting > 0 && `${waiting} pcs udah di surat jalan Ngorder`,
        (kept.get(kode) ?? 0) > 0 && `${kept.get(kode)} pcs di-keep`,
      ].filter((n): n is string => !!n);

      return {
        kode,
        rows,
        colorCount,
        pack,
        why: isUntried ? `Sisa ${total}` : whyText(soldQty, days, total),
        notes,
        isSlow,
        isAuto: isSlow && out === 0 && waiting === 0,
        stuck: total - nextMonths,
      };
    })
    .sort((a, b) => Number(b.isSlow) - Number(a.isSlow) || b.stuck - a.stuck);
}

export function autoSelection(candidates: PackCandidate[]): SelectedMap {
  return Object.assign(
    {},
    ...candidates
      .filter((c) => c.isAuto)
      .slice(0, AUTO_COUNT)
      .map((c) => c.pack),
  );
}

export function sizeText({ pcs, seri, lebih, colors }: SizeLine, size: PackSize): string {
  if (colors.length === 0 || seri === 0 || lebih > size.sample) return `${pcs} pcs`;
  return `${seri} seri${lebih > 0 ? ` + ${lebih} sampel` : ""}`;
}

/** Colors that cannot fill the asked series, e.g. "Midi Sage cuma 1". */
export function shortColors(rows: StokWarnaRow[], { seri }: PackSize): string[] {
  const hasSizes = new Set(rows.map((r) => r.size)).size > 1;
  return rows
    .filter((r) => r.warna !== NO_COLOR && r.gudang < seri)
    .map((r) => `${hasSizes ? `${r.size} ` : ""}${warnaName(r.warna)} cuma ${r.gudang}`);
}

const itemList = (items: TransferItem[]) =>
  items
    .map((i) => `${itemKey(i)}=${i.qty}`)
    .sort()
    .join("|");

export const isSameItems = (a: TransferItem[], b: TransferItem[]) => itemList(a) === itemList(b);

/** The transfer that did arrive although its answer got lost. */
export function findSent(
  pending: Transfer[],
  tried: { items: TransferItem[]; knownIds: string[] },
): Transfer | undefined {
  return pending.find(
    (t) =>
      !tried.knownIds.includes(t.id) &&
      t.from_location === "gudang" &&
      t.to_location === NGORDER &&
      isSameItems(t.items ?? [], tried.items),
  );
}
