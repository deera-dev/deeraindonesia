import { Button, DataTable } from "@deera/shared/components/aurum";
import { fmtRp } from "../../../shared/lib/format";
import type { Kasbon } from "../schema";
import { persenTerbayar, perubahanTerakhir } from "../utils";
import Terbayar from "./Terbayar";

const namaOf = (k: Kasbon) => k.karyawan?.nama ?? "—";
const line = "whitespace-nowrap";

interface KasbonTableProps {
  rows: Kasbon[];
  openId: string | null;
  onOpen: (k: Kasbon) => void;
  onCicilan: (k: Kasbon) => void;
}

/** KasbonCard for a laptop: who owes what, in columns. */
export default function KasbonTable({ rows, openId, onOpen, onCicilan }: KasbonTableProps) {
  return (
    <DataTable
      caption="Kasbon"
      rows={rows}
      rowKey={(k) => k.id}
      rowProps={(k) => ({ "data-record": k.id })}
      selectedKey={openId}
      onOpen={onOpen}
      openLabel={(k) => `Riwayat kasbon ${namaOf(k)}`}
      columns={[
        {
          key: "nama",
          label: "Nama",
          cell: (k) => (
            <span className={`${line} [[data-dock]_&]:whitespace-normal`}>{namaOf(k)}</span>
          ),
        },
        {
          key: "pinjam",
          label: "Pinjam",
          align: "right",
          priority: 2,
          cell: (k) => <span className={line}>{fmtRp(k.jumlah)}</span>,
        },
        {
          key: "dibayar",
          label: "Sudah dibayar",
          cell: (k) => (
            <span className="flex items-center gap-2">
              <Terbayar k={k} className="w-16 xl:w-24 2xl:w-40 shrink-0" />
              <span className="w-10 text-sm text-aurum-text-muted">{persenTerbayar(k)}%</span>
            </span>
          ),
        },
        {
          key: "sisa",
          label: "Sisa",
          align: "right",
          cell: (k) =>
            k.status === "lunas" ? (
              <span className="font-extrabold text-aurum-success">Lunas</span>
            ) : (
              <span className={`font-extrabold ${line}`}>{fmtRp(k.sisa)}</span>
            ),
        },
        {
          key: "terakhir",
          label: "Terakhir",
          priority: 3,
          grow: true,
          cell: (k) => (
            <span className={`pl-4 ${line} text-aurum-text-muted`}>{perubahanTerakhir(k)}</span>
          ),
        },
      ]}
      actions={(k) =>
        k.status !== "lunas" && (
          <Button size="sm" aria-label={`Bayar kasbon ${namaOf(k)}`} onClick={() => onCicilan(k)}>
            Bayar
          </Button>
        )
      }
    />
  );
}
