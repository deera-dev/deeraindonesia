import {
  DataTable,
  PhotoThumb,
  RowMeta,
  type TableColumn,
  type TableGroup,
  TableItem,
} from "@deera/shared/components/aurum";
import type { ReactNode } from "react";

import type { BahanItemRow, BahanTable as TableName } from "../schema";
import { type Bill, dueNote, fmtDateShort, fmtJumlah, fmtRp } from "../utils";
import { loanNote, unitPrice } from "./BahanRow";

const nowrap = "whitespace-nowrap";

function DueCell({ row }: { row: BahanItemRow }) {
  if (row.status_bayar === "lunas") return <RowMeta tone="success">Lunas</RowMeta>;
  if (!row.jatuh_tempo) return <RowMeta>Tanpa jatuh tempo</RowMeta>;
  const due = dueNote(row);
  return (
    <span className={nowrap}>
      {fmtDateShort(row.jatuh_tempo)}
      {due && <RowMeta tone={due.tone}>{due.text}</RowMeta>}
    </span>
  );
}

/** Purchases, loans or bills on a laptop: the same facts as BahanRow, in columns. */
export default function BahanTable({
  caption,
  bills,
  groups,
  onOpen,
  actions,
}: {
  caption: string;
  bills?: Bill[];
  groups?: TableGroup<Bill>[];
  onOpen: (table: TableName, row: BahanItemRow) => void;
  actions?: (bill: Bill) => ReactNode;
}) {
  const all = bills ?? (groups ?? []).flatMap((g) => g.rows);
  const hasNote = all.some((b) => b.row.catatan);
  const columns: TableColumn<Bill>[] = [
    {
      key: "bahan",
      label: "Bahan",
      cell: ({ table, row }) => (
        <TableItem
          photo={<PhotoThumb photo={row.foto_url} tiny />}
          note={table === "bahan_pinjam" ? loanNote(row) : undefined}
        >
          {row.nama_bahan}
        </TableItem>
      ),
    },
    {
      key: "kode",
      label: "Kode",
      cell: ({ row }) => <span className={nowrap}>{row.kode_bahan}</span>,
    },
    {
      key: "jumlah",
      label: "Jumlah",
      align: "right",
      cell: ({ table, row }) => (
        <span className={nowrap}>
          {fmtJumlah(row.jumlah)} {row.satuan}
          {table === "bahan_pinjam" && (row.jumlah_warna ?? 0) > 1 && (
            <RowMeta>{row.jumlah_warna} warna</RowMeta>
          )}
        </span>
      ),
    },
    {
      key: "harga",
      label: "Harga",
      align: "right",
      cell: ({ row }) => {
        const price = unitPrice(row);
        return price > 0 && <span className={nowrap}>{fmtRp(price)}</span>;
      },
    },
    {
      key: "total",
      label: "Total",
      align: "right",
      cell: ({ row }) => (
        <span className={`font-extrabold ${nowrap}`}>{fmtRp(row.total_harga)}</span>
      ),
    },
    {
      key: "tempo",
      label: "Tempo",
      grow: !hasNote,
      cell: ({ row }) => <DueCell row={row} />,
    },
  ];
  if (hasNote) {
    columns.push({
      key: "catatan",
      label: "Catatan",
      priority: 3,
      grow: true,
      cell: ({ row }) => row.catatan && <RowMeta>{row.catatan}</RowMeta>,
    });
  }

  return (
    <DataTable
      caption={caption}
      columns={columns}
      rows={bills}
      groups={groups}
      rowKey={(b) => b.row.id}
      onOpen={(b) => onOpen(b.table, b.row)}
      openLabel={({ row }) => `Buka ${row.nama_bahan}, ${fmtRp(row.total_harga)}`}
      actions={actions}
    />
  );
}
