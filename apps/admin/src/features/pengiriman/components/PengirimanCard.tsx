import { PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import type { Pengiriman } from "../schema";
import { fmtDate } from "../utils";
import PengirimanActions, { type PengirimanActionProps } from "./PengirimanActions";

export default function PengirimanCard({
  pengiriman: p,
  ...on
}: { pengiriman: Pengiriman } & PengirimanActionProps) {
  const contact = [p.no_telp_penerima, p.alamat].filter(Boolean).join(", ");
  return (
    <div data-record={p.id}>
      <PhotoRow
        showPhoto={false}
        title={p.nama_penerima}
        className="pl-4"
        action={<PengirimanActions pengiriman={p} {...on} />}
        footer={
          (contact || p.isi_karung) && (
            <div className="pt-1 pr-2">
              {contact && <RowMeta>{contact}</RowMeta>}
              {p.isi_karung && <RowMeta>Isi: {p.isi_karung}</RowMeta>}
            </div>
          )
        }
      >
        <RowMeta tone="strong">
          {p.jumlah_karung} karung · {p.nama_ekspedisi}
        </RowMeta>
        <RowMeta>{fmtDate(p.tanggal)}</RowMeta>
        <RowMeta>{p.pengiriman_no}</RowMeta>
      </PhotoRow>
    </div>
  );
}
