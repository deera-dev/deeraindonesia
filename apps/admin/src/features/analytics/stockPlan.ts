import type { StokWarnaRow as BookStockRow } from "../buku-potongan/schema";
import { freeRows, keptPieces, waitingPieces } from "../ngorder-pack/reserve";
import { DEFAULT_PACK, daysAgo, packCandidates } from "../ngorder-pack/utils";
import {
  FEW_PIECES,
  FIRST_WEEK_DAYS,
  MARKETS,
  RECENT_DAYS,
  type StockProduct,
  stockFacts,
} from "./stockFacts";
import type {
  CodeFacts,
  LossItem,
  Market,
  MarketItem,
  StockPlan,
  StockSources,
} from "./stockSchema";

const NO_COLOR = "_";
/** A best seller sold at least this much in 90 days, and is in the top quarter. */
const BEST_SELLER_MIN = 12;
const BEST_SELLER_SHARE = 0.25;

const otherMarket = (m: Market): Market => (m === "cideng" ? "tegalgubug" : "cideng");

const byLongestIdle = (a: CodeFacts, b: CodeFacts) =>
  (b.idleDays ?? Number.POSITIVE_INFINITY) - (a.idleDays ?? Number.POSITIVE_INFINITY) ||
  b.left - a.left;

function sumPieces(items: { kode?: string | null; qty: number }[]): Map<string, number> {
  const sum = new Map<string, number>();
  for (const { kode, qty } of items) if (kode) sum.set(kode, (sum.get(kode) ?? 0) + qty);
  return sum;
}

/**
 * Codes sold below cost in the last 30 days, the discount spread over the sale. Returns are left
 * out: they are stored without the discount, so they would make a code look worse than it sold.
 */
export function soldAtLoss(
  sources: StockSources,
  products: StockProduct[],
  hasStock: (kode: string) => boolean,
  now = new Date(),
): LossItem[] {
  const from = daysAgo(RECENT_DAYS, now);
  const costNow = new Map(products.map((p) => [p.kode, Number(p.hpp) || 0]));
  const total = new Map<string, { qty: number; paid: number; cost: number }>();
  for (const { date, type, discount, items } of sources.pack.sales) {
    if (type === "retur" || (date ?? "") <= from) continue;
    const lines = (items ?? []).map((item) => ({
      item,
      qty: keptPieces([item]).reduce((s, p) => s + p.qty, 0),
    }));
    const gross = lines.reduce((s, { item, qty }) => s + qty * (Number(item.harga) || 0), 0);
    const share = gross > 0 ? 1 - Math.min(1, (Number(discount) || 0) / gross) : 1;
    for (const { item, qty } of lines) {
      if (!item.kode || qty <= 0) continue;
      const t = total.get(item.kode) ?? { qty: 0, paid: 0, cost: 0 };
      t.qty += qty;
      t.paid += qty * (Number(item.harga) || 0) * share;
      t.cost += qty * (Number(item.hpp) || 0);
      total.set(item.kode, t);
    }
  }
  return [...total]
    .map(([kode, t]) => ({
      kode,
      qty: t.qty,
      price: Math.round(t.paid / t.qty),
      // The HPP may have been corrected since that sale.
      cost: Math.round(costNow.get(kode) || t.cost / t.qty),
    }))
    .filter((l) => l.price < l.cost && hasStock(l.kode))
    .sort((a, b) => (b.cost - b.price) * b.qty - (a.cost - a.price) * a.qty);
}

/** Same question as the Persiapan Pasar list: is a color below the market's target? */
function hasRoom(
  rows: BookStockRow[],
  market: Market,
  target: number,
  waiting: Map<string, number>,
): boolean {
  return rows.some((r) => {
    const place = `${r.kode}__${r.size}__${r.warna}`;
    const there = r[market] + (waiting.get(place) ?? 0);
    const total = r.gudang + r.cideng + r.tegalgubug;
    return !!r.warna && r.warna !== NO_COLOR && r.gudang > 0 && there < Math.min(target, total);
  });
}

function bestMarket(f: CodeFacts): Market {
  const { cideng, tegalgubug } = f.soldAt;
  if (cideng !== tegalgubug) return cideng > tegalgubug ? "cideng" : "tegalgubug";
  return f.notYetAt[0] ?? "cideng";
}

/** The fewest pieces a code must have sold to count as a best seller. */
function bestSellerLine(facts: CodeFacts[]): number {
  const sold = facts
    .map((f) => f.sold90)
    .filter((n) => n > 0)
    .sort((a, b) => b - a);
  const last = sold[Math.max(0, Math.ceil(sold.length * BEST_SELLER_SHARE) - 1)] ?? 0;
  return Math.max(BEST_SELLER_MIN, last);
}

