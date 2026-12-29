import type { StokLocation, StokWarnaRow } from "@deera/shared/features/stok/schema";
import type { TransferItem } from "@deera/shared/features/transfers/schema";

/** Chosen pieces per `kode__size__warna`. "_" means no color chosen. */
export type SelectedMap = Record<string, number>;
type Loc = StokLocation | "";

const NO_COLOR = "_";

export const itemKey = (item: Pick<TransferItem, "kode" | "size" | "warna">) =>
  `${item.kode}__${item.size}__${item.warna ?? ""}`;

const stockAt = (row: StokWarnaRow, loc: Loc) => (loc ? (row[loc] ?? 0) : 0);

export function selectedFromItems(items: TransferItem[] | null | undefined): SelectedMap {
  return Object.fromEntries((items ?? []).map((i) => [itemKey(i), i.qty]));
}

/** Copies items into a new transfer, never more than the stock there now. */
export function seedFromStock(
  items: TransferItem[],
  stock: StokWarnaRow[],
  loc: Loc,
): { selected: SelectedMap; dropped: number } {
  const selected: SelectedMap = {};
  const taken = new Map<string, number>();
  let dropped = 0;
  // Colors first, so uncolored pieces only get what the colors leave.
  const ordered = [...items].sort((a, b) => Number(!!a.aggregate) - Number(!!b.aggregate));
  for (const item of ordered) {
    const sizeId = `${item.kode}::${item.size}`;
    const rows = stock.filter((r) => r.kode === item.kode && r.size === item.size);
    const usable = item.aggregate
      ? rows
      : rows.filter((r) => (r.warna ?? "") === (item.warna ?? "")).slice(0, 1);
    const sum = (list: StokWarnaRow[]) => list.reduce((s, r) => s + stockAt(r, loc), 0);
    const already = taken.get(sizeId) ?? 0;
    const qty = Math.min(item.qty, sum(usable), sum(rows) - already);
    if (qty > 0) {
      selected[itemKey(item)] = qty;
      taken.set(sizeId, already + qty);
    } else dropped += 1;
  }
  return { selected, dropped };
}

/** Per code and size with several stock rows: what can go without naming a color. */
export function uncoloredRows(
  stock: StokWarnaRow[],
  loc: Loc,
  selected: SelectedMap,
): StokWarnaRow[] {
  const groups = new Map<string, StokWarnaRow[]>();
  for (const row of stock) {
    const k = `${row.kode}::${row.size}`;
    groups.set(k, [...(groups.get(k) ?? []), row]);
  }
  return [...groups].flatMap(([id, rows]) => {
    if (rows.length < 2) return [];
    const total = rows.reduce((s, r) => s + stockAt(r, loc), 0);
    const inColors = rows
      .filter((r) => r.warna !== NO_COLOR)
      .reduce((s, r) => s + (selected[itemKey(r)] ?? 0), 0);
    const { kode, size } = rows[0]!;
    const row = {
      id,
      kode,
      size,
      warna: NO_COLOR,
      gudang: 0,
      cideng: 0,
      tegalgubug: 0,
      ngorder: 0,
    };
    return [loc ? { ...row, [loc]: Math.max(0, total - inColors) } : row];
  });
}

/** The saved items, in stock order. Chosen pieces without a stock row are left out. */
export function buildTransferItems(
  stock: StokWarnaRow[],
  uncolored: StokWarnaRow[],
  selected: SelectedMap,
): TransferItem[] {
  const byKey = new Map<string, StokWarnaRow>();
  for (const row of [...stock, ...uncolored]) {
    if (!byKey.has(itemKey(row))) byKey.set(itemKey(row), row);
  }
  return [...byKey].flatMap(([key, row]) => {
    const qty = selected[key] ?? 0;
    if (qty <= 0) return [];
    const item = { kode: row.kode, size: row.size, warna: row.warna ?? null, qty };
    return [row.warna === NO_COLOR ? { ...item, aggregate: true } : item];
  });
}

export function withQty(selected: SelectedMap, key: string, qty: number, max: number): SelectedMap {
  const next = { ...selected };
  if (qty <= 0) delete next[key];
  else next[key] = Math.min(qty, max);
  return next;
}

export function withoutKode(selected: SelectedMap, kode: string): SelectedMap {
  return Object.fromEntries(Object.entries(selected).filter(([k]) => !k.startsWith(`${kode}__`)));
}

export interface ColorLine {
  key: string;
  warna: string;
  stok: number;
  /** The most this line can hold next to what the rest of the size already takes. */
  available: number;
  qty: number;
}

export interface SizeLine {
  kode: string;
  size: string;
  stok: number;
  colors: ColorLine[];
  /** Pieces that go without a color. Null when a color has to be named. */
  uncolored: ColorLine | null;
  pcs: number;
  /** Complete series chosen, and the pieces beyond them. */
  seri: number;
  lebih: number;
  seriMax: number;
  seriLeft: number;
  canAdd: boolean;
}

