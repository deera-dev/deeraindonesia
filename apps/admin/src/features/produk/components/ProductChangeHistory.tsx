import { formatHarga } from "@deera/shared/lib/constants";
import { useState } from "react";
import { useProductPriceHistory } from "../hooks";
import type { ProductPriceChange } from "../schema";
import { fmtWaktu } from "../utils";

const rp = (v: number | null | undefined): string => (v == null ? "—" : `Rp ${formatHarga(v)}`);

function PriceLine({ c }: { c: ProductPriceChange }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
      <span className="text-[11px] uppercase tracking-wide text-aurum-text-muted">{c.label}</span>
      <span className="text-aurum-danger line-through">{rp(c.from)}</span>
      <span className="text-aurum-text-muted">→</span>
      <span className="text-aurum-success font-semibold">{rp(c.to)}</span>
    </div>
  );
}

export interface ProductChangeHistoryProps {
  kode: string;
  limit?: number;
}

export default function ProductChangeHistory({ kode, limit = 6 }: ProductChangeHistoryProps) {
  const { history, loading } = useProductPriceHistory(kode);
  const [all, setAll] = useState(false);
  if (loading || history.length === 0) return null;
  const rows = all ? history : history.slice(0, limit);
  return (
    <div className="space-y-3" data-testid="price-history">
      {rows.map((h) => (
        <div key={h.changed_at} className="border-l-2 border-aurum-border pl-3 space-y-1">
          <p className="text-xs text-aurum-text-muted">
            {fmtWaktu(h.changed_at)} ·{" "}
            <span className="text-aurum-text uppercase">{h.user_name || "—"}</span>
          </p>
          {h.changes.map((c, i) => (
            <PriceLine key={i} c={c} />
          ))}
        </div>
      ))}
      {history.length > limit && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="text-xs text-aurum-accent"
        >
          {all ? "Tampilkan lebih sedikit" : `Tampilkan semua (${history.length})`}
        </button>
      )}
    </div>
  );
}
