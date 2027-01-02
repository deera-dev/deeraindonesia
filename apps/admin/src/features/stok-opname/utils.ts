import type { BatchStock } from "@deera/shared/lib/batchStock";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import type { VariantQtyMap } from "../produk/api";
import type {
  BukuEntry,
  BukuPotonganData,
  ChangedMap,
  CheckedVariant,
  CountedMap,
  CycleCountCheckedRow,
  CycleCountKategori,
  CycleCountKategoriMap,
  LocKey,
  OverflowChangeInput,
  OverflowPlan,
  OverItem,
  StokOpnameCountedRow,
  StokWarnaRow,
} from "./schema";

export const LOCS = [
  { key: "gudang", label: "Gudang" },
  { key: "cideng", label: "Cideng" },
  { key: "tegalgubug", label: "TegalGubug" },
  { key: "ngorder", label: "Ngorder" },
];

export const ALL_LOC = { key: "semua", label: "Semua" };
export const LOC_TABS = [...LOCS, ALL_LOC];
export const locLabelOf = (key: string): string =>
  LOC_TABS.find((l) => l.key === key)?.label ?? key;

export const SIZE_ORDER: Record<string, number> = SIZE_PRESETS.reduce(
  (acc: Record<string, number>, p: { size: string }, i: number) => ({ ...acc, [p.size]: i }),
  {},
);

export function sortRows<T extends { size: string; warna?: string | null }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const sd = (SIZE_ORDER[a.size] ?? 99) - (SIZE_ORDER[b.size] ?? 99);
    if (sd !== 0) return sd;
    return (a.warna ?? "").localeCompare(b.warna ?? "");
  });
}

export function kodeNum(kode: string | null | undefined): number {
  const m = (kode ?? "").match(/^D-(\d+)-/);
  return m ? Number.parseInt(m[1]!, 10) : 0;
}

export function sortProductsTerbaru<T extends { kode: string; created_at?: string | null }>(
  products: T[],
): T[] {
  const byKode = (a: T, b: T) => a.kode.localeCompare(b.kode, "id", { numeric: true });
  const byTanggal = (a: T, b: T) => (a.created_at ?? "").localeCompare(b.created_at ?? "");
  return [...products].sort((a, b) => {
    const d = -byTanggal(a, b);
    return d !== 0 ? d : byKode(a, b);
  });
}

export function dikerjakanKey(kode: string, size: string): string {
  return `${kode}|${size}`;
}

export const SIZE_COLORS: Record<string, string> = {
  Midi: "text-cyan-500 dark:text-cyan-400",
  "Midi Jumbo": "text-indigo-500 dark:text-indigo-400",
  Gamis: "text-emerald-500 dark:text-emerald-400",
  "Gamis Jumbo": "text-orange-500 dark:text-orange-400",
  "Super Jumbo": "text-fuchsia-500 dark:text-fuchsia-400",
};

const SYNTHETIC_STOK_PREFIX = "new__";

export function syntheticStokId(kode: string, size: string, warna: string): string {
  return `${SYNTHETIC_STOK_PREFIX}${kode}__${size}__${warna}`;
}

export function isSyntheticStokId(id: unknown): boolean {
  return typeof id === "string" && id.startsWith(SYNTHETIC_STOK_PREFIX);
}

export function parseSyntheticStokId(
  id: unknown,
): { kode: string; size: string; warna: string } | null {
  if (!isSyntheticStokId(id)) return null;
  const [, kode, size, warna] = (id as string).split("__");
  return { kode: kode!, size: size!, warna: warna! };
}

export interface ProductLike {
  kode: string;
  variants?: Array<{ size: string }>;
  warna?: string[];
}

export function fillMissingStokRows(
  product: ProductLike | null | undefined,
  existingRows: StokWarnaRow[],
): StokWarnaRow[] {
  const sizes = (product?.variants ?? []).map((v) => v.size).filter(Boolean);
  if (sizes.length === 0) return existingRows;
  const warnaList = product?.warna?.length ? product.warna : ["_"];
  const have = new Set(existingRows.map((r) => `${r.size}__${r.warna}`));
  const placeholders: StokWarnaRow[] = [];
  for (const size of sizes) {
    for (const warna of warnaList) {
      const key = `${size}__${warna}`;
      if (have.has(key)) continue;
      placeholders.push({
        id: syntheticStokId(product!.kode, size, warna),
        kode: product!.kode,
        size,
        warna,
        gudang: 0,
        cideng: 0,
        tegalgubug: 0,
      });
    }
  }
  return placeholders.length ? [...existingRows, ...placeholders] : existingRows;
}

