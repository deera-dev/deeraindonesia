import type { JahitCard as JahitCardType } from "../schema";
import { cardWarnaLabel } from "../utils";

export default function JahitCard({
  card,
  showKode = true,
  onUnassign,
  onMarkDone,
  onPrint,
  onReceive,
}: {
  card: JahitCardType;
  showKode?: boolean;
  onUnassign?: (card: JahitCardType) => void;
  onMarkDone?: (card: JahitCardType) => void;
  onPrint?: (card: JahitCardType) => void;
  onReceive?: (card: JahitCardType) => void;
}) {
  const tukangPotong = card.produksi_batch?.tukang_potong_nama;

  return (
    <div className="bg-aurum-surface border border-aurum-border p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        {showKode ? (
          <div className="min-w-0">
            <p className="font-semibold text-sm text-aurum-text">{card.kode_produk}</p>
            <p className="text-xs text-aurum-text-muted truncate">{card.nama_produk}</p>
          </div>
        ) : (
          <div />
        )}
        <p className="shrink-0 text-xs font-semibold text-aurum-accent">{card.qty} pcs</p>
      </div>

      <p className="text-xs text-aurum-text">
        {card.size} · {cardWarnaLabel(card.warna)}
      </p>

      {tukangPotong && (
        <p className="text-xs text-aurum-text-muted">
          T.Potong: <span className="font-medium text-aurum-text">{tukangPotong}</span>
        </p>
      )}

      {card.karyawan_nama && (
        <p className="text-xs text-aurum-text-muted">
          Penjahit: <span className="font-medium text-aurum-text">{card.karyawan_nama}</span>
        </p>
      )}

      {onPrint && (
        <button
          type="button"
          onClick={() => onPrint(card)}
          className="w-full py-1.5 text-[11px] font-body text-aurum-text border border-aurum-border hover:border-aurum-accent hover:text-aurum-accent transition"
        >
          🖶 Cetak Kartu
        </button>
      )}

      {onReceive && card.status !== "ready_finishing" && (
        <button
          type="button"
          onClick={() => onReceive(card)}
          className="w-full py-1.5 text-[11px] font-body text-aurum-accent border border-aurum-accent/50 hover:bg-aurum-accent/10 transition"
        >
          ✓ Terima tanpa scan
        </button>
      )}

      {card.status === "ready_finishing" && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-body text-aurum-success">✓ Sudah diterima</p>
          <button
            type="button"
            onClick={() => onMarkDone?.(card)}
            className="w-full py-2 text-xs font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition"
          >
            → Tandai Selesai
          </button>
          <button
            type="button"
            onClick={() => onUnassign?.(card)}
            className="text-[11px] font-body text-aurum-danger hover:text-aurum-danger transition"
          >
            ↩ Batalkan Terima
          </button>
        </div>
      )}
    </div>
  );
}
