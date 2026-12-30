import { Button, DataTable, PhotoThumb, RowMeta, TableItem } from "@deera/shared/components/aurum";
import type { CmtFullKirimRow, CmtSetoranFullRow } from "../schema";
import { fmtRp, fmtTanggal, namaWarna } from "../utils";

const nowrap = "whitespace-nowrap";

export function perSize(row: CmtSetoranFullRow): string[] {
  const sizes = new Map<string, string[]>();
  for (const it of row.items ?? []) {
    sizes.set(it.size, [...(sizes.get(it.size) ?? []), `${namaWarna(it.warna)} ${it.qty}`]);
  }
  return [...sizes].map(([size, list]) => `${size}: ${list.join(", ")}`);
}

/** Fabric that was sent to a vendor, on a laptop. */
export function BahanKirimTable({
  rows,
  onDelete,
}: {
  rows: CmtFullKirimRow[];
  onDelete: (id: string) => void;
}) {
  return (
    <DataTable
      caption="Bahan dikirim"
      rows={rows}
      rowKey={(r) => r.id}
      rowProps={(r) => ({ "data-record": r.id })}
      columns={[
        { key: "vendor", label: "Vendor", cell: (r) => <TableItem>{r.nama_vendor}</TableItem> },
        {
          key: "bahan",
          label: "Bahan",
          grow: true,
          cell: (r) =>
            (r.bahan ?? []).map((b, i) => (
              <RowMeta key={`${b.nama_bahan}-${i}`} tone="strong">
                {b.nama_bahan}, {b.jumlah} {b.satuan}
              </RowMeta>
            )),
        },
        {
          key: "kirim",
          label: "Dikirim",
          cell: (r) => <span className={nowrap}>{fmtTanggal(r.tanggal_kirim)}</span>,
        },
        {
          key: "balik",
          label: "Balik",
          cell: (r) => <span className={nowrap}>{fmtTanggal(r.estimasi_selesai)}</span>,
        },
      ]}
      actions={(r) => (
        <Button
          size="sm"
          variant="ghost"
          aria-label={`Hapus kiriman bahan ${r.nama_vendor}`}
          onClick={() => onDelete(r.id)}
        >
          Hapus
        </Button>
      )}
    />
  );
}

/** Finished goods that came back from a vendor, on a laptop. */
export function SetoranFullTable({
  rows,
  photoOf,
}: {
  rows: CmtSetoranFullRow[];
  photoOf: (kode: string) => string | null | undefined;
}) {
  return (
    <DataTable
      caption="Barang diterima"
      rows={rows}
      rowKey={(r) => r.id}
      rowProps={(r) => ({ "data-record": r.id })}
      columns={[
        {
          key: "kode",
          label: "Kode",
          cell: (r) => (
            <TableItem photo={<PhotoThumb photo={photoOf(r.kode_produk)} tiny />}>
              <span className={nowrap}>{r.kode_produk}</span>
            </TableItem>
          ),
        },
        { key: "vendor", label: "Vendor", cell: (r) => r.nama_vendor },
        {
          key: "tanggal",
          label: "Diterima",
          cell: (r) => <span className={nowrap}>{fmtTanggal(r.tanggal_setor)}</span>,
        },
        {
          key: "isi",
          label: "Isi",
          grow: true,
          cell: (r) => perSize(r).map((line) => <RowMeta key={line}>{line}</RowMeta>),
        },
        {
          key: "upah",
          label: "Upah",
          align: "right",
          cell: (r) => <span className={`font-extrabold ${nowrap}`}>{fmtRp(r.total_upah)}</span>,
        },
      ]}
    />
  );
}
