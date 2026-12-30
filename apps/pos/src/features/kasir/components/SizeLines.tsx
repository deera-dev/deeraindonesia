import { RowMeta } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { formatHarga } from "@deera/shared/lib/constants";
import type { PosProduct, ProductVariant } from "../../../shared/types";
import type { SizeInfo } from "../utils";

const round =
  "w-11 h-11 shrink-0 rounded-full bg-aurum-surface-raised font-body text-xl font-extrabold leading-none text-aurum-text disabled:opacity-30 lg:[@media(pointer:fine)]:w-9 lg:[@media(pointer:fine)]:h-9";

const TEXT_TONE = {
  muted: "text-aurum-text-muted",
  warning: "text-aurum-warning",
  danger: "text-aurum-danger",
};

function stockNote({ stok, sellable, warnaAda, seriMax }: SizeInfo, warnaTotal: number): string {
  if (stok === 0) return "Habis";
  if (!sellable) return "Belum ada harga";
  if (warnaTotal === 0) return "";
  return warnaAda < warnaTotal ? `${seriMax} seri isi ${warnaAda} warna` : `cukup ${seriMax} seri`;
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
        className="shrink-0 min-h-11 min-w-20 px-3.5 rounded-full border border-aurum-border-strong font-body text-[15px] font-bold whitespace-nowrap text-aurum-text hover:border-aurum-accent disabled:opacity-40 lg:[@media(pointer:fine)]:min-h-9"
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

/** Laptop: what it costs, then what is there. Two short lines, so more products fit on the screen. */
function WideSizeText({
  info,
  showPrice,
  note,
  tone,
}: {
  info: SizeInfo;
  showPrice: boolean;
  note: string;
  tone: keyof typeof TEXT_TONE;
}) {
  const { variant, stok, sellable } = info;
  return (
    <div
      className={`flex-1 min-w-0 font-body text-sm font-semibold leading-tight tabular-nums text-aurum-text-muted ${sellable ? "" : "opacity-60"}`}
    >
      <p className="flex flex-wrap gap-x-2">
        <strong className="font-extrabold text-aurum-text">{variant.size}</strong>
        {showPrice && variant.harga > 0 && (
          <span className="whitespace-nowrap">Rp {formatHarga(variant.harga)}</span>
        )}
      </p>
      <p className="flex flex-wrap gap-x-1">
        {stok > 0 && (
          <span className="whitespace-nowrap">
            {stok} pcs{note && ","}
          </span>
        )}
        {note && <span className={TEXT_TONE[tone]}>{note}</span>}
      </p>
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
  const wide = useWideScreen(TABLE_WIDTH);

  return (
    <div className="flex flex-col gap-1 lg:[@media(pointer:fine)]:gap-0.5">
      {sizes.map((info) => {
        const { variant, stok, sellable, warnaAda } = info;
        const incomplete = sellable && warnaTotal > 0 && warnaAda < warnaTotal;
        const note = stockNote(info, warnaTotal);
        const tone = stok === 0 ? "danger" : incomplete ? "warning" : "muted";
        return (
          <div
            key={variant.size}
            className="flex items-center gap-2 min-h-11 lg:[@media(pointer:fine)]:min-h-9"
          >
            {wide ? (
              <WideSizeText info={info} showPrice={showPrice} note={note} tone={tone} />
            ) : (
              <div className={`flex-1 min-w-0 ${sellable ? "" : "opacity-60"}`}>
                <RowMeta>
                  <strong className="font-extrabold text-aurum-text">{variant.size}</strong>
                  {stok > 0 && ` ${stok} pcs`}
                </RowMeta>
                {showPrice && variant.harga > 0 && (
                  <RowMeta>Rp {formatHarga(variant.harga)}</RowMeta>
                )}
                {note && <RowMeta tone={tone}>{note}</RowMeta>}
              </div>
            )}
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
