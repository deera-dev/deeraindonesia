import { DataTable, OverflowMenu, type TableGroup } from "@deera/shared/components/aurum";
import { ubahColumn } from "../../../shared/components/ubahColumn";
import type { Karyawan } from "../schema";
import { rekeningText, timLabel, toggleItem } from "../utils";

interface KaryawanTableProps {
  byTim: [string, Karyawan[]][];
  onEdit: (k: Karyawan) => void;
  onToggleAktif: (k: Karyawan) => void;
}

/** Everyone under the heading of their team, for a laptop. */
export default function KaryawanTable({ byTim, onEdit, onToggleAktif }: KaryawanTableProps) {
  const groups: TableGroup<Karyawan>[] = byTim.map(([tim, rows]) => ({
    key: tim,
    label: timLabel(tim),
    aside: `${rows.length} orang`,
    rows,
  }));
  return (
    <DataTable
      caption="Karyawan"
      groups={groups}
      rowKey={(k) => k.id}
      rowProps={(k) => ({ "data-record": k.id })}
      dimmed={(k) => !k.aktif}
      onOpen={onEdit}
      openLabel={(k) => `Ubah ${k.nama}`}
      columns={[
        {
          key: "nama",
          label: "Nama",
          grow: true,
          cell: (k) => (
            <>
              {k.nama}
              {!k.aktif && (
                <span className="ml-1.5 text-sm font-semibold text-aurum-text-muted">
                  Non-aktif
                </span>
              )}
            </>
          ),
        },
        {
          key: "rekening",
          label: "Rekening",
          cell: (k) => {
            const rekening = rekeningText(k);
            return (
              <span className={`whitespace-nowrap ${rekening ? "" : "text-aurum-text-muted"}`}>
                {rekening || "Belum ada rekening"}
              </span>
            );
          },
        },
        ubahColumn(),
      ]}
      actions={(k) => (
        <OverflowMenu label={`Menu ${k.nama}`} items={[toggleItem(k, onToggleAktif)]} />
      )}
    />
  );
}