export const NO_WARNA = "_";

export function pendingPlaceholderRow(kode: string, size: string): StokWarnaRow {
  return {
    id: syntheticStokId(kode, size, NO_WARNA),
    kode,
    size,
    warna: NO_WARNA,
    gudang: 0,
    cideng: 0,
    tegalgubug: 0,
  };
}

export function parseCount(raw: unknown): number | null {
  if (raw === "" || raw === null || raw === undefined) return null;
  return Math.max(0, Number.parseInt(String(raw), 10) || 0);
}

export interface ComputeSizeCountParams {
  kode: string;
  size: string;
  sizeRows: StokWarnaRow[];
  loc: LocKey;
  entries?: Record<string, unknown>;
  totalRaw?: unknown;
  /** Pieces of new production in Gudang nobody checked yet, per row id. */
  unchecked?: Record<string, number>;
  /** What the counter answered about new pieces that aren't on the shelf. */
  missing?: MissingAnswer;
}

export type MissingAnswer = "sewing" | "gone" | null;

export interface SizeCountItem {
  row: StokWarnaRow;
  old: number;
  /** What was counted, or the record when nothing was typed. */
  counted: number;
  next: number;
  entered: boolean;
  /** New pieces in the record that were not on the shelf. */
  missing: number;
}

export interface SizeCountChange {
  row: StokWarnaRow;
  old: number;
  next: number;
}

export interface SizeCountResult {
  items: SizeCountItem[];
  hasColors: boolean;
  pending: { row: StokWarnaRow; old: number; next: number } | null;
  colorSum: number;
  total: number;
  systemTotal: number;
  over: boolean;
  missing: number;
  changes: SizeCountChange[];
}

/** New pieces short of the record, and what goes on record for the answer given. */
export function newPieceCount(
  old: number,
  counted: number,
  unchecked: number,
  answer: MissingAnswer | undefined,
): { missing: number; next: number } {
  const missing = Math.min(unchecked, Math.max(0, old - counted));
  return { missing, next: answer === "sewing" ? counted + missing : counted };
}

export function computeSizeCount({
  kode,
  size,
  sizeRows,
  loc,
  entries = {},
  totalRaw = "",
  unchecked = {},
  missing: answer,
}: ComputeSizeCountParams): SizeCountResult {
  const colored = sizeRows.filter((r) => r.warna !== NO_WARNA);
  const hasColors = colored.length > 0;
  const inputRows = hasColors ? colored : sizeRows;
  const items: SizeCountItem[] = inputRows.map((row) => {
    const old = row[loc] ?? 0;
    const entered = parseCount(entries[String(row.id)]);
    const counted = entered ?? old;
    const isNew = newPieceCount(old, counted, unchecked[String(row.id)] ?? 0, answer);
    return { row, old, counted, ...isNew, entered: entered !== null };
  });
  const colorSum = items.reduce((s, it) => s + it.counted, 0);
  // Missing new pieces are gone or still being sewn, not waiting for a color.
  const delta = items.reduce((s, it) => s + (it.counted + it.missing - it.old), 0);
  let pending: { row: StokWarnaRow; old: number; next: number } | null = null;
  let over = false;
  if (hasColors) {
    const row = sizeRows.find((r) => r.warna === NO_WARNA) ?? pendingPlaceholderRow(kode, size);
    const old = row[loc] ?? 0;
    const T = parseCount(totalRaw);
    const next = T !== null ? Math.max(0, T - colorSum) : Math.max(0, old - delta);
    over = T !== null && colorSum > T;
    pending = { row, old, next };
  }
  const changes: SizeCountChange[] = [
    ...items.map((it) => ({ row: it.row, old: it.old, next: it.next })),
    ...(pending ? [pending] : []),
  ].filter((c) => c.next !== c.old);
  const total = colorSum + (pending ? pending.next : 0);
  const missing = items.reduce((s, it) => s + it.missing, 0);
  const systemTotal = items.reduce((s, it) => s + it.old, 0) + (pending ? pending.old : 0);
  return { items, hasColors, pending, colorSum, total, systemTotal, over, missing, changes };
}

