import { getStokWarna } from "../../../shared/lib/salesUtils";
import type { PosLocation, PosProduct } from "../../../shared/types";

export default function EditAddItemWarnaPicker({
  product,
  size,
  location,
  selected,
  onSetQty,
  onSelectAll,
  onReset,
}: {
  product: PosProduct;
  size: string;
  location: PosLocation;
  selected: Record<string, number>;
  onSetQty: (warna: string, qty: number) => void;
  onSelectAll: () => void;
  onReset: () => void;
}) {
  const totalDipilih = Object.values(selected).reduce((s, q) => s + q, 0);
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onSelectAll}
          className="flex-1 py-2 bg-aurum-accent-soft border border-aurum-accent/40 text-xs tracking-[0.06em] uppercase text-aurum-accent hover:bg-aurum-accent hover:text-white hover:border-aurum-accent transition font-semibold"
        >
          Seri Penuh ({product.warna?.length} warna)
        </button>
        <button
          type="button"
          onClick={onReset}
          className="px-3 py-2 border border-aurum-border text-xs text-aurum-text hover:border-aurum-danger hover:text-aurum-danger transition"
        >
          Reset
        </button>
      </div>
      <div className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
        {(product.warna ?? []).map((w) => {
          const stok = getStokWarna(product, size, w, location);
          const qty = selected[w] ?? 0;
          const isSelected = qty > 0;
          const outOfStock = stok === 0;
          function toggle() {
            if (outOfStock) return;
            onSetQty(w, isSelected ? 0 : 1);
          }
          return (
            <div
              key={w}
              className={`border transition ${outOfStock ? "border-aurum-border bg-aurum-bg opacity-50" : isSelected ? "border-aurum-accent bg-aurum-accent-soft" : "border-aurum-border bg-aurum-surface"}`}
            >
              <div className="flex items-center px-2.5 py-1.5 gap-2">
                <button
                  type="button"
                  onClick={toggle}
                  disabled={outOfStock}
                  className="flex items-center gap-2 flex-1 text-left min-w-0 disabled:cursor-not-allowed"
                >
                  <div
                    className={`w-5 h-5 border-2 flex items-center justify-center flex-shrink-0 transition ${isSelected ? "border-aurum-accent bg-aurum-accent" : "border-aurum-text-muted/70"}`}
                  >
                    {isSelected && (
                      <span className="text-white text-xs font-bold leading-none">✓</span>
                    )}
                  </div>
                  <div className="min-w-0 flex items-baseline gap-1.5">
                    <span
                      className={`text-sm transition ${isSelected ? "text-aurum-text font-semibold" : "text-aurum-text"}`}
                    >
                      {w}
                    </span>
                    <span
                      className={`text-xs ${outOfStock ? "text-aurum-danger font-semibold" : "text-aurum-text-muted"}`}
                    >
                      {outOfStock ? "habis" : `${stok} pcs`}
                    </span>
                  </div>
                </button>
                {isSelected && !outOfStock && (
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => onSetQty(w, Math.max(0, qty - 1))}
                      className="w-7 h-7 border border-aurum-border text-sm text-aurum-text hover:border-aurum-danger hover:text-aurum-danger transition flex items-center justify-center"
                      aria-label={`Kurangi ${w}`}
                    >
                      −
                    </button>
                    <span className="text-sm font-bold text-aurum-text w-6 text-center">{qty}</span>
                    <button
                      type="button"
                      onClick={() => onSetQty(w, Math.min(stok, qty + 1))}
                      disabled={qty >= stok}
                      className="w-7 h-7 border border-aurum-border text-sm text-aurum-text hover:border-aurum-accent hover:text-aurum-accent transition flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed"
                      aria-label={`Tambah ${w}`}
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-aurum-text-muted">
        {totalDipilih > 0 ? `${totalDipilih} pcs dipilih` : "Pilih minimal satu warna"}
      </p>
    </div>
  );
}
