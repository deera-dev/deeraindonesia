import { LOCATIONS } from "@deera/shared/lib/marketDay";
import type { PosLocation, StokBreakdown } from "../../../shared/types";

const LOC_TEXT_CLASS: Record<string, string | undefined> = {
  gudang: "text-aurum-accent",
  cideng: "text-violet-500 dark:text-violet-400",
  tegalgubug: "text-rose-500 dark:text-rose-400",
};
const LOC_SHORT: Record<string, string | undefined> = {
  gudang: "GD",
  cideng: "CD",
  tegalgubug: "TG",
};

export default function LocationQtyRow({
  breakdown,
  maxByLoc,
  onChange,
}: {
  breakdown: StokBreakdown[];
  maxByLoc: Record<string, number | undefined>;
  onChange: (location: PosLocation, qty: number) => void;
}) {
  const qtyAtLoc = (loc: string) => breakdown.find((b) => b.location === loc)?.qty ?? 0;
  return (
    <div className="grid grid-cols-3 gap-2">
      {LOCATIONS.map((loc) => {
        const max = maxByLoc[loc] ?? 0;
        const qty = qtyAtLoc(loc);
        return (
          <div key={loc} className="flex flex-col items-center gap-1">
            <span
              className={`text-[10px] font-bold uppercase tracking-wide ${LOC_TEXT_CLASS[loc]}`}
            >
              {LOC_SHORT[loc]} · {max} pcs
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onChange(loc, Math.max(0, qty - 1))}
                disabled={qty <= 0}
                className="w-7 h-7 border border-aurum-border text-sm text-aurum-text hover:border-aurum-danger hover:text-aurum-danger transition flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label={`Kurangi ${LOC_SHORT[loc]}`}
              >
                −
              </button>
              <span className="text-sm font-bold text-aurum-text w-5 text-center">{qty}</span>
              <button
                type="button"
                onClick={() => onChange(loc, Math.min(max, qty + 1))}
                disabled={qty >= max}
                className="w-7 h-7 border border-aurum-border text-sm text-aurum-text hover:border-aurum-accent hover:text-aurum-accent transition flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label={`Tambah ${LOC_SHORT[loc]}`}
              >
                +
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
