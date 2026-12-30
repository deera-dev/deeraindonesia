import {
  Button,
  NumberField,
  PhotoRow,
  type QuickNumber,
  RowMeta,
} from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import { Trash2, X } from "lucide-react";
import type { PosLocation, WarnaQty } from "../../../shared/types";
import { breakdownOf, type EditItem, effectiveQty } from "./editSaleUtils";
import LocationQtyRow from "./LocationQtyRow";

export interface EditItemCardProps {
  item: EditItem;
  photo: string | null;
  saleLocation: PosLocation;
  maxByLocFor: (warnaName: string) => Record<string, number>;
  onRemoveItem: () => void;
  onRemoveWarna: (warnaName: string) => void;
  onWarnaLocQty: (warnaName: string, loc: string, qty: number) => void;
  onSimpleLocQty: (loc: string, qty: number) => void;
  editingHarga: boolean;
  hargaInput: string;
  hargaQuick?: QuickNumber[];
  onHargaInput: (value: string) => void;
  onStartEditHarga: () => void;
  onSaveHarga: () => void;
  onCancelEditHarga: () => void;
}

const iconBtn =
  "w-11 h-11 shrink-0 flex items-center justify-center rounded-full text-aurum-text-muted hover:text-aurum-danger";

export default function EditItemCard({
  item,
  photo,
  saleLocation,
  maxByLocFor,
  onRemoveItem,
  onRemoveWarna,
  onWarnaLocQty,
  onSimpleLocQty,
  editingHarga,
  hargaInput,
  hargaQuick,
  onHargaInput,
  onStartEditHarga,
  onSaveHarga,
  onCancelEditHarga,
}: EditItemCardProps) {
  const line = effectiveQty(item) * item.harga;
  const isWarna = Array.isArray(item.warna) && item.warna.length > 0;

  return (
    <article
      aria-label={`${item.kode} ${item.size}`}
      className="p-2 rounded-[22px] bg-aurum-bg font-body"
    >
      <PhotoRow
        className="!p-0 !rounded-none !bg-transparent"
        photo={photo}
        title={item.kode}
        note={item.size}
        action={
          <>
            {!editingHarga && (
              <button
                type="button"
                onClick={onStartEditHarga}
                className="min-h-11 px-1 text-sm font-bold text-aurum-accent"
              >
                Ubah harga
              </button>
            )}
            <button type="button" onClick={onRemoveItem} className={iconBtn} title="Hapus item">
              <X size={20} aria-hidden="true" />
            </button>
          </>
        }
      >
        <RowMeta>Rp {formatHarga(item.harga)} /pcs</RowMeta>
        <RowMeta tone="strong">
          {!isWarna && (
            <>
              <span>{item.qty ?? 0} pcs</span> ·{" "}
            </>
          )}
          Rp {formatHarga(line)}
        </RowMeta>
      </PhotoRow>

      {editingHarga && (
        <div className="flex items-center gap-2 py-1">
          <NumberField
            kind="money"
            aria-label={`Harga ${item.kode}`}
            autoFocus
            value={hargaInput}
            onChange={onHargaInput}
            quick={hargaQuick}
            onDone={onSaveHarga}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSaveHarga();
              if (e.key === "Escape") {
                e.stopPropagation();
                onCancelEditHarga();
              }
            }}
            className="flex-1 min-w-0 h-11 px-4 rounded-2xl bg-aurum-surface border border-aurum-accent text-base font-bold tabular-nums text-aurum-text focus:outline-none"
          />
          <Button size="sm" onClick={onSaveHarga} aria-label="Pakai harga">
            ✓
          </Button>
          <Button variant="outline" size="sm" onClick={onCancelEditHarga} aria-label="Batal harga">
            ✕
          </Button>
        </div>
      )}

      {isWarna ? (
        (item.warna as WarnaQty[]).map((w) => (
          <div key={w.nama} data-testid={`warna-row-${w.nama}`} className="pt-1">
            <div className="flex items-center justify-between gap-2 -mb-2.5">
              <p className="min-w-0 truncate text-base font-bold text-aurum-text">
                <span>{w.nama}</span>{" "}
                <span className="text-sm font-semibold text-aurum-text-muted">{w.qty} pcs</span>
              </p>
              <button
                type="button"
                onClick={() => onRemoveWarna(w.nama)}
                className={iconBtn}
                title="Hapus warna ini"
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </div>
            <LocationQtyRow
              breakdown={breakdownOf(w.breakdown, w.qty, saleLocation)}
              maxByLoc={maxByLocFor(w.nama)}
              onChange={(loc, newQty) => onWarnaLocQty(w.nama, loc, newQty)}
            />
          </div>
        ))
      ) : (
        <LocationQtyRow
          breakdown={breakdownOf(item.breakdown, item.qty, saleLocation)}
          maxByLoc={maxByLocFor("_")}
          onChange={onSimpleLocQty}
        />
      )}
    </article>
  );
}
