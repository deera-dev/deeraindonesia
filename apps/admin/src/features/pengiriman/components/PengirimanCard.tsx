import { Button, OverflowMenu, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import type { Pengiriman } from "../schema";
import { fmtDate } from "../utils";

export default function PengirimanCard({
  pengiriman: p,
  onSuratJalan,
  onEdit,
  onDelete,
}: {
  pengiriman: Pengiriman;
  onSuratJalan: (pengiriman: Pengiriman) => void;
  onEdit: (pengiriman: Pengiriman) => void;
  onDelete: (pengiriman: Pengiriman) => void;
}) {
  const contact = [p.no_telp_penerima, p.alamat].filter(Boolean).join(", ");
  return (
    <div data-record={p.id}>
      <PhotoRow
        showPhoto={false}
        title={p.nama_penerima}
        className="pl-4"
        action={
          <>
            <Button variant="outline" onClick={() => onSuratJalan(p)}>
              Surat Jalan
            </Button>
            <OverflowMenu
              label={`Menu ${p.pengiriman_no}`}
              items={[
                { key: "edit", label: "Edit", onClick: () => onEdit(p) },
                { key: "hapus", label: "Hapus", onClick: () => onDelete(p), destructive: true },
              ]}
            />
          </>
        }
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
