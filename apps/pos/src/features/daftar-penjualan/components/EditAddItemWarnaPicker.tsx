import { Button, NumberStepper } from "@deera/shared/components/aurum";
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
    <div className="space-y-1">
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={onSelectAll}>
          Seri Penuh ({product.warna?.length} warna)
        </Button>
        <Button variant="ghost" onClick={onReset}>
          Reset
        </Button>
      </div>
      <div className="max-h-72 overflow-y-auto space-y-1">
        {(product.warna ?? []).map((w) => {
          const stok = getStokWarna(product, size, w, location);
          const qty = selected[w] ?? 0;
          const outOfStock = stok === 0;
          return (
            <div
              key={w}
              className={`flex items-center gap-2 pl-3 rounded-2xl ${qty > 0 ? "bg-aurum-accent-soft" : ""} ${outOfStock ? "opacity-60" : ""}`}
            >
              <button
                type="button"
                aria-pressed={qty > 0}
                onClick={() => onSetQty(w, qty > 0 ? 0 : 1)}
                disabled={outOfStock}
                className="flex-1 min-w-0 min-h-12 flex items-baseline gap-2 py-3 text-left disabled:cursor-not-allowed"
              >
                <span className="min-w-0 break-words text-base font-bold text-aurum-text">{w}</span>
                <span
                  className={`shrink-0 text-sm font-semibold ${outOfStock ? "text-aurum-danger" : "text-aurum-text-muted"}`}
                >
                  {outOfStock ? "habis" : `${stok} pcs`}
                </span>
              </button>
              {!outOfStock && (
                <NumberStepper
                  label={w}
                  value={qty}
                  max={stok}
                  offersAll
                  onChange={(n) => onSetQty(w, n ?? 0)}
                />
              )}
            </div>
          );
        })}
      </div>
      <p className="text-sm font-semibold text-aurum-text-muted">
        {totalDipilih > 0 ? `${totalDipilih} pcs dipilih` : "Pilih minimal satu warna"}
      </p>
    </div>
  );
}
