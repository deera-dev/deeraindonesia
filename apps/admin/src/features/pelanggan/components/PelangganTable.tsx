import { DataTable, type TableColumn } from "@deera/shared/components/aurum";
import WaButton from "../../../shared/components/WaButton";
import type { Pelanggan } from "../schema";

const COLUMNS: TableColumn<Pelanggan>[] = [
  {
    key: "nama",
    label: "Nama",
    cell: (p) => <span className="block min-w-[200px] break-words">{p.nama}</span>,
  },
  {
    key: "no_hp",
    label: "No HP",
    cell: (p) => <span className="whitespace-nowrap">{p.no_hp}</span>,
  },
  {
    key: "alamat",
    label: "Alamat",
    priority: 2,
    grow: true,
    cell: (p) => <span className="text-aurum-text-muted">{p.alamat}</span>,
  },
];

export default function PelangganTable({
  pelanggan,
  selectedId,
  onOpen,
}: {
  pelanggan: Pelanggan[];
  selectedId?: string | null;
  onOpen: (p: Pelanggan) => void;
}) {
  return (
    <DataTable
      caption="Daftar pelanggan"
      columns={COLUMNS}
      rows={pelanggan}
      rowKey={(p) => p.id}
      selectedKey={selectedId}
      onOpen={onOpen}
      actions={(p) => <WaButton nama={p.nama} noHp={p.no_hp} />}
    />
  );
}
