import { DataTable, type TableColumn, TableItem } from "@deera/shared/components/aurum";
import type { Pengiriman } from "../schema";
import { fmtDate } from "../utils";
import PengirimanActions, { type PengirimanActionProps } from "./PengirimanActions";

const quiet = "text-sm text-aurum-text-muted";

// No column takes all spare width: address and contents are both long and share it.
const COLUMNS: TableColumn<Pengiriman>[] = [
  {
    key: "tanggal",
    label: "Tanggal",
    cell: (p) => (
      <span className="whitespace-nowrap">
        {fmtDate(p.tanggal)}
        <span className={`block ${quiet}`}>{p.pengiriman_no}</span>
      </span>
    ),
  },
  {
    key: "penerima",
    label: "Penerima",
    cell: (p) => (
      <TableItem
        note={p.no_telp_penerima && <span className="whitespace-nowrap">{p.no_telp_penerima}</span>}
      >
        {p.nama_penerima}
      </TableItem>
    ),
  },
  { key: "alamat", label: "Alamat", cell: (p) => <span className={quiet}>{p.alamat}</span> },
  { key: "karung", label: "Karung", align: "right", cell: (p) => p.jumlah_karung },
  { key: "ekspedisi", label: "Ekspedisi", cell: (p) => p.nama_ekspedisi },
  { key: "isi", label: "Isi", cell: (p) => <span className={quiet}>{p.isi_karung}</span> },
];

/** Shipments for laptop and desktop screens. */
export default function PengirimanTable({
  list,
  ...on
}: { list: Pengiriman[] } & PengirimanActionProps) {
  return (
    <DataTable
      caption="Pengiriman"
      columns={COLUMNS}
      rows={list}
      rowKey={(p) => p.id}
      rowProps={(p) => ({ "data-record": p.id })}
      actions={(p) => <PengirimanActions pengiriman={p} size="sm" {...on} />}
    />
  );
}
