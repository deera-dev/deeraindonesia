import type { KeepItem } from "@deera/shared/features/keep/utils";
import type { Transfer } from "@deera/shared/features/transfers/schema";
import type { PackSources } from "../ngorder-pack/schema";
import type { Sampel } from "../produksi-sampel/schema";

export type Market = "cideng" | "tegalgubug";

export interface StockSale {
  date?: string | null;
  type?: string | null;
  location?: string | null;
  items?: KeepItem[] | null;
}

export interface StockSources {
  /** Stock per place, waiting transfers, kept pieces, and 90 days of sales with their prices. */
  pack: PackSources;
  /** Every sale and return ever made, with the market. */
  sales: StockSale[];
  /** Markets a code has never been to. */
  notYetAt: Record<string, string[]>;
  /** Transfers of the last 30 days that did arrive. */
  arrived: Transfer[];
  plans: Pick<Sampel, "status" | "repeat_dari_kode">[];
}

/** Every code with stock is in exactly one state besides `gone`. */
export type StockState = "gone" | "untried" | "nearlyGone" | "new" | "idle" | "slow" | "moving";

export interface CodeFacts {
  kode: string;
  /** Pieces that can be sold at the asked place, or at all places. */
  left: number;
  at: Record<"gudang" | Market, number>;
  /** Pieces out on a trip. */
  onTrip: number;
  age: number;
  sold90: number;
  sold30: number;
  soldAt: Record<Market, number>;
  perDay: number;
  /** Days since the last sale, null when it never sold. */
  idleDays: number | null;
  notYetAt: Market[];
  state: StockState;
}

export interface LossItem {
  kode: string;
  price: number;
  cost: number;
  qty: number;
}

export interface MarketItem {
  kode: string;
  pcs: number;
  isUntried: boolean;
}

export interface StockPlan {
  /** Slow in Gudang: the list the Ngorder page picks from. */
  toNgorder: CodeFacts[];
  /** Does not sell where it lies, may sell at the other market. */
  toMove: { from: Market; to: Market; codes: CodeFacts[] }[];
  toDiscount: CodeFacts[];
  atLoss: LossItem[];
  /** Waits in Gudang while the market still has room for it. */
  toMarket: { market: Market; codes: MarketItem[] }[];
  /** Best sellers that are gone or nearly gone. */
  toRemake: CodeFacts[];
}
