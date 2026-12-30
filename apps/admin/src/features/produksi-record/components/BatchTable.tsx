import {
  Button,
  DataTable,
  PhotoThumb,
  RowMeta,
  type TableColumn,
  TableItem,
} from "@deera/shared/components/aurum";
import type { ProduksiBatch } from "../schema";
import { fmtDate, fmtRp, initWarnaList } from "../utils";
import { BatchAction, type BatchCardProps, missingNote } from "./BatchCard";

/** The batch list on a laptop: the same facts as BatchCard, in columns. */
export default function BatchTable({
  batches,
  photos,
  hasHpp,
  syncingId,
  selectedId,
  onOpen,
  onEdit,
  ...handlers
}: Pick<BatchCardProps, "onOpen" | "onFillHpp" | "onSync"> & {
  batches: ProduksiBatch[];
  photos: Map<string, string | null>;
  hasHpp: (batch: ProduksiBatch) => boolean;
  syncingId: string | null;
  selectedId?: string | null;
  /** Straight to the form, for when a click on the row only shows the batch. */
  onEdit?: (batch: ProduksiBatch) => void;
}) {
  const columns: TableColumn<ProduksiBatch>[] = [
    {
      key: "kode",
      label: "Kode",
      cell: (b) => (
        <TableItem photo={<PhotoThumb photo={photos.get(b.kode_produk)} tiny />}>
          <span className="whitespace-nowrap">{b.kode_produk}</span>
        </TableItem>
      ),
    },
    {
      key: "tanggal",
      label: "Tanggal",
      cell: (b) => <span className="whitespace-nowrap">{fmtDate(b.tanggal_produksi)}</span>,
    },
    { key: "potong", label: "Potong", align: "right", cell: (b) => b.total_kain },
    {
      key: "ukuran",
      label: "Ukuran",
      priority: 2,
      grow: true,
      cell: (b) => (b.sizes ?? []).map((s) => s.size).join(", "),
    },
    {
      key: "warna",
      label: "Warna",
      align: "right",
      priority: 3,
      cell: (b) => initWarnaList(b.sizes).length || "",
    },
    {
      key: "hpp",
      label: "HPP",
      align: "right",
      cell: (b) => {
        const missing = missingNote(b, hasHpp(b));
        if (missing) return <RowMeta tone="warning">{missing}</RowMeta>;
        return (
          b.hpp_per_item > 0 && <span className="whitespace-nowrap">{fmtRp(b.hpp_per_item)}</span>
        );
      },
    },
  ];

  return (
    <DataTable
      caption="Batch produksi"
      columns={columns}
      rows={batches}
      rowKey={(b) => b.id}
      rowProps={(b) => ({ "data-record": b.id })}
      selectedKey={selectedId}
      onOpen={onOpen}
      openLabel={(b) => `Buka ${b.kode_produk}, ${b.batch_no}`}
      actions={(b) => (
        <>
          <BatchAction batch={b} hasHpp={hasHpp(b)} syncing={syncingId === b.id} {...handlers} />
          {onEdit && (
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Ubah jumlah ${b.kode_produk}, ${b.batch_no}`}
              onClick={() => onEdit(b)}
            >
              Ubah jumlah
            </Button>
          )}
        </>
      )}
    />
  );
}
