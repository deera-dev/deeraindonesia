import { RowMeta } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import type { PosProduct, ProductVariant } from "../../../shared/types";
import type { SizeInfo } from "../utils";

const round =
  "w-11 h-11 shrink-0 rounded-full bg-aurum-surface-raised font-body text-xl font-extrabold leading-none text-aurum-text disabled:opacity-30";

function stockNote({ stok, sellable, warnaAda, seriMax }: SizeInfo, warnaTotal: number): string {
  if (stok === 0) return "Habis";
  if (!sellable) return "Belum ada harga";
  if (warnaTotal === 0) return "";
  const colors = warnaAda < warnaTotal ? `${warnaAda} dari ${warnaTotal} warna, ` : "";
  return `${colors}cukup ${seriMax} seri`;
}

/** Repeatable amount: "+ Seri" turns into minus, the count written out, plus. */
function SeriControl({
  name,
  info,
  colored,
  onAdd,
  onRemove,
}: {
  name: string;
  info: SizeInfo;
  colored: boolean;
  onAdd: () => void;
  onRemove: () => void;
}) {
  const { pcs, seri, lebih, sellable, seriLeft, adaSisa } = info;
  if (pcs === 0) {
    return (
      <button
        type="button"
        disabled={!sellable}
        onClick={onAdd}
        aria-label={`${colored ? "+ Seri" : "+ 1"} ${name}`}
        className="shrink-0 min-h-11 min-w-20 px-3.5 rounded-full border border-aurum-border-strong font-body text-[15px] font-bold whitespace-nowrap text-aurum-text hover:border-aurum-accent disabled:opacity-40"
      >
        {colored ? "+ Seri" : "+ 1"}
      </button>
    );
  }
  const main = colored && seri > 0 ? `${seri} seri` : `${pcs} pcs`;
  const extra = colored && seri > 0 ? (lebih > 0 ? `+ ${lebih} pcs` : `${pcs} pcs`) : null;
  const picksColors = colored && seriLeft === 0;
  return (
    <div role="group" aria-label={`Di keranjang ${name}`} className="shrink-0 flex items-center">
      <button
        type="button"
        onClick={onRemove}
        aria-label={
          !colored
            ? `Kurangi 1 pcs ${name}`
            : seri > 0
              ? `Kurangi 1 seri ${name}`
              : `Ubah warna ${name}`
        }
        className={round}
      >
        −
      </button>
      <span
        role="status"
        className="min-w-[60px] px-1 text-center font-body text-[15px] font-extrabold leading-tight tabular-nums text-aurum-text"
      >
        {main}
        {extra && (
          <span className="block text-[13px] font-semibold text-aurum-text-muted">{extra}</span>
        )}
      </span>
      <button
        type="button"
        disabled={!adaSisa}
        onClick={onAdd}
        aria-label={
          !colored
            ? `Tambah 1 pcs ${name}`
            : picksColors
              ? `Pilih warna yang masih ada ${name}`
              : `Tambah 1 seri ${name}`
        }
        className={round}
      >
        +
      </button>
    </div>
  );
}

/** One line per size: stock, how many seri it allows, and the amount in the cart. */
export default function SizeLines({
  product,
  sizes,
  showPrice,
  onAddSeri,
  onRemoveSeri,
}: {
  product: PosProduct;
  sizes: SizeInfo[];
  showPrice: boolean;
  onAddSeri: (variant: ProductVariant) => void;
  onRemoveSeri: (variant: ProductVariant) => void;
}) {
  const warnaTotal = product.warna?.length ?? 0;

  return (
    <div className="flex flex-col gap-1">
      {sizes.map((info) => {
        const { variant, stok, sellable, warnaAda } = info;
        const incomplete = sellable && warnaTotal > 0 && warnaAda < warnaTotal;
        const note = stockNote(info, warnaTotal);
        return (
          <div key={variant.size} className="flex items-center gap-2 min-h-11">
            <div className={`flex-1 min-w-0 ${sellable ? "" : "opacity-60"}`}>
              <RowMeta>
                <strong className="font-extrabold text-aurum-text">{variant.size}</strong>
                {stok > 0 && ` ${stok} pcs`}
              </RowMeta>
              {showPrice && variant.harga > 0 && <RowMeta>Rp {formatHarga(variant.harga)}</RowMeta>}
              {note && (
                <RowMeta tone={stok === 0 ? "danger" : incomplete ? "warning" : "muted"}>
                  {note}
                </RowMeta>
              )}
            </div>
            <SeriControl
              name={`${product.kode} ${variant.size}`}
              info={info}
              colored={warnaTotal > 0}
              onAdd={() => onAddSeri(variant)}
              onRemove={() => onRemoveSeri(variant)}
            />
          </div>
        );
      })}
    </div>
  );
}