export function buildChanged(changes: SizeCountChange[], loc: LocKey): ChangedMap {
  const out: ChangedMap = {};
  for (const c of changes) out[String(c.row.id)] = { [loc]: c.next };
  return out;
}

/** Unchecked pieces per row id; only Gudang holds them. */
export function uncheckedByRow(
  newPieces: BatchStock[],
  rows: StokWarnaRow[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of newPieces) {
    const row = rows.find((r) => r.kode === p.kode && r.size === p.size && r.warna === p.warna);
    if (row && p.unchecked > 0) out[String(row.id)] = (out[String(row.id)] ?? 0) + p.unchecked;
  }
  return out;
}

export const checkedVariant = ({ kode, size, warna }: StokWarnaRow): CheckedVariant => ({
  kode,
  size,
  warna,
});

/** Which new pieces a saved count of one code settles. */
export function settledByCount(
  rows: StokWarnaRow[],
  unchecked: Record<string, number>,
  results: SizeCountResult[],
  answer: MissingAnswer,
): CheckedVariant[] {
  const items = new Map(results.flatMap((r) => r.items).map((it) => [String(it.row.id), it]));
  return rows
    .filter((row) => {
      if (!unchecked[String(row.id)]) return false;
      if (answer !== "sewing") return true;
      const it = items.get(String(row.id));
      return !!it?.entered && it.missing === 0;
    })
    .map(checkedVariant);
}

export function productLocTotal(rows: StokWarnaRow[], loc: string): number {
  if (loc === ALL_LOC.key)
    return rows.reduce(
      (s, r) => s + (r.gudang ?? 0) + (r.cideng ?? 0) + (r.tegalgubug ?? 0) + (r.ngorder ?? 0),
      0,
    );
  return rows.reduce((s, r) => s + (r[loc as LocKey] ?? 0), 0);
}

export function productStatus(counted: boolean): "sudah" | "belum" {
  return counted ? "sudah" : "belum";
}

export function countedRowsToMap(rows: StokOpnameCountedRow[] | null | undefined): CountedMap {
  const map: CountedMap = {};
  for (const r of rows ?? []) {
    map[r.location] ??= {};
    map[r.location]![r.kode] = { at: r.checked_at, selisih: r.selisih };
  }
  return map;
}

export function isRiskyUncounted(
  kode: string,
  locCounted: Record<string, unknown>,
  rows: StokWarnaRow[],
  loc: string,
): boolean {
  return !locCounted[kode] && productLocTotal(rows, loc) > 0;
}

export function stokAllTotal(rows: StokWarnaRow[]): number {
  return rows.reduce(
    (s, r) => s + (r.gudang ?? 0) + (r.cideng ?? 0) + (r.tegalgubug ?? 0) + (r.ngorder ?? 0),
    0,
  );
}

export function pendingWarnaPcs(rows: StokWarnaRow[], loc: LocKey): number {
  if (!rows.some((r) => r.warna !== NO_WARNA)) return 0;
  return rows.filter((r) => r.warna === NO_WARNA).reduce((s, r) => s + (r[loc] ?? 0), 0);
}

export function bukuKey(kode: string, size: string, warna: string): string {
  return `${kode}__${size}__${warna}`;
}

export function bukuRow(
  buku: BukuPotonganData | null | undefined,
  kode: string,
  size: string,
  warna: string,
): BukuEntry | undefined {
  return buku?.rows?.[bukuKey(kode, size, warna)];
}

const lower = (n: number | undefined, pcs: number) => Math.max(0, (n ?? 0) - pcs);

/**
 * Pieces that finishing rejected were cut, but there is nothing to count. They come off Gudang, where
 * cut pieces land, unless that row starts from a count (`counted`): a count never saw them.
 */
