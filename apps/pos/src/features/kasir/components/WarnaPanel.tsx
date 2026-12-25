import { Button, Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel, LOCATIONS } from "@deera/shared/lib/marketDay";
import { getEffectiveStokWarna, getStokAllLocations } from "../../../shared/lib/salesUtils";
import type { PosLocation } from "../../../shared/types";
import type { LocationQtyMap, WarnaPanelState } from "../schema";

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

export default function WarnaPanel({
  warnaPanel,
  selectedWarna,
  location,
  gabungan = false,
  selectedBreakdown = {},
  onClose,
  onConfirm,
  onSelectAll,
  onReset,
  onSetWarna,
  onSetWarnaLoc,
}: {
  warnaPanel: WarnaPanelState | null;
  selectedWarna: Record<string, number>;
  location: PosLocation;
  gabungan?: boolean;
  selectedBreakdown?: Record<string, LocationQtyMap>;
  onClose: () => void;
  onConfirm: (opts?: { lanjut?: boolean }) => void;
  onSelectAll: () => void;
  onReset: () => void;
  onSetWarna: (warna: string, qty: number) => void;
  onSetWarnaLoc: (warna: string, location: PosLocation, qty: number) => void;
}) {
  useBackButtonClose(!!warnaPanel, onClose);

  if (!warnaPanel) return null;
  const { product, variant } = warnaPanel;
  const locLabel = getMarketLabel(location);

  const totalDipilih = Object.values(selectedWarna).reduce((s, q) => s + q, 0);
  const totalRp = totalDipilih * variant.harga;

  return (
    <Modal
      open
      title={`${product.kode} · ${variant.size}`}
      onClose={onClose}
      footer={
        <div className="w-full space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-aurum-text">{totalDipilih} pcs dipilih</span>
            <span className="text-xl font-bold text-aurum-text leading-none">
              {totalDipilih > 0 ? `Rp ${formatHarga(totalRp)}` : "—"}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => onConfirm({ lanjut: true })}
              disabled={totalDipilih === 0}
            >
              Lanjut Pilih Produk
            </Button>
            <Button
              size="lg"
              className="w-full"
              onClick={() => onConfirm()}
              disabled={totalDipilih === 0}
            >
              Tambah ke Keranjang
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3 font-body">
        <p className="text-sm text-aurum-text-muted">
          <strong className="text-aurum-text">Rp {formatHarga(variant.harga)}</strong> · {locLabel}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onSelectAll}>
            Seri Penuh ({product.warna?.length} warna)
          </Button>
          <Button variant="ghost" onClick={onReset}>
            Reset
          </Button>
        </div>

        <div className="space-y-2">
          {(product.warna ?? []).map((w) => {
            const qty = selectedWarna[w] ?? 0;
            const isSelected = qty > 0;
            const stokByLoc = gabungan ? getStokAllLocations(product, variant.size, w) : null;
            const stok = gabungan
              ? LOCATIONS.reduce((s, l) => s + (stokByLoc?.[l] ?? 0), 0)
              : getEffectiveStokWarna(product, variant.size, w, location, selectedWarna);
            const outOfStock = stok === 0;
            const bd: LocationQtyMap = selectedBreakdown[w] ?? {};

            function toggleWarna() {
              if (outOfStock) return;
              if (!gabungan) {
                onSetWarna(w, isSelected ? 0 : 1);
                return;
              }
              if (isSelected) {
                LOCATIONS.forEach((l) => onSetWarnaLoc(w, l, 0));
                return;
              }
              const primaryStok = stokByLoc?.[location] ?? 0;
              const targetLoc =
                primaryStok > 0 ? location : LOCATIONS.find((l) => (stokByLoc?.[l] ?? 0) > 0);
              if (targetLoc) onSetWarnaLoc(w, targetLoc, 1);
            }

            return (
              <div
                key={w}
                className={`rounded-xl border transition ${
                  outOfStock
                    ? "border-aurum-border bg-aurum-bg opacity-50"
                    : isSelected
                      ? "border-aurum-accent bg-aurum-accent-soft"
                      : "border-aurum-border bg-aurum-surface"
                }`}
              >
                <div className="flex items-center px-3 py-2 gap-2">
                  <button
                    onClick={toggleWarna}
                    disabled={outOfStock}
                    className="flex items-center gap-2.5 flex-1 text-left min-w-0 disabled:cursor-not-allowed"
                  >
                    <div
                      className={`w-6 h-6 border-2 flex items-center justify-center flex-shrink-0 transition ${
                        isSelected
                          ? "border-aurum-accent bg-aurum-accent"
                          : "border-aurum-text-muted/70"
                      }`}
                    >
                      {isSelected && (
                        <span className="text-white text-sm font-bold leading-none">✓</span>
                      )}
                    </div>
                    <div className="min-w-0 flex items-baseline gap-2">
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

                  {!gabungan && isSelected && !outOfStock && (
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        onClick={() => onSetWarna(w, Math.max(0, qty - 1))}
                        className="w-9 h-9 border border-aurum-border text-xl text-aurum-text hover:border-aurum-danger hover:text-aurum-danger transition flex items-center justify-center"
                        aria-label="Kurangi"
                      >
                        −
                      </button>
                      <span className="text-base font-bold text-aurum-text w-7 text-center">
                        {qty}
                      </span>
                      <button
                        onClick={() => onSetWarna(w, Math.min(stok, qty + 1))}
                        disabled={qty >= stok}
                        className="w-9 h-9 border border-aurum-border text-xl text-aurum-text hover:border-aurum-accent hover:text-aurum-accent transition flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed"
                        aria-label="Tambah"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>

                {gabungan && isSelected && !outOfStock && (
                  <div className="grid grid-cols-3 gap-2 px-3 pb-2.5">
                    {LOCATIONS.map((loc) => {
                      const locStok = stokByLoc?.[loc] ?? 0;
                      const locQty = bd[loc] ?? 0;
                      return (
                        <div key={loc} className="flex flex-col items-center gap-1">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wide ${LOC_TEXT_CLASS[loc]}`}
                          >
                            {LOC_SHORT[loc]} · {locStok} pcs
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => onSetWarnaLoc(w, loc, Math.max(0, locQty - 1))}
                              className="w-7 h-7 border border-aurum-border text-sm text-aurum-text hover:border-aurum-danger hover:text-aurum-danger transition flex items-center justify-center"
                              aria-label={`Kurangi ${LOC_SHORT[loc]}`}
                            >
                              −
                            </button>
                            <span className="text-sm font-bold text-aurum-text w-5 text-center">
                              {locQty}
                            </span>
                            <button
                              onClick={() => onSetWarnaLoc(w, loc, Math.min(locStok, locQty + 1))}
                              disabled={locQty >= locStok}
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
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