const least = (values: number[]) => (values.length > 0 ? Math.min(...values) : 0);

export function sizeLine(
  rows: StokWarnaRow[],
  uncoloredRow: StokWarnaRow | undefined,
  loc: Loc,
  selected: SelectedMap,
): SizeLine {
  const { kode, size } = rows[0]!;
  const line = (row: StokWarnaRow): ColorLine => {
    const stok = stockAt(row, loc);
    const qty = selected[itemKey(row)] ?? 0;
    return { key: itemKey(row), warna: row.warna ?? "", stok, available: stok, qty };
  };
  const plain = uncoloredRow ?? rows.find((r) => r.warna === NO_COLOR);
  const uncolored = plain ? line(plain) : null;
  const chosen = rows.filter((r) => r.warna !== NO_COLOR).map(line);
  const pcs = chosen.reduce((s, c) => s + c.qty, uncolored?.qty ?? 0);
  const stok = rows.reduce((s, r) => s + stockAt(r, loc), 0);
  const free = stok - pcs;
  const colors = chosen
    .map((c) => ({ ...c, available: Math.max(0, Math.min(c.stok, c.qty + free)) }))
    .sort((a, b) => a.warna.localeCompare(b.warna));
  const seri = least(colors.map((c) => c.qty));
  return {
    kode,
    size,
    stok,
    colors,
    uncolored,
    pcs,
    seri,
    lebih: pcs - seri * colors.length,
    seriMax: least(colors.map((c) => c.stok)),
    seriLeft: Math.max(
      0,
      Math.min(least(colors.map((c) => c.stok - c.qty)), Math.floor(free / (colors.length || 1))),
    ),
    canAdd:
      colors.length > 0
        ? colors.some((c) => c.qty < c.available)
        : !!uncolored && uncolored.qty < uncolored.available,
  };
}

/** One more complete series, or the same selection when a color runs short. */
export function addSeri(selected: SelectedMap, line: SizeLine): SelectedMap {
  if (line.seriLeft === 0) return selected;
  return { ...selected, ...Object.fromEntries(line.colors.map((c) => [c.key, c.qty + 1])) };
}

export function removeSeri(selected: SelectedMap, line: SizeLine): SelectedMap {
  if (line.seri === 0) return selected;
  return line.colors.reduce((s, c) => withQty(s, c.key, c.qty - 1, c.qty), selected);
}

export interface KodeLines {
  kode: string;
  sizes: SizeLine[];
}

export interface OverStock {
  kode: string;
  size: string;
  /** Null when the whole size is above its stock. */
  warna: string | null;
  qty: number;
  stok: number;
}

export function overStock(lines: KodeLines[]): OverStock[] {
  return lines
    .flatMap((k) => k.sizes)
    .flatMap(({ kode, size, stok, pcs, colors }): OverStock[] => {
      const over = colors
        .filter((c) => c.qty > c.stok)
        .map((c) => ({ kode, size, warna: c.warna, qty: c.qty, stok: c.stok }));
      if (over.length > 0) return over;
      return pcs > stok ? [{ kode, size, warna: null, qty: pcs, stok }] : [];
    });
}

export function kodeLines({
  stock,
  uncolored,
  loc,
  selected,
  search,
  order,
}: {
  stock: StokWarnaRow[];
  uncolored: StokWarnaRow[];
  loc: Loc;
  selected: SelectedMap;
  search: string;
  order: Map<string, number>;
}): KodeLines[] {
  const q = search.trim().toLowerCase();
  const has = (text: string | null | undefined) => (text ?? "").toLowerCase().includes(q);
  const plainByKey = new Map(uncolored.map((r) => [itemKey(r), r]));
  const groups = new Map<string, Map<string, StokWarnaRow[]>>();
  for (const row of stock) {
    const sizes = groups.get(row.kode) ?? new Map<string, StokWarnaRow[]>();
    sizes.set(row.size, [...(sizes.get(row.size) ?? []), row]);
    groups.set(row.kode, sizes);
  }
  return [...groups]
    .map(([kode, sizes]) => ({
      kode,
      sizes: [...sizes]
        .filter(([size, rows]) => !q || has(kode) || has(size) || rows.some((r) => has(r.warna)))
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([size, rows]) =>
          sizeLine(rows, plainByKey.get(itemKey({ kode, size, warna: NO_COLOR })), loc, selected),
        ),
    }))
    .filter((k) => k.sizes.length > 0)
    .sort((a, b) => {
      const ia = order.get(a.kode) ?? Infinity;
      const ib = order.get(b.kode) ?? Infinity;
      return ia !== ib ? ia - ib : a.kode.localeCompare(b.kode);
    });
}
