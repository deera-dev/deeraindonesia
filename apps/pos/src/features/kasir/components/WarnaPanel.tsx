import { Button, ChoiceChips, Modal, RowMeta } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import type { PosLocation, ProductVariant } from "../../../shared/types";
import type { CartItem, LocationQtyMap, WarnaPanelState } from "../schema";
import { canAddAny, seriLeft, sizeInfos } from "../utils";
import WarnaRow from "./WarnaRow";

export default function WarnaPanel({
  warnaPanel,
  selectedWarna,
  cart,
  panelQty,
  location,
  gabungan = false,
  selectedBreakdown = {},
  onClose,
  onConfirm,
  onRemove,
  onSelectSize,
  onSelectAll,
  onReset,
  onSetWarna,
  onSetWarnaLoc,
}: {
  warnaPanel: WarnaPanelState | null;
  selectedWarna: Record<string, number>;
  cart: CartItem[];
  /** Pieces chosen per size, the open size included. */
  panelQty: Record<string, number>;
  location: PosLocation;
  gabungan?: boolean;
  selectedBreakdown?: Record<string, LocationQtyMap>;
  onClose: () => void;
  onConfirm: () => void;
  onRemove: () => void;
  onSelectSize: (variant: ProductVariant) => void;
  onSelectAll: () => void;
  onReset: () => void;
  onSetWarna: (warna: string, qty: number) => void;
  onSetWarnaLoc: (warna: string, location: PosLocation, qty: number) => void;
}) {
  const wide = useWideScreen(TABLE_WIDTH);
  if (!warnaPanel) return null;
  const { product, variant } = warnaPanel;
  const sizes = sizeInfos(product, cart, { location, gabungan });
  const lines = cart.filter((i) => i.kode === product.kode);
  const line = lines.find((i) => i.size === variant.size);
  const totalPcs = Object.values(panelQty).reduce((s, q) => s + q, 0);
  const totalRp = sizes.reduce((s, i) => s + (panelQty[i.variant.size] ?? 0) * i.variant.harga, 0);
  const scope = { location, gabungan };
  const draft = { warna: selectedWarna, breakdown: selectedBreakdown };
  const canAddSeri = seriLeft(product, variant.size, draft, scope) > 0;
  const someLeft = canAddAny(product, variant.size, draft, scope);

  return (
    <Modal
      open
      compact
      closeOnBack
      size={wide ? "wide" : "default"}
      photo={product.image ?? null}
      title={product.kode}
      subtitle={`Rp ${formatHarga(variant.harga)}, ${gabungan ? "semua lokasi" : getMarketLabel(location)}`}
      onClose={onClose}
      footer={
        <>
          <div role="status" className="flex-1 min-w-0 font-body tabular-nums">
            <span className="block text-sm font-semibold text-aurum-text-muted">
              {totalPcs} pcs
            </span>
            <span className="block text-[17px] font-extrabold leading-tight text-aurum-text">
              Rp {formatHarga(totalRp) || "0"}
            </span>
          </div>
          <Button
            variant="highlight"
            onClick={onConfirm}
            disabled={totalPcs === 0 && lines.length === 0}
          >
            Simpan ke keranjang
          </Button>
        </>
      }
    >
      <div className="flex items-start justify-between gap-2 pb-2">
        <ChoiceChips
          label="Ukuran"
          hideLabel
          value={[variant.size]}
          options={sizes.map(({ variant: v, sellable }) => {
            const pcs = panelQty[v.size] ?? 0;
            return {
              value: v.size,
              label: pcs > 0 ? `${v.size} · ${pcs}` : v.size,
              disabled: !sellable && pcs === 0,
            };
          })}
          onToggle={(size) => {
            const next = sizes.find((i) => i.variant.size === size)?.variant;
            if (next) onSelectSize(next);
          }}
        />
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          disabled={!canAddSeri}
          onClick={onSelectAll}
        >
          + Seri
        </Button>
      </div>

      {!canAddSeri && someLeft && (
        <RowMeta tone="warning">
          Sisa stoknya nggak cukup buat 1 seri utuh. Pilih warna yang masih ada di bawah.
        </RowMeta>
      )}

      {line && line.harga !== variant.harga && (
        <RowMeta tone="warning">
          Harga Rp {formatHarga(line.harga)} balik ke Rp {formatHarga(variant.harga)} kalau disimpan
          di sini.
        </RowMeta>
      )}

      <div className="divide-y divide-aurum-border lg:grid lg:grid-cols-2 lg:gap-x-6 lg:divide-y-0 lg:[&>*]:border-t lg:[&>*]:border-aurum-border lg:[&>*:nth-child(-n+2)]:border-t-0">
        {(product.warna ?? []).map((w) => (
          <WarnaRow
            key={`${variant.size}-${w}`}
            product={product}
            size={variant.size}
            warna={w}
            location={location}
            gabungan={gabungan}
            selectedWarna={selectedWarna}
            breakdown={selectedBreakdown[w] ?? {}}
            onSetWarna={onSetWarna}
            onSetWarnaLoc={onSetWarnaLoc}
          />
        ))}
      </div>

      {(line || (panelQty[variant.size] ?? 0) > 0) && (
        <div className="flex justify-between gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={onReset}>
            Kosongkan pilihan
          </Button>
          {line && (
            <Button
              variant="ghost"
              size="sm"
              className="!text-aurum-danger"
              onClick={onRemove}
              aria-label={`Hapus ${product.kode} ${variant.size} dari keranjang`}
            >
              Hapus {variant.size}
            </Button>
          )}
        </div>
      )}
    </Modal>
  );
}
