import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import type { ProduksiBatch } from "../schema";
import { fmtDate, fmtRp, initWarnaList, isBahanUnsynced } from "../utils";

export interface BatchCardProps {
  batch: ProduksiBatch;
  photo?: string | null;
  hasHpp: boolean;
  syncing?: boolean;
  onOpen: (batch: ProduksiBatch) => void;
  onFillHpp: (batch: ProduksiBatch) => void;
  onSync: (batch: ProduksiBatch) => void;
}

/** What this batch still lacks, or null when it is complete. */
export function missingNote(batch: ProduksiBatch, hasHpp: boolean): string | null {
  if (!hasHpp) return "Belum ada HPP";
  return isBahanUnsynced(batch) ? "Pemakaian bahan belum dihitung" : null;
}

export function BatchAction({
  batch,
  hasHpp,
  syncing,
  onFillHpp,
  onSync,
}: Omit<BatchCardProps, "photo" | "onOpen">) {
  if (!hasHpp) {
    return (
      <Button size="sm" onClick={() => onFillHpp(batch)}>
        Isi HPP
      </Button>
    );
  }
  if (!isBahanUnsynced(batch)) return null;
  return (
    <Button size="sm" variant="outline" loading={syncing} onClick={() => onSync(batch)}>
      Hitung bahan
    </Button>
  );
}

export default function BatchCard({ photo, onOpen, ...rest }: BatchCardProps) {
  const { batch, hasHpp } = rest;
  const sizes = (batch.sizes ?? []).map((s) => s.size).join(", ");
  const warna = initWarnaList(batch.sizes).length;
  const missing = missingNote(batch, hasHpp);

  return (
    <div data-record={batch.id}>
      <PhotoRow
        photo={photo}
        title={batch.kode_produk}
        onOpen={() => onOpen(batch)}
        openLabel={`Buka ${batch.kode_produk}, ${batch.batch_no}`}
        action={missing && <BatchAction {...rest} />}
      >
        <RowMeta tone="strong">
          {batch.total_kain} potong · {fmtDate(batch.tanggal_produksi)}
        </RowMeta>
        <RowMeta truncate>
          {[sizes, warna > 0 && `${warna} warna`].filter(Boolean).join(" · ")}
        </RowMeta>
        {missing ? (
          <RowMeta tone="warning">{missing}</RowMeta>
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
