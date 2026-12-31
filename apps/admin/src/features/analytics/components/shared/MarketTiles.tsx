import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { changeText, money } from "../../../../shared/components/charts/format";
import type { MarketSummaryRow } from "../../schema";
import { fmtNumber } from "../../utils";

/** A market keeps its colour wherever it stands, also when another one sells more. */
const LOOK: Record<string, string> = {
  cideng: "bg-aurum-sky text-aurum-on-tile",
  tegalgubug: "bg-aurum-peach text-aurum-on-tile",
};

const SMALLEST = 24;

/** Boxes as wide as each market's share of the sales, on a phone the biggest one on top. */
export default function MarketTiles({
  markets,
  before = {},
  unknownAt = () => 0,
  openMarket = null,
  onOpen,
  onSurface = false,
}: {
  markets: MarketSummaryRow[];
  before?: Record<string, MarketSummaryRow>;
  /** Pieces sold without an HPP, whose profit isn't known. */
  unknownAt?: (location: string) => number;
  openMarket?: string | null;
  /** Makes every box a button. */
  onOpen?: (location: string | null) => void;
  /** Inside a sheet, where a plain box would not stand out. */
  onSurface?: boolean;
}) {
  const other = `${onSurface ? "bg-aurum-surface-raised" : "bg-aurum-surface"} text-aurum-text`;
  const rows = markets
    .map((m) => ({ ...m, sold: Number(m.revenue) || 0 }))
    .sort((a, b) => b.sold - a.sold);
  const total = rows.reduce((s, m) => s + Math.max(0, m.sold), 0);
  const active = rows.filter((m) => m.sold !== 0 || (Number(m.qty) || 0) !== 0);
  const quiet = rows.filter((m) => !active.includes(m));

  if (active.length === 0) {
    return (
      <p className="rounded-[22px] bg-aurum-surface px-4 py-6 text-center text-sm text-aurum-text-muted">
        Belum ada yang laku di rentang tanggal ini.
      </p>
    );
  }

  return (
    <div className="font-body">
      <div className="grid grid-cols-2 gap-2 lg:flex">
        {active.map((m, i) => {
          const share = total > 0 ? (Math.max(0, m.sold) / total) * 100 : 0;
          const profit = Number(m.profit) || 0;
          const unknown = unknownAt(m.location);
          const isProfitKnown = unknown < Math.max(1, Number(m.qty) || 0);
          const change = changeText(m.sold, before[m.location]?.revenue);
          const isWide = i === 0 || (i === active.length - 1 && active.length % 2 === 0);
          const isOpen = openMarket === m.location;
          const className = `min-w-0 rounded-[22px] p-4 text-left ${LOOK[m.location] ?? other} ${isWide ? "col-span-2" : ""} ${isOpen ? "outline outline-[3px] outline-offset-2 outline-aurum-text" : ""}`;
          const style = { flex: `${Math.max(SMALLEST, share)} 1 0%` };
          const content = (
            <>
              <span className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-bold">
                <span>{getMarketLabel(m.location)}</span>
                {active.length > 1 && share > 0 && (
                  <span>{share < 1 ? "<1" : Math.round(share)}%</span>
                )}
              </span>
              <span
                className={`mt-1 block font-extrabold leading-[1.05] tracking-tight tabular-nums break-words ${isWide ? "text-[34px]" : "text-[26px]"} lg:text-[34px]`}
              >
                {money(m.sold)}
              </span>
              <span className="mt-1.5 block text-sm font-semibold">
                {isProfitKnown && `${profit < 0 ? "rugi" : "untung"} ${money(Math.abs(profit))}, `}
                {fmtNumber(m.qty)} pcs
              </span>
              {unknown > 0 && (
                <span className="block text-sm font-semibold">
                  {isProfitKnown
                    ? `${fmtNumber(unknown)} pcs belum ada HPP-nya`
                    : "untungnya belum ketahuan, HPP kosong"}
                </span>
              )}
              {change && <span className="block text-sm font-semibold">{change}</span>}
              {onOpen && (
                <span className="mt-2 block text-sm font-bold underline underline-offset-4">
                  {isOpen ? "Tutup rincian" : "Lihat rincian"}
                </span>
              )}
            </>
          );
          return onOpen ? (
            <button
              key={m.location}
              type="button"
              aria-expanded={isOpen}
              onClick={() => onOpen(isOpen ? null : m.location)}
              className={className}
              style={style}
            >
              {content}
            </button>
          ) : (
            <div key={m.location} className={className} style={style}>
              {content}
            </div>
          );
        })}
      </div>
      {quiet.length > 0 && (
        <p className="mt-2 text-sm text-aurum-text-muted">
          {quiet.map((m) => getMarketLabel(m.location)).join(" dan ")} nggak ada penjualan.
        </p>
      )}
    </div>
  );
}
