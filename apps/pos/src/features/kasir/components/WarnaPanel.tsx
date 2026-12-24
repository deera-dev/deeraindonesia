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
    <div className="fixed inset-0 z-50 flex flex-col justify-end md:items-center md:justify-center">
      <div className="absolute inset-0 bg-black/55" onClick={onClose} />

      <div className="relative bg-aurum-surface w-full md:w-[460px] md:max-h-[90vh] overflow-y-auto border-t-2 md:border-2 border-aurum-border shadow-2xl">
        <div className="px-4 py-3 border-b-2 border-aurum-border flex items-center justify-between sticky top-0 bg-aurum-surface z-10">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <p className="text-lg text-aurum-accent leading-none font-display">{product.kode}</p>
              <p className="text-sm text-aurum-text">
                {variant.size} · <strong>Rp {formatHarga(variant.harga)}</strong>
              </p>
            </div>
            <p className="text-xs text-aurum-text-muted mt-0.5">
              HPP {formatHarga(product.hpp)} · {locLabel}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center text-aurum-text-muted hover:text-aurum-text text-2xl leading-none flex-shrink-0 ml-2"
            aria-label="Tutup"
          >
            ×
          </button>
        </div>

        <div className="px-4 pt-3 pb-2 flex gap-2">
          <button
            onClick={onSelectAll}
            className="flex-1 py-2.5 bg-aurum-accent-soft border-2 border-aurum-accent/40 text-sm tracking-[0.08em] uppercase text-aurum-accent hover:bg-aurum-accent hover:text-white hover:border-aurum-accent transition font-semibold"
          >
            Seri Penuh ({product.warna?.length} warna)
          </button>
          <button
            onClick={onReset}
            className="px-4 py-2.5 border-2 border-aurum-border text-sm text-aurum-text hover:border-aurum-danger hover:text-aurum-danger transition"
          >
            Reset
          </button>
        </div>

        <div className="px-4 pb-2 space-y-1.5">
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
                className={`border transition ${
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

        <div className="px-4 pb-4 pt-3 border-t-2 border-aurum-border mt-1 sticky bottom-0 bg-aurum-surface">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm text-aurum-text">{totalDipilih} warna dipilih</span>
            <span className="text-xl font-bold text-aurum-text leading-none">
              {totalDipilih > 0 ? `Rp ${formatHarga(totalRp)}` : "—"}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => onConfirm({ lanjut: true })}
              disabled={totalDipilih === 0}
              className="w-full py-3.5 border-2 border-aurum-accent text-aurum-accent text-sm tracking-[0.15em] uppercase hover:bg-aurum-accent hover:text-aurum-on-accent transition disabled:opacity-40 disabled:cursor-not-allowed font-semibold"
            >
              Lanjut Pilih Produk
            </button>
            <button
              onClick={() => onConfirm()}
              disabled={totalDipilih === 0}
              className="w-full py-4 bg-aurum-accent text-aurum-on-accent text-base tracking-[0.2em] uppercase hover:bg-aurum-accent-hover transition disabled:opacity-40 disabled:cursor-not-allowed font-semibold"
            >
              Tambah ke Pesanan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
