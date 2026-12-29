import { formatHarga } from "@deera/shared/lib/constants";
import { useState } from "react";
import { useProductPriceHistory } from "../hooks";
import type { ProductPriceChange } from "../schema";
import { fmtWaktu } from "../utils";

const rp = (v: number | null | undefined): string =>
  v == null ? "kosong" : `Rp ${formatHarga(v)}`;

function PriceLine({ c }: { c: ProductPriceChange }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
      <span className="font-semibold text-aurum-text-muted">{c.label}</span>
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
  if (loading) return <p className="font-body text-sm text-aurum-text-muted">Memuat...</p>;
  if (history.length === 0)
    return <p className="font-body text-sm text-aurum-text-muted">Harga belum pernah berubah.</p>;
  const rows = all ? history : history.slice(0, limit);
  return (
    <div className="space-y-3 font-body" data-testid="price-history">
      {rows.map((h) => (
        <div key={h.changed_at} className="border-l-2 border-aurum-border pl-3 space-y-1">
          <p className="text-sm text-aurum-text-muted">
            {fmtWaktu(h.changed_at)},{" "}
            <span className="text-aurum-text">{h.user_name || "tanpa nama"}</span>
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
          className="min-h-11 text-sm font-bold underline underline-offset-4 text-aurum-text"
        >
          {all ? "Tampilkan lebih sedikit" : `Tampilkan semua (${history.length})`}
        </button>
      )}
    </div>
  );
}
