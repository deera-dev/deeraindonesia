/** One size and color of a code, as `get_finishing_stock` gives it. */
export interface StockRow {
  size: string;
  warna: string;
  cut: number;
  /** Sold or sent. */
  out: number;
  gudang: number;
  /** Stock in all other places. */
  other: number;
  /** Rejected pieces recorded before. */
  reject: number;
  /** Cut pieces that went into Gudang when their batch was saved. */
  recorded: number;
}

export interface FinishingStock {
  /** Pcs finished in all weeks, by everyone. */
  finished: number;
  /** Pcs in the finishing entry that is open now. */
  here: number;
  /** When the code was last counted: after this entry, or before it but after an earlier finishing. */
  counted: "after" | "before" | null;
  rows: StockRow[];
  stamp: string;
}

/** Why cut pieces were not finished. */
export type ShortReason = "reject" | "later";

/** What the person chose for one code. */
export interface StockChoice {
  reason: ShortReason;
  /** Missing pcs per row, see rowKey. */
  short: Record<string, number>;
  /** After a newer stock count: go by finishing anyway, or leave the counted stock. */
  basis: "finishing" | "count" | null;
}

export type StockStatus = "ready" | "same" | "later" | "pick" | "counted" | "blocked";

export interface StockPlan {
  status: StockStatus;
  /** Only for "blocked". */
  problem: string;
  cut: number;
  finished: number;
  out: number;
  /** Pcs that should be left, in all places. */
  left: number;
  other: number;
  /** In stock now, in all places. */
  inStock: number;
  /** Cut but not finished. */
  missing: number;
  /** Of those, not put to a color yet; below 0 when too many were. */
  unpicked: number;
  /** New Gudang numbers, only for the rows that change. */
  changes: { size: string; warna: string; from: number; to: number }[];
  /** Pcs too many in other places, which can't be taken off here. */
  surplusElsewhere: number;
}

/** A small shortage of a code with one color can only be that color. */
const SURE_SHORTAGE = 3;

export const rowKey = (r: { size: string; warna: string }) => `${r.size}__${r.warna}`;

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const shortSum = (c: StockChoice) => sum(Object.values(c.short));

export function firstChoice(stock: FinishingStock): StockChoice {
  const cut = stock.rows.filter((r) => r.cut > 0);
  const missing = sum(cut.map((r) => r.cut)) - stock.finished;
  const known = cut.filter((r) => r.reject > 0).map((r) => [rowKey(r), r.reject] as const);
  const only = cut.length === 1 && missing > 0 && missing <= SURE_SHORTAGE ? cut[0] : undefined;
  return {
    reason: "reject",
    short: only ? { [rowKey(only)]: missing } : missing > 0 ? Object.fromEntries(known) : {},
    basis: null,
  };
}

/** Missing pcs per row for each reason: rejects known from before stay rejects when the rest comes later. */
export function shortages(stock: FinishingStock, choice: StockChoice) {
  const before = Object.fromEntries(
    stock.rows.filter((r) => r.cut > 0 && r.reject > 0).map((r) => [rowKey(r), r.reject]),
  );
  return choice.reason === "reject"
    ? { reject: choice.short, later: {} as Record<string, number> }
    : { reject: before as Record<string, number>, later: choice.short };
}

/** Pcs that still have to be put to a color for the chosen reason. */
function missingFor(stock: FinishingStock, choice: StockChoice, missing: number) {
  return choice.reason === "reject"
    ? missing
    : missing - sum(Object.values(shortages(stock, choice).reject));
}

/**
 * Finished pieces are the ones that exist (DECISIONS.md §1). Per color: cut, minus what is missing,
 * minus what went out. The code as a whole always ends up at finished minus out.
 */
