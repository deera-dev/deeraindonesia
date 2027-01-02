import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { warnaName } from "../../shared/warna";

export const SIZE_ORDER: Record<string, number> = SIZE_PRESETS.reduce(
  (acc: Record<string, number>, p: { size: string }, i: number) => ({ ...acc, [p.size]: i }),
  {},
);

export function sortRows<T extends { size: string; warna?: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const sd = (SIZE_ORDER[a.size] ?? 99) - (SIZE_ORDER[b.size] ?? 99);
    if (sd !== 0) return sd;
    return (a.warna ?? "").localeCompare(b.warna ?? "");
  });
}

export function kodeNum(kode: string | null | undefined): number {
  const m = (kode ?? "").match(/^D-(\d+)-/);
  return m ? parseInt(m[1]!, 10) : 0;
}

export function rowKey(kode: string, size: string, warna: string): string {
  return `${kode}__${size}__${warna}`;
}

// Ratakan bentuk jsonb bertingkat {kode:{size:{warna:qty}}} (balikan
// get_sold_summary_by_variant()/get_keep_terkirim_summary_by_variant())
// jadi map datar "kode__size__warna" -> qty, dipakai sama-sama utk
// soldTotalMap & dikirimTotalMap.
export function flattenVariantMap(
  nested: Record<string, Record<string, Record<string, number>>> | null | undefined,
): Record<string, number> {
  const m: Record<string, number> = {};
  for (const [kode, sizes] of Object.entries(nested ?? {})) {
    for (const [size, warnas] of Object.entries(sizes ?? {})) {
      for (const [warna, qty] of Object.entries(warnas ?? {})) {
        m[rowKey(kode, size, warna)] = qty ?? 0;
      }
    }
  }
  return m;
}

export const colorLabel = (warna: string) => (warna === "_" ? "Tanpa warna" : warnaName(warna));

export function selisihCls(selisih: number): string {
  if (selisih === 0) return "text-aurum-success";
  if (selisih > 0) return "text-aurum-warning";
  return "text-aurum-danger";
}

export function selisihLabel(selisih: number): string {
  if (selisih === 0) return "✓";
  if (selisih > 0) return `+${selisih}`;
  return `${selisih}`;
}

export interface BukuRow {
  kode: string;
  size: string;
  warna: string;
}

export interface BukuMaps {
  expected: Record<string, number>;
  actual: Record<string, number>;
  sold: Record<string, number>;
  dikirim: Record<string, number>;
  reject: Record<string, number>;
}

export interface BukuLine extends BukuRow {
  key: string;
  target: number;
  terjual: number;
  dikirim: number;
  /** Cut, but rejected in finishing. */
  reject: number;
  stok: number;
  selisih: number;
  changed: boolean;
}

/** Stock on hand plus sent, sold and rejected, against the target. Typed targets win over saved ones. */
export function bukuLines(
  rows: BukuRow[],
  maps: BukuMaps,
  changed: Record<string, number>,
): BukuLine[] {
  return rows.map((r) => {
    const key = rowKey(r.kode, r.size, r.warna);
    const target = changed[key] ?? maps.expected[key] ?? 0;
    const terjual = maps.sold[key] ?? 0;
    const dikirim = maps.dikirim[key] ?? 0;
    const reject = maps.reject[key] ?? 0;
    const stok = maps.actual[key] ?? 0;
    return {
      ...r,
      key,
      target,
      terjual,
      dikirim,
      reject,
      stok,
      selisih: stok + dikirim + terjual + reject - target,
      changed: changed[key] !== undefined,
    };
  });
}

export function sumLines(lines: BukuLine[]) {
  const t = { target: 0, terjual: 0, dikirim: 0, reject: 0, stok: 0, selisih: 0 };
  for (const l of lines) {
    t.target += l.target;
    t.terjual += l.terjual;
    t.dikirim += l.dikirim;
    t.reject += l.reject;
    t.stok += l.stok;
    t.selisih += l.selisih;
  }
  return t;
}

/** Nothing recorded at all is shown as "–", not as a match. */
export function lineLabel(
  l: Pick<BukuLine, "target" | "terjual" | "dikirim" | "stok" | "selisih">,
) {
  return l.target === 0 && l.stok + l.dikirim + l.terjual === 0 ? "–" : selisihLabel(l.selisih);
}
