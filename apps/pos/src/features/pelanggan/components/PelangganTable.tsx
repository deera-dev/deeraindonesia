import { DataTable, type TableColumn } from "@deera/shared/components/aurum";
import type { LocalPelanggan } from "../../../lib/db";
import PelangganActions from "./PelangganActions";

const columns: TableColumn<LocalPelanggan>[] = [
  {
    key: "nama",
    label: "Nama",
    cell: (p) => <span className="block min-w-[11rem] 2xl:min-w-[16rem]">{p.nama}</span>,
  },
  {
    key: "hp",
    label: "No HP",
    cell: (p) => (
      <span className="block min-w-[8.5rem] 2xl:min-w-[12rem] whitespace-nowrap">{p.no_hp}</span>
    ),
  },
  { key: "alamat", label: "Alamat", grow: true, cell: (p) => p.alamat },
];

/** Customers on a laptop. Phones keep PhotoRow. */
export default function PelangganTable({
  pelanggan,
  openId,
  onOpen,
  onEdit,
}: {
  pelanggan: LocalPelanggan[];
  openId: string | null;
  onOpen: (pelanggan: LocalPelanggan) => void;
  onEdit: (pelanggan: LocalPelanggan) => void;
}) {
  return (
    <DataTable
      caption="Daftar pelanggan"
      columns={columns}
      rows={pelanggan}
      rowKey={(p) => p.id}
      onOpen={onOpen}
      openLabel={(p) => `Riwayat belanja ${p.nama}`}
      selectedKey={openId}
      actions={(p) => <PelangganActions pelanggan={p} onEdit={() => onEdit(p)} />}
    />
  );
}
