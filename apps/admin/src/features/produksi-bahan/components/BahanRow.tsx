import { PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import type { ReactNode } from "react";
import type { BahanItemRow } from "../schema";
import { dueNote, fmtDateShort, fmtJumlah, fmtRp } from "../utils";

/** One purchase or loan. The whole row opens it. */
export default function BahanRow({
  row,
  isPinjam,
  action,
  onOpen,
}: {
  row: BahanItemRow;
  isPinjam?: boolean;
  action?: ReactNode;
  onOpen: () => void;
}) {
  const due = dueNote(row);
  const perUnit = row.total_harga > 0 && row.jumlah > 0 && row.total_harga / row.jumlah;
  const isOut = row.arah_pinjam === "keluar";

  return (
    <PhotoRow
      compact
      photo={row.foto_url}
      title={row.nama_bahan}
      note={row.kode_bahan}
      onOpen={onOpen}
      openLabel={`Buka ${row.nama_bahan}, ${fmtRp(row.total_harga)}`}
      action={action}
    >
      <RowMeta tone="strong">{fmtRp(row.total_harga)}</RowMeta>
      <RowMeta>
        {fmtJumlah(row.jumlah)} {row.satuan}
        {perUnit ? `, ${fmtRp(Math.round(perUnit))}/${row.satuan}` : ""}
        {isPinjam && (row.jumlah_warna ?? 0) > 1 ? `, ${row.jumlah_warna} warna` : ""}
      </RowMeta>
      {isPinjam && (
        <RowMeta>
          {isOut
            ? `Dipinjam ${row.nama_peminjam || "-"}`
            : `Pinjam dari ${row.nama_pemberi || "-"}`}
        </RowMeta>
      )}
      {row.status_bayar === "lunas" ? (
        <RowMeta tone="success">Lunas</RowMeta>
      ) : (
        <RowMeta tone={due?.tone ?? "muted"}>
          {row.jatuh_tempo ? `Tempo ${fmtDateShort(row.jatuh_tempo)}` : "Tanpa jatuh tempo"}
          {due ? `, ${due.text.toLowerCase()}` : ""}
        </RowMeta>
      )}
      {row.catatan && <RowMeta truncate>{row.catatan}</RowMeta>}
      <span className="font-body text-sm font-bold text-aurum-accent underline underline-offset-2">
        Ubah
      </span>
    </PhotoRow>
  );
}
