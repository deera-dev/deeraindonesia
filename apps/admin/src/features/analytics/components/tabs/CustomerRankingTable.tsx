import { DataTable, type TableColumn } from "@deera/shared/components/aurum";
import { useMemo } from "react";
import type { useAnalyticsCustomers } from "../../hooks";
import { fmtNumber, fmtRpShort } from "../../utils";

type Ranking = ReturnType<typeof useAnalyticsCustomers>["ranking"];
type Row = Ranking[number] & { rank: number };

const COLUMNS: TableColumn<Row>[] = [
  {
    key: "nama",
    label: "Pelanggan",
    cell: (c) => (
      <span className="flex items-center gap-2.5">
        <span className="flex-shrink-0 min-w-6 h-6 px-1 rounded-full bg-aurum-bg text-aurum-text-muted text-sm font-bold flex items-center justify-center">
          {c.rank}
        </span>
        {c.nama}
      </span>
    ),
  },
  {
    key: "revenue",
    label: "Penjualan",
    align: "right",
    cell: (c) => <Num>{fmtRpShort(c.revenue)}</Num>,
  },
  {
    key: "profit",
    label: "Keuntungan",
    align: "right",
    cell: (c) => <Num className="text-aurum-accent">{fmtRpShort(c.profit)}</Num>,
  },
  { key: "qty", label: "Jumlah Beli", align: "right", cell: (c) => <Num>{fmtNumber(c.qty)}</Num> },
  {
    key: "transaksi",
    label: "Transaksi",
    align: "right",
    cell: (c) => <Num>{fmtNumber(c.jumlahTransaksi)}</Num>,
  },
];

function Num({ children, className = "" }: { children: string; className?: string }) {
  return <span className={`block min-w-[110px] ${className}`}>{children}</span>;
}

export default function CustomerRankingTable({ ranking }: { ranking: Ranking }) {
  const rows = useMemo(() => ranking.map((c, i) => ({ ...c, rank: i + 1 })), [ranking]);
  return (
    <DataTable
      caption="Ranking pelanggan"
      columns={COLUMNS}
      rows={rows}
      rowKey={(c) => String(c.pelangganId)}
    />
  );
}
