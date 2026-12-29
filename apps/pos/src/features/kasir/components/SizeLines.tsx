import { RowMeta } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import type { PosProduct, ProductVariant } from "../../../shared/types";
import type { SizeInfo } from "../utils";

/** One line per size: price, stock and the button that adds one seri. */
export default function SizeLines({
  product,
  sizes,
  onOpen,
  onAddSeri,
}: {
  product: PosProduct;
  sizes: SizeInfo[];
  onOpen?: (variant: ProductVariant) => void;
  onAddSeri: (variant: ProductVariant) => void;
}) {
  const warnaTotal = product.warna?.length ?? 0;

  return (
    <div className="flex flex-col gap-1">
      {sizes.map(({ variant, stok, sellable, warnaAda, pcs, seri }) => {
        const name = `${product.kode} ${variant.size}`;
        const added = warnaTotal > 0 ? seri : pcs;
        const idle = warnaTotal > 0 ? "+ Seri" : "+ 1";
        const done = warnaTotal > 0 ? `${seri} seri ✓` : `${pcs} pcs ✓`;
        const incomplete = sellable && warnaTotal > 0 && warnaAda < warnaTotal;
        const info = (
          <>
            <RowMeta>
              <strong className="font-extrabold text-aurum-text">{variant.size}</strong>{" "}
              {variant.harga > 0 ? `Rp ${formatHarga(variant.harga)}` : "belum ada harga"}
            </RowMeta>
            <RowMeta tone={stok === 0 ? "danger" : incomplete ? "warning" : "muted"}>
              {stok === 0
                ? "Habis"
                : `${stok} pcs${incomplete ? `, ${warnaAda} dari ${warnaTotal} warna` : ""}`}
            </RowMeta>
          </>
        );
        return (
          <div key={variant.size} className="flex items-center gap-2 min-h-11">
            {onOpen && sellable ? (
              <button
                type="button"
                onClick={() => onOpen(variant)}
                aria-label={`Pilih warna ${name}`}
                className="flex-1 min-w-0 min-h-11 text-left"
              >
                {info}
              </button>
            ) : (
              <div className={`flex-1 min-w-0 ${sellable ? "" : "opacity-60"}`}>{info}</div>
            )}
            <button
              type="button"
              disabled={!sellable}
              onClick={() => onAddSeri(variant)}
              aria-label={`${added > 0 ? done : idle} ${name}`}
              className={`shrink-0 min-h-11 min-w-20 px-3.5 rounded-full font-body text-[15px] font-bold whitespace-nowrap tabular-nums transition disabled:opacity-40 ${
                added > 0
                  ? "bg-aurum-lime text-aurum-on-tile"
                  : "border border-aurum-border-strong text-aurum-text hover:border-aurum-accent"
              }`}
            >
              {added > 0 ? done : idle}
            </button>
          </div>
        );
      })}
    </div>
  );
}
