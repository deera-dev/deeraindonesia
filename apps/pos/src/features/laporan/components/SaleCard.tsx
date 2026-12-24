import { formatHarga } from "@deera/shared/lib/constants";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import type { LocalSale } from "../../../lib/db";
import {
  effectiveQty,
  formatSaleLocationBreakdown,
  formatTime,
  itemProfit,
} from "../../../shared/lib/salesUtils";
import type { SaleCardActions, SaleView } from "../schema";

const LABELS = LOCATION_LABELS as Record<string, string | undefined>;

export default function SaleCard({
  sale,
  view,
  onDetail,
  onBuyerClick,
  onStruk,
  onRetur,
  onDelete,
  onEdit,
  onFotoCantik,
  onSuratJalan,
}: SaleCardActions & { sale: LocalSale; view?: SaleView | null }) {
  const isRetur = sale.type === "retur";
  const shown: SaleView = view ?? sale;
  const locLabel = LABELS[sale.location] ?? sale.location ?? "—";
  const profit = (shown.items ?? []).reduce((s, item) => s + itemProfit(item), 0);
  const locBreakdown = formatSaleLocationBreakdown(sale);

  const accentColor = isRetur
    ? "bg-orange-400"
    : sale.status === "pending"
      ? "bg-aurum-warning"
      : sale.status === "error"
        ? "bg-aurum-danger"
        : "bg-aurum-accent";

  return (
    <div className="bg-aurum-surface border border-aurum-border overflow-hidden flex">
      <div className={`w-1 flex-shrink-0 ${accentColor}`} />

      <div className="flex-1 min-w-0">
        <div
          role="button"
          tabIndex={0}
          onClick={() => onDetail(sale)}
          onKeyDown={(e) => e.key === "Enter" && onDetail(sale)}
          className="w-full text-left px-4 py-3.5 flex items-start justify-between gap-3 active:bg-aurum-surface-raised transition cursor-pointer"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-xs text-aurum-text-muted tracking-wide">
                {formatTime(sale.created_at)}
              </p>
              {isRetur && (
                <span className="text-xs text-orange-600 bg-orange-50 border border-orange-200 px-1.5 py-0.5 font-semibold">
                  RETUR
                </span>
              )}
              {(sale.edit_history ?? []).length > 0 && (
                <span className="text-xs text-blue-500 font-medium">✎</span>
              )}
              {sale.status === "pending" && (
                <span className="text-xs text-aurum-warning font-medium">· belum sync</span>
              )}
              {sale.status === "error" && (
                <span className="text-xs text-aurum-danger font-medium">· gagal sync</span>
              )}
            </div>

            {sale.buyer_name ? (
              onBuyerClick ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onBuyerClick(sale);
                  }}
                  title="Lihat riwayat pembelian"
                  className="text-base text-aurum-text font-semibold mt-1 leading-tight hover:text-aurum-accent hover:underline transition"
                >
                  {sale.buyer_name.toUpperCase()}
                </button>
              ) : (
                <p className="text-base text-aurum-text font-semibold mt-1 leading-tight">
                  {sale.buyer_name.toUpperCase()}
                </p>
              )
            ) : null}
            <p className="text-xs text-aurum-text-muted mt-0.5">
              {sale.created_by_name ? `${sale.created_by_name.toUpperCase()} · ` : ""}
              {locLabel}
            </p>
            {locBreakdown && <p className="text-xs text-aurum-accent mt-0.5">{locBreakdown}</p>}
          </div>

          <div className="text-right flex-shrink-0">
            <p
              className={`font-body text-xl leading-tight ${isRetur ? "text-orange-500" : "text-aurum-accent"}`}
            >
              Rp {formatHarga(shown.total)}
            </p>
            {!isRetur && profit > 0 && (
              <p className="text-xs text-aurum-success mt-0.5">+{formatHarga(profit)}</p>
            )}
          </div>
        </div>

        <div className="border-t border-aurum-border px-4 py-2.5 space-y-1.5">
          {(shown.items ?? []).map((item, idx) => {
            const qty = effectiveQty(item);
            return (
              <div key={idx}>
                <div className="flex justify-between items-baseline gap-2">
                  <span className="text-sm text-aurum-text min-w-0 truncate">
                    {item.kode?.toUpperCase()} <span className="text-aurum-text-muted">·</span>{" "}
                    {item.size?.toUpperCase()} ×{qty}
                  </span>
                  <span className="text-sm text-aurum-text font-medium flex-shrink-0">
                    Rp {formatHarga((item.harga as number) * qty)}
                  </span>
                </div>
                {Array.isArray(item.warna) && item.warna.length > 0 && (
                  <p className="text-xs text-aurum-text-muted mt-0.5 pl-2">
                    {item.warna.map((w) => `${(w.nama ?? "").toUpperCase()} ×${w.qty}`).join(" · ")}
                  </p>
                )}
              </div>
            );
          })}
          {shown.retur_info && (
            <p className="text-xs text-orange-600 pt-0.5">
              Sudah diretur {shown.retur_info.pcs} pcs · Rp {formatHarga(shown.retur_info.total)}{" "}
              (sudah dipotong dari total)
            </p>
          )}
        </div>

        <div className="border-t border-aurum-border px-4 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <button
            onClick={() => onStruk(sale)}
            className="text-xs text-aurum-text-muted hover:text-aurum-accent transition font-medium tracking-wide uppercase flex items-center gap-1"
          >
            Lihat Struk
          </button>
          {!isRetur && (
            <>
              <span className="text-aurum-border">|</span>
              <button
                onClick={() => onEdit?.(sale)}
                className="text-xs text-aurum-text-muted hover:text-blue-500 transition font-medium tracking-wide uppercase flex items-center gap-1"
              >
                Edit
              </button>
              <span className="text-aurum-border">|</span>
              <button
                onClick={() => onRetur(sale)}
                className="text-xs text-aurum-text-muted hover:text-orange-500 transition font-medium tracking-wide uppercase flex items-center gap-1"
              >
                Retur
              </button>
              {onFotoCantik && (
                <>
                  <span className="text-aurum-border">|</span>
                  <button
                    onClick={() => onFotoCantik(sale)}
                    className="text-xs text-aurum-text-muted hover:text-aurum-accent transition font-medium tracking-wide uppercase flex items-center gap-1"
                  >
                    Share Foto
                  </button>
                </>
              )}
              {onSuratJalan && (
                <>
                  <span className="text-aurum-border">|</span>
                  <button
                    onClick={() => onSuratJalan(sale)}
                    className="text-xs text-aurum-text-muted hover:text-aurum-accent transition font-medium tracking-wide uppercase flex items-center gap-1"
                  >
                    Surat Jalan
                  </button>
                </>
              )}
            </>
          )}
          <button
            onClick={() => onDelete(sale)}
            className="ml-auto text-sm text-aurum-text-muted/70 hover:text-aurum-danger transition"
            title="Hapus transaksi"
          >
            🗑
          </button>
        </div>
      </div>
    </div>
  );
}