export function takeRejectsOff(
  buku: BukuPotonganData,
  rejects: VariantQtyMap,
  counted: Set<string>,
): BukuPotonganData {
  const next = { rows: { ...buku.rows }, sizes: { ...buku.sizes }, kodes: { ...buku.kodes } };
  const take = (map: Record<string, BukuEntry>, key: string, pcs: number, atGudang: boolean) => {
    const e = map[key];
    if (!e) return;
    const gudang = e.byLocation?.gudang;
    map[key] = {
      ...e,
      reject: (e.reject ?? 0) + pcs,
      seharusnya: lower(e.seharusnya, pcs),
      ...(gudang &&
        atGudang && {
          byLocation: { ...e.byLocation, gudang: { seharusnya: lower(gudang.seharusnya, pcs) } },
        }),
    };
  };
  for (const [kode, sizes] of Object.entries(rejects)) {
    for (const [size, colors] of Object.entries(sizes)) {
      for (const [warna, pcs] of Object.entries(colors)) {
        const key = bukuKey(kode, size, warna);
        if (!next.rows[key]) continue;
        const atGudang = !counted.has(key);
        take(next.rows, key, pcs, atGudang);
        take(next.sizes, `${kode}__${size}`, pcs, atGudang);
        take(next.kodes, kode, pcs, atGudang);
      }
    }
  }
  return next;
}

export function bukuSummary(
  buku: BukuPotonganData | null | undefined,
  kode: string,
  size?: string,
): BukuEntry | null {
  return (size ? buku?.sizes?.[`${kode}__${size}`] : buku?.kodes?.[kode]) ?? null;
}

export function bukuCompare(
  buku: BukuPotonganData | null | undefined,
  kode: string,
  rows: StokWarnaRow[],
  extraDelta = 0,
): { seharusnya: number; stok: number; selisih: number } | null {
  const b = bukuSummary(buku, kode);
  if (!b) return null;
  const stok = stokAllTotal(rows) + extraDelta;
  return { seharusnya: b.seharusnya, stok, selisih: stok - b.seharusnya };
}

export function bukuSeharusnyaForLoc(entry: BukuEntry | null | undefined, loc: string): number {
  if (!entry) return 0;
  if (!loc || loc === ALL_LOC.key) return entry.seharusnya ?? 0;
  return entry.byLocation?.[loc]?.seharusnya ?? 0;
}

export function buildOverflowChanges(
  changed: ChangedMap | null | undefined,
  rows: StokWarnaRow[],
  loc: LocKey,
): OverflowChangeInput[] {
  const out: OverflowChangeInput[] = [];
  for (const [id, vals] of Object.entries(changed ?? {})) {
    if (vals?.[loc] === undefined) continue;
    const row = rows.find((r) => String(r.id) === String(id));
    if (row) out.push({ size: row.size, warna: row.warna, next: vals[loc]! });
  }
  return out;
}

export function applyOverflowPlan(
  changed: ChangedMap,
  plan: OverflowPlan | null | undefined,
  rows: StokWarnaRow[],
  kode: string,
): ChangedMap {
  const next: ChangedMap = { ...changed };
  for (const sz of plan?.sizes ?? []) {
    for (const a of sz.adjustments ?? []) {
      const row = rows.find(
        (r) =>
          r.kode === kode &&
          r.warna === a.warna &&
          String(r.size).toLowerCase() === String(sz.size).toLowerCase(),
      );
      if (row) next[String(row.id)] = { ...(next[String(row.id)] ?? {}), gudang: a.gudang_to };
    }
  }
  return next;
}

export function buildAllLocChanged(
  entries: Record<string, unknown> | null | undefined,
  rows: StokWarnaRow[],
): ChangedMap {
  const out: ChangedMap = {};
  for (const [key, raw] of Object.entries(entries ?? {})) {
    const n = parseCount(raw);
    if (n === null) continue;
    const idx = key.lastIndexOf(":");
    const id = key.slice(0, idx);
    const loc = key.slice(idx + 1) as LocKey;
    const row = rows.find((r) => String(r.id) === id);
    if (!row || (row[loc] ?? 0) === n) continue;
    out[id] = { ...(out[id] ?? {}), [loc]: n };
  }
  return out;
}

export interface FullStokRow {
  size: string;
  warna: string;
  gudang: number;
  cideng: number;
  tegalgubug: number;
  ngorder: number;
}

