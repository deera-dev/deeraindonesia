import { PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import { useProductPhotos } from "../../../hooks/useProductPhotos";
import { effectiveQty } from "../../../shared/lib/salesUtils";
import type { SaleItem } from "../../../shared/types";

export default function SaleDetailItems({ items }: { items: SaleItem[] }) {
  const photoOf = useProductPhotos();
  return (
    <div className="space-y-2">
      {items.map((item, idx) => {
        const qty = effectiveQty(item);
        return (
          <PhotoRow
            key={idx}
            compact
            className="!p-0 !rounded-none"
            photo={photoOf(item.kode)}
            title={item.kode}
            note={item.size}
            aside={`Rp ${formatHarga((item.harga as number) * qty)}`}
          >
            <RowMeta>
              {qty} pcs × Rp {formatHarga(item.harga)}
            </RowMeta>
            {Array.isArray(item.warna) && item.warna.length > 0 && (
              <RowMeta>{item.warna.map((w) => `${w.nama ?? ""} ${w.qty}`).join(", ")}</RowMeta>
            )}
          </PhotoRow>
        );
      })}
    </div>
  );
}
