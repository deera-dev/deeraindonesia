import type { BahanItem } from "./schema";
import { calcQtyPerBaju } from "./utils";

const clean = (s: string | null | undefined) => (s ?? "").trim().toUpperCase();
const fabricKey = (b: BahanItem) =>
  `${clean(b.kode_bahan) || clean(b.nama_bahan)}|${clean(b.satuan)}`;

const subtotal = (b: BahanItem) => Math.round(calcQtyPerBaju(b) * (Number(b.harga_satuan) || 0));

/** A saved row without its extra spreads: only what the shared spread uses. */
function baseOf({ extra_spreads, is_extra_spread, ...row }: BahanItem): BahanItem {
  if (!extra_spreads?.length) return row;
  return { ...row, qty_per_baju: calcQtyPerBaju(row), subtotal: subtotal(row) };
}

/** Takes saved rows apart: the spread all codes share, and the spreads of this code only. */
export function splitSpreads(items: BahanItem[] | null | undefined) {
  const shared: BahanItem[] = [];
  const extras: BahanItem[] = [];
  for (const row of items ?? []) {
    (row.is_extra_spread ? extras : shared).push(baseOf(row));
    extras.push(...(row.extra_spreads ?? []));
  }
  return { shared, extras };
}

/**
 * One row per fabric, because reports join usage on the fabric and would count a second row
 * twice. A row's amount and cost per piece include its extra spreads.
 */
export function mergeSpreads(shared: BahanItem[], extras: BahanItem[]): BahanItem[] {
  const rows = [...shared];
  for (const extra of extras) {
    const i = rows.findIndex((r) => fabricKey(r) === fabricKey(extra));
    const row = rows[i];
    if (!row) {
      rows.push({ ...extra, is_extra_spread: true });
      continue;
    }
    rows[i] = {
      ...row,
      qty_per_baju: Number(row.qty_per_baju) + Number(extra.qty_per_baju),
      subtotal: (row.subtotal ?? 0) + (extra.subtotal ?? 0),
      extra_spreads: [...(row.extra_spreads ?? []), extra],
    };
  }
  return rows;
}
