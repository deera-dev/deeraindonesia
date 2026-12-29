import { PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import type { TransferItem } from "@deera/shared/features/transfers/schema";
import { useMemo } from "react";
import { warnaName } from "../../../shared/warna";
import { groupTransferItems } from "../utils";

function sizeTexts(rows: TransferItem[]): { size: string; text: string }[] {
  const bySize = new Map<string, TransferItem[]>();
  for (const r of rows) bySize.set(r.size, [...(bySize.get(r.size) ?? []), r]);
  return [...bySize].map(([size, list]) => ({
    size,
    text: list
      .map((i) => `${i.aggregate ? "Tanpa pilih warna" : warnaName(i.warna)} ${i.qty}`)
      .join(", "),
  }));
}

/** Every item of a transfer: photo, code and pieces per color. */
export default function TransferContents({
  items,
  onPick,
}: {
  items: TransferItem[] | null | undefined;
  onPick?: (kode: string) => void;
}) {
  const { products } = useProducts();
  const { order, photos } = useMemo(
    () => ({
      order: new Map((products ?? []).map((p, i) => [p.kode, i] as const)),
      photos: new Map((products ?? []).map((p) => [p.kode, p.image] as const)),
    }),
    [products],
  );
  return (
    <div className="divide-y divide-aurum-border">
      {groupTransferItems(items, order).map((g) => (
        <PhotoRow
          key={g.kode}
          compact
          className="!px-0 !rounded-none"
          photo={photos.get(g.kode) ?? null}
          title={g.kode}
          aside={`${g.total} pcs`}
          action={
            onPick && (
              <button
                type="button"
                onClick={() => onPick(g.kode)}
                aria-label={`Ubah ${g.kode}`}
                className="min-h-11 px-1 font-body text-sm font-bold text-aurum-text underline underline-offset-4"
              >
                Ubah
              </button>
            )
          }
        >
          {sizeTexts(g.rows).map((s) => (
            <RowMeta key={s.size}>
              {s.size}: {s.text}
            </RowMeta>
          ))}
        </PhotoRow>
      ))}
    </div>
  );
}
