import { DataTable, type TableColumn } from "@deera/shared/components/aurum";
import WaButton from "../../../shared/components/WaButton";
import type { CalonCustomer } from "../schema";

const COLUMNS: TableColumn<CalonCustomer>[] = [
  {
    key: "nama",
    label: "Nama",
    cell: (c) => <span className="block min-w-[200px] break-words">{c.nama}</span>,
  },
  {
    key: "no_hp",
    label: "No HP",
    cell: (c) => (
      <span className={`whitespace-nowrap ${c.no_hp ? "" : "text-aurum-text-muted"}`}>
        {c.no_hp || "Belum ada no HP"}
      </span>
    ),
  },
  {
    key: "catatan",
    label: "Catatan",
    grow: true,
    cell: (c) => <span className="text-aurum-text-muted">{c.catatan}</span>,
  },
];

export default function CalonCustomerTable({
  rows,
  selectedId,
  onEdit,
}: {
  rows: CalonCustomer[];
  selectedId?: string | null;
  onEdit: (row: CalonCustomer) => void;
}) {
  return (
    <DataTable
      caption="Daftar calon pelanggan"
      columns={COLUMNS}
      rows={rows}
      rowKey={(c) => c.id}
      selectedKey={selectedId}
      onOpen={onEdit}
      openLabel={(c) => `Ubah ${c.nama}`}
      rowProps={(c) => ({ "data-record": c.id })}
      actions={(c) => <WaButton nama={c.nama} noHp={c.no_hp} />}
    />
  );
}
