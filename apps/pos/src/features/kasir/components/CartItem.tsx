import { formatHarga } from "@deera/shared/lib/constants";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { effectiveQty } from "../../../shared/lib/salesUtils";
import type { StokBreakdown } from "../../../shared/types";
import type { CartItem as CartItemData } from "../schema";
import PriceEditor from "./PriceEditor";

const LABELS = LOCATION_LABELS as Record<string, string | undefined>;

function formatBreakdown(breakdown: StokBreakdown[] | null | undefined): string | null {
  if (!Array.isArray(breakdown)) return null;
  const active = breakdown.filter((b) => b.qty > 0);
  if (active.length <= 1) return null;
  return active.map((b) => `${LABELS[b.location] ?? b.location} ${b.qty}`).join(" · ");
}

export default function CartItem({
  item,
  isEditingPrice,
  onEditPrice,
  onSavePrice,
  onCancelPrice,
  onUpdateQty,
  onRemove,
  onEditWarna,
}: {
  item: CartItemData;
  isEditingPrice: boolean;
  onEditPrice: () => void;
  onSavePrice: (harga: number) => void;
  onCancelPrice: () => void;
  onUpdateQty: (delta: number) => void;
  onRemove: () => void;
  onEditWarna?: () => void;
}) {
  const qty = effectiveQty(item);

  return (
    <div className="p-4 bg-aurum-bg border border-aurum-border">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold text-aurum-text leading-tight">
            {item.kode} <span className="text-aurum-text">— {item.size}</span>
          </p>

          {!isEditingPrice ? (
            <button
              onClick={onEditPrice}
              className="flex items-center gap-1.5 mt-1 group"
              title="Tap untuk ubah harga"
            >
              <span className="text-base text-aurum-accent font-semibold border-b border-dashed border-aurum-accent/50 group-hover:border-aurum-accent transition">
                Rp {formatHarga(item.harga)}
              </span>
              <span className="text-xs text-aurum-text-muted/70 group-hover:text-aurum-accent transition">
                ✎ ubah
              </span>
            </button>
          ) : (
            <PriceEditor harga={item.harga} onSave={onSavePrice} onCancel={onCancelPrice} />
          )}
        </div>

        <button
          onClick={onRemove}
          className="w-11 h-11 border-2 border-aurum-border flex items-center justify-center text-aurum-text-muted/70 hover:border-aurum-danger hover:text-aurum-danger transition text-2xl leading-none flex-shrink-0"
          aria-label="Hapus item"
        >
          ×
        </button>
      </div>

      {item.warna ? (
        <div className="space-y-1.5 mb-3">
          {item.warna.map((w, i) => {
            const bdLabel = formatBreakdown(w.breakdown);
            return (
              <div key={i}>
                <div className="flex justify-between text-sm">
                  <span className="text-aurum-text">
                    {w.nama} ×{w.qty}
                  </span>
                  <span className="text-aurum-text font-medium">
                    Rp {formatHarga(w.qty * item.harga)}
                  </span>
                </div>
                {bdLabel && <p className="text-xs text-aurum-text-muted/70 mt-0.5">{bdLabel}</p>}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mb-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => onUpdateQty(-1)}
              className="w-12 h-12 border-2 border-aurum-border text-2xl text-aurum-text hover:border-aurum-danger hover:text-aurum-danger transition flex items-center justify-center"
              aria-label="Kurangi"
            >
              −
            </button>
            <span className="text-xl font-bold text-aurum-text w-8 text-center">{item.qty}</span>
            <button
              onClick={() => onUpdateQty(+1)}
              className="w-12 h-12 border-2 border-aurum-border text-2xl text-aurum-text hover:border-aurum-accent hover:text-aurum-accent transition flex items-center justify-center"
              aria-label="Tambah"
            >
              +
            </button>
          </div>
          {formatBreakdown(item.breakdown) && (
            <p className="text-xs text-aurum-text-muted/70 mt-1.5">
              {formatBreakdown(item.breakdown)}
            </p>
          )}
        </div>
      )}

      <div className="flex items-center justify-between pt-2.5 border-t border-aurum-border">
        <span className="text-sm text-aurum-text">
          {qty} pcs ·{" "}
          <strong className="text-aurum-text">Rp {formatHarga(qty * item.harga)}</strong>
        </span>
        {item.warna && (
          <button
            onClick={onEditWarna}
            className="text-sm text-aurum-accent hover:text-aurum-accent transition uppercase tracking-[0.08em] py-1 px-2"
          >
            Ubah Warna
          </button>
        )}
      </div>
    </div>
  );
}
