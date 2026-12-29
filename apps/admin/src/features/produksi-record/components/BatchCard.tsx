import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import type { ProduksiBatch } from "../schema";
import { fmtDate, fmtRp, initWarnaList, isBahanUnsynced } from "../utils";

export default function BatchCard({
  batch,
  photo,
  hasHpp,
  syncing,
  onOpen,
  onFillHpp,
  onSync,
}: {
  batch: ProduksiBatch;
  photo?: string | null;
  hasHpp: boolean;
  syncing?: boolean;
  onOpen: (batch: ProduksiBatch) => void;
  onFillHpp: (batch: ProduksiBatch) => void;
  onSync: (batch: ProduksiBatch) => void;
}) {
  const sizes = (batch.sizes ?? []).map((s) => s.size).join(", ");
  const warna = initWarnaList(batch.sizes).length;
  const unsynced = isBahanUnsynced(batch);

  return (
    <div data-record={batch.id}>
      <PhotoRow
        photo={photo}
        title={batch.kode_produk}
        onOpen={() => onOpen(batch)}
        openLabel={`Buka ${batch.kode_produk}, ${batch.batch_no}`}
        action={
          !hasHpp ? (
            <Button size="sm" onClick={() => onFillHpp(batch)}>
              Isi HPP
            </Button>
          ) : unsynced ? (
            <Button size="sm" variant="outline" loading={syncing} onClick={() => onSync(batch)}>
              Hitung bahan
            </Button>
          ) : undefined
        }
      >
        <RowMeta tone="strong">
          {batch.total_kain} potong · {fmtDate(batch.tanggal_produksi)}
        </RowMeta>
        <RowMeta truncate>
          {[sizes, warna > 0 && `${warna} warna`].filter(Boolean).join(" · ")}
        </RowMeta>
        {!hasHpp ? (
          <RowMeta tone="warning">Belum ada HPP</RowMeta>
        ) : unsynced ? (
          <RowMeta tone="warning">Pemakaian bahan belum dihitung</RowMeta>
        ) : (
          batch.hpp_per_item > 0 && <RowMeta>HPP {fmtRp(batch.hpp_per_item)}</RowMeta>
        )}
        <span className="font-body text-sm font-bold text-aurum-accent underline underline-offset-2">
          Ubah jumlah
        </span>
      </PhotoRow>
    </div>
  );
}
