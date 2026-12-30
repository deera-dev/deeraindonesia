import { Button, StickyActions } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import type { LocalPelanggan, LocalSale } from "../../../lib/db";
import type { CartItem as CartItemData, DiskonMode, ExchangeInput } from "../schema";
import { hargaQuick } from "../suggest";
import BuyerInput from "./BuyerInput";
import CartItem from "./CartItem";
import DiskonInput from "./DiskonInput";
import { TotalAmount, totalLabel } from "./TotalAmount";

export default function CartPanel({
  cart,
  subtotal,
  diskon,
  total,
  totalItems,
  editingPrice,
  buyerName,
  pelangganId,
  onBuyerNameChange,
  onBuyerSelect,
  showDiskon,
  diskonInput,
  diskonMode,
  onToggleDiskon,
  onRemoveDiskon,
  onDiskonInputChange,
  onDiskonModeChange,
  onSetEditingPrice,
  onSavePrice,
  onUpdateQty,
  onRemoveItem,
  onEditWarnaItem,
  onReset,
  onClose,
  saving,
  onBayar,
  onKeep,
  savingKeep,
  keepLabel = "Keep",
  bayarLabel = "Bayar",
  exchange,
  warnaTotalOf,
  stokOf,
  hargaDaftarOf,
  recentSales = [],
}: {
  cart: CartItemData[];
  subtotal: number;
  diskon: number;
  total: number;
  totalItems: number;
  editingPrice: string | null;
  buyerName: string;
  buyerHp?: string;
  pelangganId?: string | null;
  onBuyerNameChange: (value: string) => void;
  onBuyerSelect: (pelanggan: LocalPelanggan) => void;
  showDiskon: boolean;
  diskonInput: string;
  diskonMode: DiskonMode;
  onToggleDiskon: () => void;
  onRemoveDiskon: () => void;
  onDiskonInputChange: (value: string) => void;
  onDiskonModeChange: (mode: DiskonMode) => void;
  onSetEditingPrice: (key: string | null) => void;
  onSavePrice: (key: string, harga: number) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onEditWarnaItem: (item: CartItemData) => void;
  onReset: () => void;
  onClose: () => void;
  saving: boolean;
  onBayar: () => void;
  onKeep?: (() => void) | null;
  savingKeep?: boolean;
  keepLabel?: string;
  bayarLabel?: string;
  exchange?: ExchangeInput | null;
  /** Number of colors of a product still on sale; undefined when it's gone. */
  warnaTotalOf: (item: CartItemData) => number | undefined;
  stokOf: (item: CartItemData) => number | undefined;
  hargaDaftarOf?: (item: CartItemData) => number | undefined;
  recentSales?: LocalSale[];
}) {
  const kodeCount = new Set(cart.map((i) => i.kode)).size;
  const roomy = "flex-wrap [&>:first-child]:basis-full [&>button]:flex-1";

  return (
    <div className="flex flex-col h-full bg-aurum-bg">
      <div className="flex items-center gap-1 px-3 md:pl-4 min-h-[52px] flex-shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tambah barang"
          className="md:hidden -ml-1 w-11 h-11 flex items-center justify-center rounded-full text-aurum-text hover:bg-aurum-surface"
        >
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <div className="flex-1 min-w-0 font-body">
          <h2 className="text-lg font-extrabold leading-tight text-aurum-text">Keranjang</h2>
          {cart.length > 0 && (
            <p className="text-sm font-semibold leading-tight tabular-nums text-aurum-text-muted">
              {kodeCount} kode, {totalItems} pcs
            </p>
          )}
        </div>
        {cart.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            aria-label="Kosongkan keranjang"
            className="!text-aurum-danger"
          >
            Kosongkan
          </Button>
        )}
      </div>

      <div className="px-3 pb-2 space-y-2 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <BuyerInput
              value={buyerName}
              onChange={onBuyerNameChange}
              onSelect={onBuyerSelect}
              disabled={saving}
              recentSales={recentSales}
              menuBelow
            />
          </div>
          {!showDiskon && (
            <Button variant="outline" size="sm" className="shrink-0" onClick={onToggleDiskon}>
              Diskon
            </Button>
          )}
        </div>
        {showDiskon && (
          <DiskonInput
            diskonInput={diskonInput}
            diskonMode={diskonMode}
            total={subtotal - (exchange?.total ?? 0)}
            onInputChange={onDiskonInputChange}
            onModeChange={onDiskonModeChange}
            onRemove={onRemoveDiskon}
          />
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
        {cart.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center font-body text-aurum-text-muted">
            <ShoppingBag className="w-8 h-8 mb-3" aria-hidden="true" />
            <p className="text-base font-bold text-aurum-text">Keranjang masih kosong</p>
            <p className="text-sm mt-1">Ketuk + Seri di daftar produk buat nambah.</p>
          </div>
        )}
        {cart.map((item) => {
          const warnaTotal = warnaTotalOf(item);
          return (
            <CartItem
              key={item.key}
              item={item}
              warnaTotal={warnaTotal}
              stok={stokOf(item)}
              isEditingPrice={editingPrice === item.key}
              hargaQuick={
                editingPrice === item.key
                  ? hargaQuick(item, {
                      sales: recentSales,
                      buyerName,
                      pelangganId,
                      hargaDaftar: hargaDaftarOf?.(item),
                    })
                  : undefined
              }
              onEditPrice={() => onSetEditingPrice(item.key)}
              onSavePrice={(v) => onSavePrice(item.key, v)}
              onCancelPrice={() => onSetEditingPrice(null)}
              onUpdateQty={(delta) => onUpdateQty(item.key, delta)}
              onRemove={() => onRemoveItem(item.key)}
              onEditWarna={warnaTotal === undefined ? undefined : () => onEditWarnaItem(item)}
            />
          );
        })}
      </div>

      {(diskon > 0 || exchange) && (
        <dl className="px-4 py-2 border-t border-aurum-border bg-aurum-surface flex-shrink-0 font-body text-sm font-semibold tabular-nums">
          <div className="flex justify-between text-aurum-text-muted">
            <dt>{exchange ? "Barang baru" : "Subtotal"}</dt>
            <dd>Rp {formatHarga(subtotal) || "0"}</dd>
          </div>
          {diskon > 0 && (
            <div className="flex justify-between text-aurum-success">
              <dt>Potongan</dt>
              <dd>− Rp {formatHarga(diskon)}</dd>
            </div>
          )}
          {exchange && (
            <div className="flex justify-between text-aurum-warning">
              <dt>Retur</dt>
              <dd>− Rp {formatHarga(exchange.total)}</dd>
            </div>
          )}
        </dl>
      )}

      <StickyActions
        summary={totalLabel(total, !!exchange)}
        total={<TotalAmount net={total} />}
        className={`flex-shrink-0 ${roomy}`}
      >
        {onKeep && !exchange && (
          <Button
            variant="outline"
            onClick={onKeep}
            disabled={!cart.length || saving}
            loading={savingKeep}
          >
            {keepLabel}
          </Button>
        )}
        <Button variant="highlight" onClick={onBayar} disabled={!cart.length} loading={saving}>
          {exchange ? "Proses Tukar Tambah" : bayarLabel}
        </Button>
      </StickyActions>
    </div>
  );
}
