import { FOCUS } from "./constants";
import type { PrioritizedQuickActions, QuickActionItem } from "./schema";
import { RECENT_DAYS } from "./stockFacts";
import type { CodeFacts, LossItem, Market, StockPlan } from "./stockSchema";
import { fmtNumber, fmtRp } from "./utils";

const SHOWN_CODES = 3;
const MARKET_NAME: Record<Market, string> = { cideng: "Cideng", tegalgubug: "Tegalgubug" };

function codeList(texts: string[], shown = SHOWN_CODES): string {
  const rest = texts.length - shown;
  return [...texts.slice(0, shown), ...(rest > 0 ? [`dan ${rest} lagi`] : [])].join(", ");
}

export const leftText = (left: number) => (left > 0 ? `sisa ${fmtNumber(left)}` : "habis");
const soldText = (f: CodeFacts) => `laku ${fmtNumber(f.sold90)}, ${leftText(f.left)}`;
const lossText = (l: LossItem) => `jual ${fmtRp(l.price)}, modal ${fmtRp(l.cost)}`;

/** The plan as the rows of Tindakan Prioritas: goods that stand still come first. */
export function buildStockActions(plan: StockPlan): PrioritizedQuickActions {
  const tinggi: QuickActionItem[] = [];
  const sedang: QuickActionItem[] = [];
  const rendah: QuickActionItem[] = [];

  if (plan.toNgorder.length > 0) {
    tinggi.push({
      label: `${plan.toNgorder.length} kode numpuk di Gudang dan lakunya pelan, bawa ngorder.`,
      detail: `${codeList(plan.toNgorder.map((f) => `${f.kode} (sisa ${f.left})`))}.`,
      action: "Bawa ngorder",
      to: { page: "/stok/pasar", tab: "ngorder" },
    });
  }
  for (const { from, to, codes } of plan.toMove) {
    tinggi.push({
      label: `${codes.length} kode nggak laku di ${MARKET_NAME[from]}, coba pindahin ke ${MARKET_NAME[to]}.`,
      detail: `${codeList(codes.map((f) => `${f.kode} (${f.at[from]} pcs)`))}.`,
      action: "Bikin transfer",
      to: { page: "/stok/transfer", create: true },
    });
  }
  if (plan.toDiscount.length > 0) {
    tinggi.push({
      label: `${plan.toDiscount.length} kode udah ${RECENT_DAYS} hari lebih nggak laku, waktunya didiskon.`,
      detail: `${codeList(plan.toDiscount.map((f) => `${f.kode} (sisa ${f.left})`))}.`,
      action: "Lihat daftar",
      to: { section: "inventory", focus: FOCUS.deadStock },
    });
  }
  if (plan.atLoss.length > 0) {
    tinggi.push({
      label: `${plan.atLoss.length} kode kejual di bawah modal, cek harganya.`,
      detail: `${codeList(plan.atLoss.map((l) => `${l.kode} (${lossText(l)})`))}.`,
      action: "Lihat daftar",
      to: { section: "inventory", focus: FOCUS.atLoss },
    });
  }

  for (const { market, codes } of plan.toMarket) {
    const names = (untried: boolean) =>
      codes.filter((c) => c.isUntried === untried).map((c) => `${c.kode} (${c.pcs} pcs)`);
    const untried = names(true);
    const piled = names(false);
    sedang.push({
      label: `${codes.length} kode masih numpuk di Gudang, bawa ke ${MARKET_NAME[market]}.`,
      detail: [
        untried.length > 0 && `Belum pernah ke pasar: ${codeList(untried)}.`,
        piled.length > 0 && `Di sana tinggal dikit: ${codeList(piled)}.`,
      ]
        .filter(Boolean)
        .join(" "),
      action: "Siapin barang",
      to: { page: "/stok/pasar", tab: market },
    });
  }

  if (plan.toRemake.length > 0) {
    rendah.push({
      label: `${plan.toRemake.length} model laris udah mau habis, bisa dibikin lagi pakai bahan lain.`,
      detail: `${codeList(plan.toRemake.map((f) => `${f.kode} (${soldText(f)})`))}. Sisanya nggak usah didiskon.`,
      action: "Bikin rencana",
      to: { page: "/produksi/rencana", create: true },
    });
  }
  return { tinggi, sedang, rendah };
}

export interface ListRow {
  kode: string;
  value: string;
}

/** The same goods as lists of codes, for Persediaan. */
export function stockLists(facts: CodeFacts[], plan: StockPlan) {
  const mostLeft = (state: CodeFacts["state"]) =>
    facts.filter((f) => f.state === state).sort((a, b) => b.left - a.left);
  const row = (kode: string, value: string): ListRow => ({ kode, value });
  const idle = mostLeft("idle");
  return {
    longAgo: idle
      .filter((f) => f.idleDays !== null)
      .sort((a, b) => (b.idleDays ?? 0) - (a.idleDays ?? 0))
      .map((f) => row(f.kode, `${f.idleDays} hari, ${leftText(f.left)}`)),
    neverSold: idle.filter((f) => f.idleDays === null).map((f) => row(f.kode, leftText(f.left))),
    slow: mostLeft("slow").map((f) => row(f.kode, soldText(f))),
    nearlyGone: facts
      .filter((f) => f.state === "nearlyGone")
      .sort((a, b) => b.sold90 - a.sold90)
      .map((f) => row(f.kode, soldText(f))),
    toMarket: plan.toMarket.flatMap(({ market, codes }) =>
      codes.map((c) => row(c.kode, `${fmtNumber(c.pcs)} pcs ke ${MARKET_NAME[market]}`)),
    ),
    toRemake: plan.toRemake.map((f) => row(f.kode, soldText(f))),
    atLoss: plan.atLoss.map((l) => row(l.kode, lossText(l))),
  };
}
