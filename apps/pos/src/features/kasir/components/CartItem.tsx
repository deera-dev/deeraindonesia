import {
  Button,
  NumberStepper,
  PhotoRow,
  type QuickNumber,
  RowMeta,
} from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import type { CartItem as CartItemData } from "../schema";
import { itemQty, warnaSummary } from "../utils";
import PriceEditor from "./PriceEditor";

const LABELS = LOCATION_LABELS as Record<string, string | undefined>;

function locationSplit(item: CartItemData): string | null {
  const parts = item.warna ? item.warna.map((w) => w.breakdown) : [item.breakdown];
  const byLoc = new Map<string, number>();
  for (const b of parts.flatMap((p) => p ?? [])) {
    if (b.qty > 0) byLoc.set(b.location, (byLoc.get(b.location) ?? 0) + b.qty);
  }
  if (byLoc.size <= 1) return null;
  return [...byLoc].map(([loc, qty]) => `${LABELS[loc] ?? loc} ${qty}`).join(" · ");
}

export default function CartItem({
  item,
  warnaTotal,
  stok,
  isEditingPrice,
  hargaQuick,
  onEditPrice,
  onSavePrice,
  onCancelPrice,
  onUpdateQty,
  onRemove,
  onEditWarna,
}: {
  item: CartItemData;
  /** How many colors the product has, to recognise a full seri. */
  warnaTotal?: number;
  /** Highest count for a product without colors. */
  stok?: number;
  isEditingPrice: boolean;
  /** Prices offered while editing. */
  hargaQuick?: QuickNumber[];
  onEditPrice: () => void;
  onSavePrice: (harga: number) => void;
  onCancelPrice: () => void;
  onUpdateQty: (delta: number) => void;
  onRemove: () => void;
  /** Left out when the product can't be opened; the row then gets its own remove button. */
  onEditWarna?: () => void;
}) {
  const qty = itemQty(item);
  const name = `${item.kode} ${item.size}`;
  const split = locationSplit(item);
  const canOpen = !!item.warna && !!onEditWarna;

  return (
    <PhotoRow
      compact
      className="lg:!p-2"
      photo={item.image}
      title={item.kode}
      note={item.size}
      onOpen={canOpen ? onEditWarna : undefined}
      openLabel={canOpen ? `Ubah warna ${name}` : undefined}
      action={
        <button
          type="button"
          onClick={onEditPrice}
          aria-label={`Ubah harga ${name}, Rp ${formatHarga(item.harga)} per pcs`}
          className="min-h-11 text-right font-body tabular-nums"
        >
          <span className="block text-base font-extrabold leading-snug text-aurum-text">
            Rp {formatHarga(qty * item.harga) || "0"}
          </span>
          <span className="text-sm font-semibold text-aurum-text-muted underline decoration-dashed underline-offset-4">
            {qty} × {formatHarga(item.harga) || "0"}
          </span>
        </button>
      }
      footer={
        <>
          {!canOpen && (
            <div className="flex items-center justify-between gap-2 pt-1">
              {item.warna ? (
                <RowMeta>Kode ini udah nggak ada di daftar produk.</RowMeta>
              ) : (
                <SimpleQty name={name} qty={qty} stok={stok} onUpdateQty={onUpdateQty} />
              )}
              <Button
                variant="ghost"
                size="sm"
                className="!text-aurum-danger"
                onClick={onRemove}
                aria-label={`Hapus ${name}`}
              >
                Hapus
              </Button>
            </div>
          )}
          {isEditingPrice && (
            <PriceEditor
              harga={item.harga}
              quick={hargaQuick}
              onSave={onSavePrice}
              onCancel={onCancelPrice}
            />
          )}
        </>
      }
    >
      {item.warna && (
        <RowMeta>
          <span className="contents lg:flex lg:flex-wrap lg:gap-x-2">
            <span className="line-clamp-2">{warnaSummary(item.warna, warnaTotal)}</span>
            {canOpen && (
              <span className="text-aurum-text underline underline-offset-4">Ubah warna</span>
            )}
          </span>
        </RowMeta>
      )}
      {split && <RowMeta>{split}</RowMeta>}
    </PhotoRow>
  );
}

function SimpleQty({
  name,
  qty,
  stok,
  onUpdateQty,
}: {
  name: string;
  qty: number;
  stok?: number;
  onUpdateQty: (delta: number) => void;
}) {
  // An emptied field waits for the next digit; the line only goes away at 0.
  const [empty, setEmpty] = useState(false);
  return (
    <div onBlur={() => setEmpty(false)}>
      <NumberStepper
        label={name}
        value={empty ? null : qty}
        placeholder={String(qty)}
        max={stok === undefined ? undefined : Math.max(stok, qty)}
        offersAll
        onChange={(n) => {
          setEmpty(n === null);
          if (n !== null) onUpdateQty(n - qty);
        }}
      />
    </div>
  );
}