function nextGudang(stock: FinishingStock, choice: StockChoice) {
  const { reject, later } = shortages(stock, choice);
  let oversold = 0;
  let elsewhere = 0;
  const next = stock.rows.map((row) => {
    const key = rowKey(row);
    const want = row.cut - (reject[key] ?? 0) - (later[key] ?? 0) - row.out;
    oversold += Math.max(0, -want);
    const gudang = Math.max(0, want) - row.other;
    elsewhere += Math.max(0, -gudang);
    return { row, to: Math.max(0, gudang) };
  });
  // More of a color went out, or lies at a market, than there ever was: those were pieces of another
  // color. They come off a color that would be added first, since its record is off already.
  const take = (pcs: number, room: (n: (typeof next)[number]) => number) => {
    let rest = pcs;
    for (const n of [...next].sort((a, b) => room(b) - room(a))) {
      const part = Math.min(rest, Math.max(0, room(n)));
      n.to -= part;
      rest -= part;
    }
    return rest;
  };
  const added = (n: (typeof next)[number]) => n.to - n.row.gudang;
  take(take(oversold, added), (n) => n.to);
  const surplusElsewhere = take(elsewhere, added);
  return { next, surplusElsewhere };
}

export function planStock(stock: FinishingStock, choice: StockChoice): StockPlan {
  const cut = sum(stock.rows.map((r) => r.cut));
  const out = sum(stock.rows.map((r) => r.out));
  const other = sum(stock.rows.map((r) => r.other));
  const inStock = other + sum(stock.rows.map((r) => r.gudang));
  const { finished } = stock;
  const missing = cut - finished;
  const left = finished - out;
  const unpicked = missing > 0 ? missingFor(stock, choice, missing) - shortSum(choice) : 0;
  const plan = (status: StockStatus, extra: Partial<StockPlan> = {}): StockPlan => ({
    status,
    problem: "",
    cut,
    finished,
    out,
    left: Math.max(0, left),
    other,
    inStock,
    missing: Math.max(0, missing),
    unpicked,
    changes: [],
    surplusElsewhere: 0,
    ...extra,
  });
  const blocked = (problem: string) => plan("blocked", { problem });

  if (cut === 0) {
    return blocked("Tidak ada di catatan produksi, jadi stoknya tidak diubah.");
  }
  if (missing < 0) {
    return blocked(
      `Finishing ${finished} pcs, lebih banyak dari produksi ${cut} pcs. Cek angka finishing-nya di semua minggu.`,
    );
  }
  if (left < 0) {
    return blocked(
      `Yang terjual atau dikirim ${out} pcs, lebih banyak dari finishing ${finished} pcs. Mungkin ada finishing yang belum dicatat.`,
    );
  }
  // Pieces that are in Gudang since their batch was saved can stay there until they are finished.
  if (missing > 0 && choice.reason === "later" && stock.rows.some((r) => r.recorded > 0)) {
    return plan("later", { unpicked: 0 });
  }
  if (unpicked !== 0) return plan("pick");

  const { next, surplusElsewhere } = nextGudang(stock, choice);
  const changes = next
    .filter((n) => n.to !== n.row.gudang)
    .map(({ row, to }) => ({ size: row.size, warna: row.warna, from: row.gudang, to }));
  const extra = { changes, surplusElsewhere };
  if (changes.length === 0) return plan("same", extra);
  // A count that agreed with the finishing of that moment says nothing against this week's pieces.
  const agreed = stock.counted === "before" && inStock + out === finished - stock.here;
  if (stock.counted && !agreed) {
    if (!choice.basis) return plan("counted", extra);
    if (choice.basis === "count") return plan("same", { surplusElsewhere });
  }
  return plan("ready", extra);
}

export interface SettleCode {
  kode: string;
  stamp: string;
  reject: { size: string; warna: string; qty: number }[];
  later: { size: string; warna: string; qty: number }[];
  gudang: { size: string; warna: string; qty: number }[];
}

/** One code as `settle_finishing_stock` takes it. */
export function toSettle(
  kode: string,
  stock: FinishingStock,
  choice: StockChoice,
  plan: StockPlan,
): SettleCode {
  const { reject, later } = shortages(stock, choice);
  const list = (pcs: Record<string, number>) =>
    stock.rows
      .map((r) => ({ size: r.size, warna: r.warna, qty: pcs[rowKey(r)] ?? 0 }))
      .filter((r) => r.qty > 0);
  return {
    kode,
    stamp: stock.stamp,
    reject: plan.missing > 0 ? list(reject) : [],
    later: list(later),
    gudang: plan.changes.map((c) => ({ size: c.size, warna: c.warna, qty: c.to })),
  };
}