/** What can be done with the goods that exist. A code is never cut again, so nothing here says so. */
export function stockPlan(
  sources: StockSources,
  products: StockProduct[],
  targets: Record<Market, number>,
  now = new Date(),
): StockPlan {
  const { pack } = sources;
  const active = products.filter((p) => !p.discontinued);
  const all = stockFacts(sources, products, { now, withDiscontinued: true });
  const activeKodes = new Set(active.map((p) => p.kode));
  const facts = all.filter((f) => activeKodes.has(f.kode));
  const byKode = new Map(facts.map((f) => [f.kode, f]));

  const atLoss = soldAtLoss(sources, products, (k) => (byKode.get(k)?.left ?? 0) > 0, now);

  const toNgorder = packCandidates(pack, active, DEFAULT_PACK, now.getTime())
    .filter((c) => c.isAuto)
    .flatMap((c) => byKode.get(c.kode) ?? []);
  const used = new Set(toNgorder.map((f) => f.kode));

  const leaving = (m: Market) =>
    sumPieces(pack.pending.filter((t) => t.from_location === m).flatMap((t) => t.items ?? []));
  const justArrived = (m: Market) =>
    sumPieces(sources.arrived.filter((t) => t.to_location === m).flatMap((t) => t.items ?? []));
  const toMove = MARKETS.map((from) => {
    const to = otherMarket(from);
    const skip = new Set([...leaving(from).keys(), ...justArrived(from).keys()]);
    const codes = facts
      .filter(
        (f) =>
          !used.has(f.kode) &&
          !skip.has(f.kode) &&
          (f.state === "idle" || f.state === "slow" || f.state === "moving") &&
          f.at[from] > FEW_PIECES &&
          f.soldAt[from] === 0 &&
          (f.soldAt[to] > 0 || f.notYetAt.includes(to)),
      )
      .sort((a, b) => b.at[from] - a.at[from]);
    for (const f of codes) used.add(f.kode);
    return { from, to, codes };
  }).filter((m) => m.codes.length > 0);

  const toDiscount = facts
    .filter((f) => f.state === "idle" && !used.has(f.kode))
    .sort(byLongestIdle);
  for (const f of toDiscount) used.add(f.kode);

  const free = sumPieces(
    freeRows(pack.gudang, [...keptPieces(pack.kept), ...waitingPieces(pack.pending)]).map((r) => ({
      kode: r.kode,
      qty: r.gudang,
    })),
  );
  const rowsOf = new Map<string, BookStockRow[]>();
  for (const r of pack.allStock) rowsOf.set(r.kode, [...(rowsOf.get(r.kode) ?? []), r]);
  const waitingAt = (m: Market) => {
    const waiting = new Map<string, number>();
    for (const t of pack.pending.filter((p) => p.to_location === m)) {
      for (const i of t.items ?? []) {
        const place = `${i.kode}__${i.size}__${i.warna}`;
        waiting.set(place, (waiting.get(place) ?? 0) + i.qty);
      }
    }
    return waiting;
  };
  const toMarket = MARKETS.map((market) => {
    const waiting = waitingAt(market);
    const codes: MarketItem[] = facts
      .filter((f) => {
        const pcs = free.get(f.kode) ?? 0;
        const isPiled = f.state !== "nearlyGone" && f.age >= FIRST_WEEK_DAYS && pcs >= f.left / 2;
        return (
          !used.has(f.kode) &&
          pcs > FEW_PIECES &&
          (f.state === "untried" || isPiled) &&
          bestMarket(f) === market &&
          hasRoom(rowsOf.get(f.kode) ?? [], market, targets[market], waiting)
        );
      })
      .map((f) => ({
        kode: f.kode,
        pcs: free.get(f.kode) ?? 0,
        isUntried: f.state === "untried",
      }))
      .sort((a, b) => Number(b.isUntried) - Number(a.isUntried) || b.pcs - a.pcs);
    return { market, codes };
  }).filter((m) => m.codes.length > 0);

  const line = bestSellerLine(all);
  const planned = new Set(
    sources.plans.filter((p) => p.status !== "rejected").map((p) => p.repeat_dari_kode),
  );
  const isLoss = new Set(soldAtLoss(sources, products, () => true, now).map((l) => l.kode));
  const toRemake = all
    .filter(
      (f) =>
        (f.state === "gone" || f.state === "nearlyGone") &&
        f.left + f.onTrip <= f.sold90 / 2 &&
        f.sold90 >= line &&
        !planned.has(f.kode) &&
        !isLoss.has(f.kode),
    )
    .sort((a, b) => b.sold90 - a.sold90);

  return { toNgorder, toMove, toDiscount, atLoss, toMarket, toRemake };
}
