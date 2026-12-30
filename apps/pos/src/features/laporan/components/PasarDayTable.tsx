import { DataTable, Modal, type TableColumn } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { useMemo } from "react";
import { longDate, type PasarDay, type PasarSummary, pasarSummary } from "../utils";
import PasarFigures from "./PasarFigures";

type DayRow = PasarDay & { summary: PasarSummary };

const dayDate = (day: PasarDay) => longDate(new Date(`${day.date}T00:00:00`));

const columns: TableColumn<DayRow>[] = [
  {
    key: "pasar",
    label: "Pasar",
    cell: (d) => (
      <span className="block min-w-[7rem] 2xl:min-w-[12rem]">{getMarketLabel(d.location)}</span>
    ),
  },
  { key: "tanggal", label: "Tanggal", grow: true, cell: dayDate },
  { key: "transaksi", label: "Transaksi", align: "right", cell: (d) => d.summary.transaksi },
  {
    key: "barang",
    label: "Barang",
    align: "right",
    priority: 2,
    cell: (d) => <span className="whitespace-nowrap">{d.summary.pcs} pcs</span>,
  },
  {
    key: "retur",
    label: "Retur",
    align: "right",
    priority: 3,
    cell: (d) =>
      d.summary.returCount > 0 && (
        <span className="whitespace-nowrap text-aurum-text-muted">
          {d.summary.returCount} retur, Rp {formatHarga(d.summary.totalRetur) || "0"}
        </span>
      ),
  },
  {
    key: "omset",
    label: "Omset",
    align: "right",
    cell: (d) => (
      <span className="block min-w-[8.5rem] whitespace-nowrap font-extrabold">
        Rp {formatHarga(d.summary.omset) || "0"}
      </span>
    ),
  },
];

/** Earlier market days on a laptop, with the figures of one day beside them. */
export default function PasarDayTable({
  days,
  openKey,
  onOpen,
}: {
  days: PasarDay[];
  openKey: string | null;
  onOpen: (key: string | null) => void;
}) {
  const rows = useMemo<DayRow[]>(
    () => days.map((d) => ({ ...d, summary: pasarSummary(d.rows, d.location) })),
    [days],
  );
  const opened = rows.find((d) => d.key === openKey);

  return (
    <>
      <DataTable
        caption="Hari pasar sebelumnya"
        columns={columns}
        rows={rows}
        rowKey={(d) => d.key}
        onOpen={(d) => onOpen(d.key)}
        openLabel={(d) => `Buka ${getMarketLabel(d.location)}, ${dayDate(d)}`}
        selectedKey={openKey}
      />
      <Modal
        open={!!opened}
        dock
        compact
        closeOnBack
        title={opened ? getMarketLabel(opened.location) : ""}
        subtitle={opened && dayDate(opened)}
        onClose={() => onOpen(null)}
      >
        {opened && (
          <div className="[&_.grid]:!grid-cols-1 [&_.grid>*]:!bg-aurum-bg">
            <PasarFigures summary={opened.summary} />
          </div>
        )}
      </Modal>
    </>
  );
}
