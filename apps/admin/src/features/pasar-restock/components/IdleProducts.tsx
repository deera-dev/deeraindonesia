import { Fold, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { warnaName } from "../../../shared/warna";
import type { RestockCard } from "../schema";
import { TIDAK_BERGERAK_DAYS } from "../utils";

export default function IdleProducts({
  cards,
  imageByKode,
  onPhoto,
}: {
  cards: RestockCard[];
  imageByKode: Record<string, string | null | undefined>;
  onPhoto: (image: string) => void;
}) {
  const wide = useWideScreen(TABLE_WIDTH);
  return (
    <Fold title="Tidak bergerak" summary={`${cards.length} produk`} defaultOpen={wide}>
      <p className="mb-2 font-body text-sm text-aurum-text-muted">
        Tidak ada penjualan {TIDAK_BERGERAK_DAYS} hari terakhir, pertimbangkan dibawa pulang.
      </p>
      <div className="grid grid-cols-1 gap-1 lg:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
        {cards.map((card) => {
          const image = imageByKode[card.kode];
          return (
            <PhotoRow
              key={card.kode}
              compact
              className="!p-1"
              photo={image ?? null}
              title={card.kode}
              onOpen={image ? () => onPhoto(image) : undefined}
              openLabel={`Lihat foto ${card.kode}`}
            >
              <RowMeta>
                {card.details
                  .map((d) => `${d.size}${d.warna ? ` ${warnaName(d.warna)}` : ""} ${d.marketQty}`)
                  .join(", ")}
              </RowMeta>
            </PhotoRow>
          );
        })}
      </div>
    </Fold>
  );
}
