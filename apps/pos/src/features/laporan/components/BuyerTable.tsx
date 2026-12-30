import { DataTable, type TableColumn } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import type { BuyerTotal } from "../utils";

const columns: TableColumn<BuyerTotal>[] = [
  { key: "nama", label: "Pembeli", grow: true, cell: (b) => b.nama },
  {
    key: "hp",
    label: "No HP",
    priority: 2,
    cell: (b) => <span className="whitespace-nowrap">{b.hp}</span>,
  },
  { key: "transaksi", label: "Transaksi", align: "right", cell: (b) => b.count },
  {
    key: "total",
    label: "Belanja",
    align: "right",
    cell: (b) => (
      <span className="block min-w-[8.5rem] whitespace-nowrap font-extrabold">
        Rp {formatHarga(b.total) || "0"}
      </span>
    ),
  },
];

/** Biggest buyers on a laptop. Phones keep PhotoRow. */
export default function BuyerTable({
  buyers,
  openKey,
  onOpen,
}: {
  buyers: BuyerTotal[];
  openKey: string | null;
  onOpen: (buyer: BuyerTotal) => void;
}) {
  return (
    <DataTable
      caption="Belanja terbanyak"
      columns={columns}
      rows={buyers}
      rowKey={(b) => b.key}
      onOpen={onOpen}
      openLabel={(b) => `Riwayat belanja ${b.nama}`}
      selectedKey={openKey}
    />
  );
}
