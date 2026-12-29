import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { historyName } from "@deera/shared/lib/productHistory";
import { useState } from "react";
import { formatSaleLocationBreakdown } from "../../../shared/lib/salesUtils";
import type { RiwayatItem } from "../schema";
import { formatRp, formatTime, getMeta } from "../utils";
import { HistoryDetail, SaleDetail } from "./RiwayatDetail";

export default function RiwayatCard({ item }: { item: RiwayatItem }) {
  const [open, setOpen] = useState(false);
  const meta = getMeta(item.action);
  const locBreakdown = item._type === "sale" ? formatSaleLocationBreakdown(item) : null;

  return (
    <div className="rounded-[22px] bg-aurum-surface font-body">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-start gap-3 px-4 py-3 text-left"
      >
        <span
          className={`flex-shrink-0 mt-0.5 px-2 py-0.5 rounded-full text-[13px] font-bold border ${meta.badgeCls}`}
        >
          {meta.label}
        </span>

        <div className="flex-1 min-w-0">
          <p className="text-base font-bold text-aurum-text leading-snug break-words">
            {item._type === "sale"
              ? item.buyer_name || "Tanpa nama"
              : historyName(item) || item.kode || "–"}
          </p>
          <p className="flex flex-wrap gap-x-2 text-sm text-aurum-text-muted mt-0.5">
            {item._type === "sale" && item.buyer_hp && (
              <span className="whitespace-nowrap">{item.buyer_hp}</span>
            )}
            {item.user_name && <span className="whitespace-nowrap">{item.user_name}</span>}
            <span className="whitespace-nowrap">{formatTime(item.changed_at)}</span>
            {item._type === "sale" && item.location && (
              <span className="whitespace-nowrap">{getMarketLabel(item.location)}</span>
            )}
            {locBreakdown && (
              <span className="whitespace-nowrap text-aurum-accent">{locBreakdown}</span>
            )}
          </p>
        </div>

        {item._type === "sale" && (
          <span
            className={`flex-shrink-0 text-base font-extrabold tabular-nums ${item.action === "retur" ? "text-aurum-danger" : "text-aurum-accent"}`}
          >
            {item.action === "retur" ? "–" : "+"}
            {formatRp(item.total)}
          </span>
        )}

        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`flex-shrink-0 w-4 h-4 text-aurum-text-muted/70 transition-transform mt-0.5 ${open ? "rotate-180" : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-aurum-border text-sm text-aurum-text space-y-2">
          {item._type === "sale" ? <SaleDetail item={item} /> : <HistoryDetail item={item} />}
        </div>
      )}
    </div>
  );
}