export function changedToFullRows(
  changed: ChangedMap | null | undefined,
  rows: StokWarnaRow[],
): FullStokRow[] {
  return Object.entries(changed ?? {}).flatMap(([id, vals]) => {
    const row = rows.find((r) => String(r.id) === String(id));
    if (!row) return [];
    return [
      {
        size: row.size,
        warna: row.warna,
        gudang: vals.gudang ?? row.gudang ?? 0,
        cideng: vals.cideng ?? row.cideng ?? 0,
        tegalgubug: vals.tegalgubug ?? row.tegalgubug ?? 0,
        ngorder: vals.ngorder ?? row.ngorder ?? 0,
      },
    ];
  });
}

export const CYCLE_COUNT_FREQUENCY_DAYS: Record<CycleCountKategori, number> = {
  A: 7,
  B: 30,
  C: 90,
};

export function daysSince(dateStr: string | null | undefined): number {
  if (!dateStr) return Infinity;
  const diffMs = Date.now() - new Date(dateStr).getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export interface DueItem {
  kode: string;
  kategori: CycleCountKategori;
  lastCheckedAt: string | null;
  umur: number;
  overdueBy: number;
}

export function computeDueList({
  products,
  kategoriMap,
  checkedRows,
  loc,
}: {
  products: Array<{ kode: string }> | null | undefined;
  kategoriMap: CycleCountKategoriMap | null | undefined;
  checkedRows: CycleCountCheckedRow[] | null | undefined;
  loc: string;
}): DueItem[] {
  const lastCheckedByKode: Record<string, string> = {};
  for (const r of checkedRows ?? []) {
    if (r.location !== loc) continue;
    lastCheckedByKode[r.kode] = r.checked_at;
  }
  return (products ?? [])
    .map((p) => {
      const kategori = kategoriMap?.[p.kode] ?? "C";
      const lastCheckedAt = lastCheckedByKode[p.kode] ?? null;
      const umur = daysSince(lastCheckedAt);
      const batas = CYCLE_COUNT_FREQUENCY_DAYS[kategori] ?? CYCLE_COUNT_FREQUENCY_DAYS.C;
      return {
        kode: p.kode,
        kategori,
        lastCheckedAt,
        umur,
        overdueBy: umur === Infinity ? Infinity : umur - batas,
      };
    })
    .filter((x) => x.overdueBy > 0)
    .sort((a, b) => {
      if (a.overdueBy === Infinity) return b.overdueBy === Infinity ? 0 : -1;
      if (b.overdueBy === Infinity) return 1;
      return b.overdueBy - a.overdueBy;
    });
}

export function blockingOver(
  over: OverItem[] | null | undefined,
  changed: ChangedMap | null | undefined,
  rows: StokWarnaRow[],
): OverItem[] {
  const delta: Record<string, number> = {};
  for (const [id, vals] of Object.entries(changed ?? {})) {
    const row = rows.find((r) => String(r.id) === String(id));
    if (!row) continue;
    const k = String(row.size).toLowerCase();
    for (const loc of ["gudang", "cideng", "tegalgubug", "ngorder"] as LocKey[]) {
      if (vals[loc] !== undefined) delta[k] = (delta[k] ?? 0) + (vals[loc]! - (row[loc] ?? 0));
    }
  }
  return (over ?? []).filter((o) => (delta[String(o.size).toLowerCase()] ?? 0) > 0);
}

export type CountFilter = "belum" | "beda" | "tempo" | "sudah" | "semua";

/** Due codes that weren't confirmed within their own schedule yet. */
export function stillDue(
  dueList: DueItem[],
  locCounted: Record<string, { at: string }>,
): Map<string, DueItem> {
  return new Map(
    dueList
      .filter((d) => daysSince(locCounted[d.kode]?.at) > CYCLE_COUNT_FREQUENCY_DAYS[d.kategori])
      .map((d) => [d.kode, d]),
  );
}

export function dueLabel(due: DueItem): string {
  const late = due.overdueBy === Infinity ? "belum pernah dihitung" : `telat ${due.overdueBy} hari`;
  return `Kategori ${due.kategori}, ${late}`;
}

export const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** Uncounted codes that should be on the shelf come first; codes at 0 come last. */
export function stockFirst<T extends { kode: string }>(
  products: T[],
  stockOf: (kode: string) => number,
): { withStock: T[]; empty: T[] } {
  return {
    withStock: products.filter((p) => stockOf(p.kode) > 0),
    empty: products.filter((p) => stockOf(p.kode) <= 0),
  };
}
