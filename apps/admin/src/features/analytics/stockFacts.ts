import { aggregateKeepQtyByKode } from "@deera/shared/features/keep/utils";
import { daysAgo, isSlowPace, SALES_DAYS } from "../ngorder-pack/utils";
import type { CodeFacts, Market, StockSale, StockSources, StockState } from "./stockSchema";

export const MARKETS: Market[] = ["cideng", "tegalgubug"];
export const RECENT_DAYS = 30;
/** Younger codes had no fair chance to sell yet. */
export const NEW_DAYS = 45;
/** One round of market days. Until then a code may still wait in Gudang. */
export const FIRST_WEEK_DAYS = 7;
export const FEW_PIECES = 5;
const NEARLY_GONE_DAYS = 14;
const DAY_MS = 86_400_000;

export interface StockProduct {
  kode: string;
  hpp?: number | null;
  image?: string | null;
  warna?: string[] | null;
  created_at?: string | null;
  discontinued?: boolean;
}

const dayNumber = (date: string) =>
  Math.floor(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY_MS);

function addTo(map: Map<string, number>, kode: string, qty: number) {
  map.set(kode, (map.get(kode) ?? 0) + qty);
}

/** Pieces sold per code, returns taken off. */
function soldPieces(sales: StockSale[]): Map<string, number> {
  const sold = new Map<string, number>();
  for (const { type, items } of sales) {
    const sign = type === "retur" ? -1 : 1;
    for (const [kode, qty] of Object.entries(aggregateKeepQtyByKode(items))) {
      addTo(sold, kode, sign * qty);
    }
  }
  return sold;
}

function lastSaleDates(sales: StockSale[]): Map<string, string> {
  const last = new Map<string, string>();
  for (const { type, date, items } of sales) {
    if (type === "retur" || !date) continue;
    for (const { kode } of items ?? []) {
      if (kode && date > (last.get(kode) ?? "")) last.set(kode, date);
    }
  }
  return last;
}

function stateOf(f: Omit<CodeFacts, "state">, isUntried: boolean): StockState {
  if (f.left <= 0) return "gone";
  if (isUntried && f.age >= FIRST_WEEK_DAYS) return "untried";
  const together = f.left + f.onTrip;
  if (
    !isUntried &&
    (together <= FEW_PIECES || (f.perDay > 0 && together / f.perDay < NEARLY_GONE_DAYS))
  )
    return "nearlyGone";
  if (f.age < NEW_DAYS) return "new";
  if (f.idleDays === null || f.idleDays >= RECENT_DAYS) return "idle";
  if (isSlowPace(f.left, f.perDay * SALES_DAYS, f.sold30)) return "slow";
  return "moving";
}

/**
 * Where every code stands today, from the stock now and the sales of the last 90 days.
 * At a market only what lies and sells there counts. Gudang sends to all, so there every sale counts.
 * Codes marked sold out for good are left out, unless `withDiscontinued`.
 */
export function stockFacts(
  sources: StockSources,
  products: StockProduct[],
  {
    location = null,
    now = new Date(),
    withDiscontinued = false,
  }: { location?: string | null; now?: Date; withDiscontinued?: boolean } = {},
): CodeFacts[] {
  const market = MARKETS.find((m) => m === location) ?? null;
  const from90 = daysAgo(SALES_DAYS, now);
  const from30 = daysAgo(RECENT_DAYS, now);
  const today = dayNumber(daysAgo(0, now));

  const inScope = market ? sources.sales.filter((s) => s.location === market) : sources.sales;
  const in90 = sources.sales.filter((s) => (s.date ?? "") > from90);
  const sold90 = soldPieces(inScope.filter((s) => (s.date ?? "") > from90));
  const sold30 = soldPieces(inScope.filter((s) => (s.date ?? "") > from30));
  const soldAt = {
    cideng: soldPieces(in90.filter((s) => s.location === "cideng")),
    tegalgubug: soldPieces(in90.filter((s) => s.location === "tegalgubug")),
  };
  const lastSale = lastSaleDates(inScope);

  const at = { gudang: new Map(), cideng: new Map(), tegalgubug: new Map() } as Record<
    "gudang" | Market,
    Map<string, number>
  >;
  for (const r of sources.pack.allStock) {
    for (const place of ["gudang", ...MARKETS] as const) {
      addTo(at[place], r.kode, Math.max(0, r[place] ?? 0));
    }
  }
  const onTrip = new Map<string, number>();
  for (const r of sources.pack.carried) addTo(onTrip, r.kode, Math.max(0, r.ngorder ?? 0));
  const knowsMarkets = Object.keys(sources.notYetAt).length > 0;

  return products
    .filter((p) => withDiscontinued || !p.discontinued)
    .map(({ kode, created_at }) => {
      const stock = {
        gudang: at.gudang.get(kode) ?? 0,
        cideng: at.cideng.get(kode) ?? 0,
        tegalgubug: at.tegalgubug.get(kode) ?? 0,
      };
      const left = market
        ? stock[market]
        : location === "gudang"
          ? stock.gudang
          : stock.gudang + stock.cideng + stock.tegalgubug;
      const age = created_at
        ? Math.max(0, Math.floor((now.getTime() - Date.parse(created_at)) / DAY_MS))
        : SALES_DAYS;
      const last = lastSale.get(kode);
      const sold = Math.max(0, sold90.get(kode) ?? 0);
      const facts = {
        kode,
        left,
        at: stock,
        onTrip: location ? 0 : (onTrip.get(kode) ?? 0),
        age,
        sold90: sold,
        sold30: Math.max(0, sold30.get(kode) ?? 0),
        soldAt: {
          cideng: Math.max(0, soldAt.cideng.get(kode) ?? 0),
          tegalgubug: Math.max(0, soldAt.tegalgubug.get(kode) ?? 0),
        },
        perDay: sold / Math.max(1, Math.min(SALES_DAYS, age)),
        idleDays: last ? Math.max(0, today - dayNumber(last)) : null,
        notYetAt: MARKETS.filter((m) => sources.notYetAt[kode]?.includes(m)),
      };
      const isUntried =
        !market &&
        !last &&
        stock.cideng + stock.tegalgubug === 0 &&
        !onTrip.get(kode) &&
        (!knowsMarkets || facts.notYetAt.length === MARKETS.length);
      return { ...facts, state: stateOf(facts, isUntried) };
    });
}

export function countStates(facts: CodeFacts[]): Record<StockState, number> {
  const count = { gone: 0, untried: 0, nearlyGone: 0, new: 0, idle: 0, slow: 0, moving: 0 };
  for (const f of facts) count[f.state] += 1;
  return count;
}
