import { DataTable, type TableColumn, TableItem } from "@deera/shared/components/aurum";
import type { KeuanganRow, WeekRow } from "../schema";
import { fmtSigned } from "../utils";

type Row = KeuanganRow & { key: string; label: string };

function columns(firstLabel: string): TableColumn<Row>[] {
  return [
    {
      key: "label",
      label: firstLabel,
      cell: (r) => <TableItem note={`${r.count} transaksi`}>{r.label}</TableItem>,
    },
    {
      key: "omset",
      label: "Omset",
      align: "right",
      cell: (r) => (
        <span
          className={`whitespace-nowrap ${r.omset < 0 ? "text-aurum-danger" : "text-aurum-accent"}`}
        >
          {fmtSigned(r.omset)}
        </span>
      ),
    },
    {
      key: "keuntungan",
      label: "Keuntungan",
      align: "right",
      cell: (r) =>
        r.keuntungan !== 0 && (
          <span
            className={`whitespace-nowrap ${r.keuntungan < 0 ? "text-aurum-danger" : "text-aurum-success"}`}
          >
            {r.keuntungan < 0 ? "" : "+"}
            {fmtSigned(r.keuntungan)}
          </span>
        ),
    },
  ];
}

const WEEK_COLUMNS = columns("Minggu");
const DAY_COLUMNS = columns("Tanggal");

function Title({ children }: { children: string }) {
  return (
    <h2 className="px-1 pb-2 font-body text-base font-extrabold text-aurum-text">{children}</h2>
  );
}

/** Weeks and days beside each other, for wide screens. The picture to share has its own sheet. */
export default function KeuanganTables({
  days,
  weeks,
  rataMingguan,
  bestWeek,
}: {
  days: [string, KeuanganRow][];
  /** Left out when the period holds only one week. */
  weeks: WeekRow[] | null;
  rataMingguan: number;
  bestWeek: WeekRow | null;
}) {
  const dayRows: Row[] = days.map(([date, data]) => ({
    ...data,
    key: date,
    label: new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "short",
    }),
  }));

  return (
    <div className={`grid grid-cols-1 gap-6 items-start ${weeks ? "xl:grid-cols-2" : ""}`}>
      {weeks && (
        <section>
          <Title>Ringkasan Mingguan</Title>
          <div className="grid grid-cols-2 gap-3 pb-3">
            <div className="rounded-[22px] bg-aurum-surface px-4 py-3">
              <p className="text-sm text-aurum-text-muted">Rata-rata/Minggu</p>
              <p className="font-body text-lg font-bold text-aurum-accent">
                {fmtSigned(rataMingguan)}
              </p>
            </div>
            <div className="rounded-[22px] bg-aurum-surface px-4 py-3">
              <p className="text-sm text-aurum-text-muted">Minggu Terbaik</p>
              <p
                className={`font-body text-lg font-bold ${
                  bestWeek && bestWeek.omset < 0 ? "text-aurum-danger" : "text-aurum-success"
                }`}
              >
                {bestWeek ? fmtSigned(bestWeek.omset) : "—"}
              </p>
            </div>
          </div>
          <DataTable
            caption="Ringkasan mingguan"
            columns={WEEK_COLUMNS}
            rows={weeks}
            rowKey={(w) => w.key}
          />
        </section>
      )}
      {dayRows.length > 0 && (
        <section>
          <Title>Omset per Hari</Title>
          <DataTable
            caption="Omset per hari"
            columns={DAY_COLUMNS}
            rows={dayRows}
            rowKey={(d) => d.key}
          />
        </section>
      )}
    </div>
  );
}
