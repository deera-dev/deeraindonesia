import { Button } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import { ShoppingBag } from "lucide-react";
import type { LocalPelanggan } from "../../../lib/db";
import type { CartItem as CartItemData, DiskonMode, ExchangeInput } from "../schema";
import BuyerInput from "./BuyerInput";
import CartItem from "./CartItem";

export default function CartPanel({
  cart,
  subtotal,
  diskon,
  total,
  totalItems,
  editingPrice,
  buyerName,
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
}) {
  return (
    <div className="flex flex-col h-full bg-aurum-surface">
      <div className="px-4 py-3 border-b border-aurum-border flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-aurum-text">Keranjang</h2>
          {totalItems > 0 && (
            <span className="text-xs bg-aurum-accent text-aurum-on-accent font-bold px-2 py-0.5 rounded-full">
              {totalItems}
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="md:hidden text-sm text-aurum-text-muted hover:text-aurum-accent transition px-2 py-1"
        >
          ← Produk
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
        {cart.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <ShoppingBag className="w-8 h-8 text-aurum-text-muted/70 mb-3" aria-hidden="true" />
            <p className="text-sm text-aurum-text-muted/70">Keranjang masih kosong</p>
            <p className="text-xs text-aurum-text-muted/70 mt-1">
              Ketuk ukuran produk untuk menambahkan
            </p>
          </div>
        )}
        {cart.map((item) => (
          <CartItem
            key={item.key}
            item={item}
            isEditingPrice={editingPrice === item.key}
            onEditPrice={() => onSetEditingPrice(item.key)}
            onSavePrice={(v) => onSavePrice(item.key, v)}
            onCancelPrice={() => onSetEditingPrice(null)}
            onUpdateQty={(delta) => onUpdateQty(item.key, delta)}
            onRemove={() => onRemoveItem(item.key)}
            onEditWarna={() => onEditWarnaItem(item)}
          />
        ))}
      </div>

      <div className="border-t border-aurum-border px-3 pt-2.5 pb-3 space-y-2 flex-shrink-0">
        <div className="flex items-center gap-1.5">
          <div className="flex-1 min-w-0">
            <BuyerInput
              value={buyerName}
              onChange={onBuyerNameChange}
              onSelect={onBuyerSelect}
              disabled={saving}
            />
          </div>
          <button
            type="button"
            onClick={showDiskon ? onRemoveDiskon : onToggleDiskon}
            aria-pressed={showDiskon}
            className={`flex-shrink-0 min-h-[44px] px-3 border-2 transition text-sm font-semibold ${
              showDiskon
                ? "border-aurum-success text-aurum-success bg-aurum-success-soft"
                : "border-aurum-border text-aurum-text hover:border-aurum-accent hover:text-aurum-accent"
            }`}
          >
            Diskon
          </button>
        </div>

        {showDiskon && (
          <DiskonInput
            diskonInput={diskonInput}
            diskonMode={diskonMode}
            diskon={diskon}
            onInputChange={onDiskonInputChange}
            onModeChange={onDiskonModeChange}
            onRemove={onRemoveDiskon}
          />
        )}

        {diskon > 0 && (
          <div className="space-y-0.5 text-sm">
            <div className="flex justify-between text-aurum-text-muted">
              <span>Subtotal</span>
              <span>Rp {formatHarga(subtotal)}</span>
            </div>
            <div className="flex justify-between text-aurum-success">
              <span>Diskon</span>
              <span>− Rp {formatHarga(diskon)}</span>
            </div>
          </div>
        )}

        {exchange && (
          <div className="flex justify-between text-sm text-orange-500">
            <span>Retur</span>
            <span>− Rp {formatHarga(exchange.total)}</span>
          </div>
        )}

        <div className="pt-1 border-t border-aurum-border text-right">
          <p className="text-sm text-aurum-text-muted font-semibold leading-none mb-1">Total</p>
          <p className="text-[30px] text-aurum-text leading-none font-display tabular-nums">
            {formatHarga(total) || "0"}
          </p>
        </div>

        {cart.length > 0 && (
          <div className="text-right -mb-1">
            <button
              type="button"
              onClick={onReset}
              className="min-h-[36px] px-2 text-sm text-aurum-danger hover:underline"
            >
              Kosongkan keranjang
            </button>
          </div>
        )}

        <div className="flex gap-2">
          {onKeep && !exchange && (
            <Button
              variant="outline"
              size="lg"
              onClick={onKeep}
              disabled={!cart.length || saving}
              loading={savingKeep}
              className="flex-shrink-0"
            >
              {keepLabel}
            </Button>
          )}
          <Button
            size="lg"
            variant="highlight"
            onClick={onBayar}
            disabled={!cart.length}
            loading={saving}
            className="flex-1"
          >
            {exchange ? "Proses Tukar Tambah" : bayarLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

function DiskonInput({
  diskonInput,
  diskonMode,
  diskon,
  onInputChange,
  onModeChange,
  onRemove,
}: {
  diskonInput: string;
  diskonMode: DiskonMode;
  diskon: number;
  onInputChange: (value: string) => void;
  onModeChange: (mode: DiskonMode) => void;
  onRemove: () => void;
}) {
  return (
    <div className="bg-aurum-surface border border-aurum-border p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-aurum-text-muted font-semibold">Diskon</span>
        <button
          onClick={onRemove}
          className="text-xs text-aurum-text-muted/70 hover:text-aurum-danger transition"
        >
          Hapus
        </button>
      </div>
      <div className="flex gap-2">
        <div className="flex border border-aurum-border overflow-hidden flex-shrink-0">
          <button
            onClick={() => onModeChange("rp")}
            className={`px-3 py-2.5 text-sm font-medium transition ${diskonMode === "rp" ? "bg-aurum-accent text-aurum-on-accent" : "bg-aurum-surface text-aurum-text"}`}
          >
            Rp
          </button>
          <button
            onClick={() => onModeChange("persen")}
            className={`px-3 py-2.5 text-sm font-medium transition border-l border-aurum-border ${diskonMode === "persen" ? "bg-aurum-accent text-aurum-on-accent" : "bg-aurum-surface text-aurum-text"}`}
          >
            %
          </button>
        </div>
        <input
          type="text"
          inputMode="numeric"
          value={diskonInput}
          onChange={(e) => onInputChange(e.target.value.replace(/\D/g, ""))}
          placeholder={diskonMode === "rp" ? "Jumlah diskon" : "Persentase"}
          className="flex-1 min-w-0 bg-aurum-surface border border-aurum-border px-3 py-2.5 text-base text-aurum-text text-right focus:outline-none focus:border-aurum-accent transition"
        />
      </div>
      {diskon > 0 && (
        <p className="text-sm text-aurum-success font-medium">Hemat Rp {formatHarga(diskon)}</p>
      )}
    </div>
  );
}
