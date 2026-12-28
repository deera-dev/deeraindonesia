import type { Pengiriman } from "../schema";
import { fmtDate } from "../utils";

export default function PengirimanCard({
  pengiriman,
  onSuratJalan,
  onEdit,
  onDelete,
}: {
  pengiriman: Pengiriman;
  onSuratJalan: (pengiriman: Pengiriman) => void;
  onEdit: (pengiriman: Pengiriman) => void;
  onDelete: (pengiriman: Pengiriman) => void;
}) {
  return (
    <div
      data-record={pengiriman.id}
      className="bg-aurum-surface border border-transparent overflow-hidden"
    >
      <div className="px-4 py-3 flex items-start justify-between gap-3 border-b border-aurum-border">
        <div className="min-w-0">
          <span className="font-mono text-sm font-bold text-aurum-text">
            {pengiriman.pengiriman_no}
          </span>
          <p className="text-xs text-aurum-text-muted mt-1">{fmtDate(pengiriman.tanggal)}</p>
        </div>
        <span className="text-xs px-2 py-0.5 border font-semibold tracking-wide text-aurum-text-muted border-aurum-border flex-shrink-0">
          {pengiriman.nama_ekspedisi}
        </span>
      </div>

      <div className="px-4 py-2.5 space-y-1 text-sm">
        <div className="flex justify-between items-center">
          <span className="text-aurum-text-muted/70 text-xs tracking-wide">Penerima</span>
          <span className="text-aurum-text font-semibold">{pengiriman.nama_penerima}</span>
        </div>
        {pengiriman.no_telp_penerima && (
          <div className="flex justify-between items-center">
            <span className="text-aurum-text-muted/70 text-xs tracking-wide">No. Telp</span>
            <span className="text-aurum-text">{pengiriman.no_telp_penerima}</span>
          </div>
        )}
        {pengiriman.alamat && (
          <div className="flex justify-between items-start gap-3">
            <span className="text-aurum-text-muted/70 text-xs tracking-wide flex-shrink-0">
              Alamat
            </span>
            <span className="text-aurum-text text-right">{pengiriman.alamat}</span>
          </div>
        )}
        <div className="flex justify-between items-center">
          <span className="text-aurum-text-muted/70 text-xs tracking-wide">Jumlah Karung</span>
          <span className="text-aurum-text font-bold">{pengiriman.jumlah_karung} KARUNG</span>
        </div>
        {pengiriman.isi_karung && (
          <p className="text-xs text-aurum-text-muted italic pt-1">{pengiriman.isi_karung}</p>
        )}
      </div>

      <div className="border-t border-aurum-border px-4 py-2.5 flex items-center gap-3">
        <button
          onClick={() => onSuratJalan(pengiriman)}
          className="text-xs text-aurum-text-muted hover:text-aurum-accent transition font-medium tracking-wide"
        >
          Surat Jalan
        </button>
        <span className="text-aurum-border">|</span>
        <button
          onClick={() => onEdit(pengiriman)}
          className="text-xs text-aurum-accent hover:text-aurum-accent transition font-medium tracking-wide"
        >
          Edit
        </button>
        <button
          onClick={() => onDelete(pengiriman)}
          className="ml-auto text-aurum-text-muted/70 hover:text-aurum-danger transition text-base"
          title="Hapus pengiriman"
        >
          🗑
        </button>
      </div>
    </div>
  );
}
