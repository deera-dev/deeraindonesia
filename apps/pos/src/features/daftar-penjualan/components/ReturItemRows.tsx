import { NumberStepper, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import type { WarnaQty } from "../../../shared/types";

export type ReturWarna = WarnaQty & { returQty: number };

export interface ReturItem {
  kode: string;
  size?: string;
  harga?: number;
  qty?: number | null;
  warna?: ReturWarna[] | null;
  returQty?: number;
  [key: string]: unknown;
}

export default function ReturItemRows({
  item,
  photo,
  onWarnaQty,
  onQty,
  onAll,
}: {
  item: ReturItem;
  photo: string | null;
  onWarnaQty: (warnaIdx: number, qty: number) => void;
  onQty: (qty: number) => void;
  onAll: (all: boolean) => void;
}) {
  const name = `${item.kode} ${item.size ?? ""}`.trim();
  const isAll = item.warna
    ? item.warna.every((w) => w.returQty === w.qty)
    : item.returQty === (item.qty ?? 0);

  return (
    <section aria-label={name}>
      <PhotoRow
        className="!p-0 !rounded-none"
        photo={photo}
        title={item.kode}
        note={item.size}
        action={
          item.warna ? (
            <button
              type="button"
              aria-pressed={isAll}
              onClick={() => onAll(!isAll)}
              className="min-h-11 px-3 rounded-full font-body text-sm font-bold text-aurum-accent"
            >
              {isAll ? "Kosongkan" : "Semua"}
            </button>
          ) : (
            <NumberStepper
              label={name}
              value={item.returQty ?? 0}
              max={item.qty ?? 0}
              offersAll
              onChange={(qty) => onQty(qty ?? 0)}
            />
          )
        }
      >
        <RowMeta>Rp {formatHarga(item.harga)}</RowMeta>
        {!item.warna && <RowMeta>dibeli {item.qty ?? 0}</RowMeta>}
      </PhotoRow>
      <div className="contents lg:grid lg:grid-cols-2 lg:gap-x-6">
        {item.warna?.map((w, warnaIdx) => (
          <div key={warnaIdx} className="flex items-center justify-between gap-3 pt-1 font-body">
            <p className="min-w-0 text-base font-semibold text-aurum-text break-words">
              <span>{w.nama}</span>{" "}
              <span className="text-sm text-aurum-text-muted">dibeli {w.qty}</span>
            </p>
            <NumberStepper
              label={w.nama}
              value={w.returQty}
              max={w.qty}
              offersAll
              onChange={(qty) => onWarnaQty(warnaIdx, qty ?? 0)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
