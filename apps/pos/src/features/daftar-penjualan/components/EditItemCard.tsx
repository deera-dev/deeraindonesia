import { formatHarga } from "@deera/shared/lib/constants";
import type { PosLocation, WarnaQty } from "../../../shared/types";
import { breakdownOf, type EditItem, effectiveQty } from "./editSaleUtils";
import LocationQtyRow from "./LocationQtyRow";

export interface EditItemCardProps {
  item: EditItem;
  saleLocation: PosLocation;
  maxByLocFor: (warnaName: string) => Record<string, number>;
  onRemoveItem: () => void;
  onRemoveWarna: (warnaName: string) => void;
  onWarnaLocQty: (warnaName: string, loc: string, qty: number) => void;
  onSimpleLocQty: (loc: string, qty: number) => void;
  editingHarga: boolean;
  hargaInput: string;
  onHargaInput: (value: string) => void;
  onStartEditHarga: () => void;
  onSaveHarga: () => void;
  onCancelEditHarga: () => void;
}

function TrashIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

export default function EditItemCard({
  item,
  saleLocation,
  maxByLocFor,
  onRemoveItem,
  onRemoveWarna,
  onWarnaLocQty,
  onSimpleLocQty,
  editingHarga,
  hargaInput,
  onHargaInput,
  onStartEditHarga,
  onSaveHarga,
  onCancelEditHarga,
}: EditItemCardProps) {
  const line = effectiveQty(item) * item.harga;
  const isWarna = Array.isArray(item.warna) && item.warna.length > 0;

  return (
    <div className="bg-aurum-bg border border-aurum-border p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-bold text-aurum-text">
            {item.kode} — {item.size}
          </p>
        </div>
        <button
          onClick={onRemoveItem}
          className="text-aurum-danger hover:text-aurum-danger text-xl leading-none flex-shrink-0 p-1"
          title="Hapus item"
        >
          ✕
        </button>
      </div>

      {isWarna ? (
        <div className="mt-2 space-y-2.5">
          {(item.warna as WarnaQty[]).map((w) => (
            <div key={w.nama} className="space-y-1.5" data-testid={`warna-row-${w.nama}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-baseline gap-1.5 min-w-0">
                  <span className="text-sm text-aurum-text font-semibold truncate">{w.nama}</span>
                  <span className="text-xs text-aurum-text-muted flex-shrink-0">{w.qty} pcs</span>
                </span>
                <button
                  onClick={() => onRemoveWarna(w.nama)}
                  className="w-7 h-7 flex items-center justify-center text-aurum-text-muted/70 hover:text-aurum-danger transition flex-shrink-0"
                  title="Hapus warna ini"
                >
                  <TrashIcon />
                </button>
              </div>
              <LocationQtyRow
                breakdown={breakdownOf(w.breakdown, w.qty, saleLocation)}
                maxByLoc={maxByLocFor(w.nama)}
                onChange={(loc, newQty) => onWarnaLocQty(w.nama, loc, newQty)}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-2 space-y-1.5">
          <p className="text-sm text-aurum-text font-semibold">{item.qty ?? 0} pcs</p>
          <LocationQtyRow
            breakdown={breakdownOf(item.breakdown, item.qty, saleLocation)}
            maxByLoc={maxByLocFor("_")}
            onChange={onSimpleLocQty}
          />
        </div>
      )}

      {editingHarga ? (
        <div className="flex items-center gap-2 mt-2">
          <span className="text-sm text-aurum-text-muted">Rp</span>
          <input
            type="text"
            inputMode="numeric"
            autoFocus
            value={hargaInput}
            onChange={(e) => onHargaInput(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSaveHarga();
              if (e.key === "Escape") onCancelEditHarga();
            }}
            className="flex-1 bg-aurum-bg border-2 border-aurum-accent px-3 py-2 text-base text-aurum-text focus:outline-none"
          />
          <button
            onClick={onSaveHarga}
            className="bg-aurum-accent text-aurum-on-accent px-3 py-2 text-sm font-semibold"
          >
            ✓
          </button>
          <button
            onClick={onCancelEditHarga}
            className="border border-aurum-border text-aurum-text px-3 py-2 text-sm"
          >
            ✕
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between mt-2">
          <p className="text-base text-aurum-accent font-semibold">
            Rp {formatHarga(item.harga)} /pcs
          </p>
          <div className="flex items-center gap-2">
            <p className="text-sm text-aurum-text font-bold">= Rp {formatHarga(line)}</p>
            <button
              onClick={onStartEditHarga}
              className="text-xs text-aurum-accent border border-aurum-accent/40 bg-aurum-accent-soft px-2 py-1 whitespace-nowrap hover:bg-aurum-accent/20 transition"
            >
              Ubah
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
