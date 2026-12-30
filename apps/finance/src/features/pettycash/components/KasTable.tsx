import { DataTable } from "@deera/shared/components/aurum";
import { ubahColumn } from "../../../shared/components/ubahColumn";
import { fmtRp } from "../../../shared/lib/format";
import type { Pettycash } from "../schema";
import { groupPerHari, labelHari } from "../utils";
import { signed } from "./HariPettycash";

const titleOf = (r: Pettycash) => r.keterangan || r.kategori;

interface KasTableProps {
  rows: Pettycash[];
  today: string;
  onOpen: (r: Pettycash) => void;
}

/** The cash book on a laptop: money in and money out each have their own column. */
export default function KasTable({ rows, today, onOpen }: KasTableProps) {
  return (
    <DataTable
      caption="Transaksi kas"
      groups={groupPerHari(rows).map((hari) => ({
        key: hari.tanggal,
        label: labelHari(hari.tanggal, today),
        aside: signed(hari.net),
        rows: hari.rows,
      }))}
      rowKey={(r) => r.id}
      rowProps={(r) => ({ "data-record": r.id })}
      onOpen={onOpen}
      openLabel={(r) => `Ubah ${titleOf(r)}, ${fmtRp(r.jumlah)}`}
      columns={[
        { key: "keterangan", label: "Keterangan", grow: true, cell: titleOf },
        {
          key: "kategori",
          label: "Kategori",
          cell: (r) => (
            <span className="whitespace-nowrap text-aurum-text-muted">
              {r.jenis === "isi" ? "Isi saldo" : r.kategori}
            </span>
          ),
        },
        {
          key: "masuk",
          label: "Masuk",
          align: "right",
          cell: (r) =>
            r.jenis === "isi" && (
              <span className="font-extrabold whitespace-nowrap text-aurum-success">
                {signed(r.jumlah)}
              </span>
            ),
        },
        {
          key: "keluar",
          label: "Keluar",
          align: "right",
          cell: (r) =>
            r.jenis !== "isi" && (
              <span className="font-extrabold whitespace-nowrap">{signed(-r.jumlah)}</span>
            ),
        },
        ubahColumn(),
      ]}
    />
  );
}
