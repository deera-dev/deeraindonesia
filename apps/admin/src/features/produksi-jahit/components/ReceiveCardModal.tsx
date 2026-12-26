import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useState } from "react";
import type { JahitCard, KaryawanJahit } from "../schema";
import { cardWarnaLabel } from "../utils";

export default function ReceiveCardModal({
  card,
  karyawanList,
  onConfirm,
  onClose,
  receiving,
}: {
  card: JahitCard;
  karyawanList: KaryawanJahit[];
  onConfirm: (params: {
    cardId: string;
    karyawanId: string;
    karyawanNama: string;
    qty: number;
  }) => void;
  onClose: () => void;
  receiving: boolean;
}) {
  useBackButtonClose(true, onClose);
  const [karyawanId, setKaryawanId] = useState(card.karyawan_id ?? "");
  const [jumlah, setJumlah] = useState(String(card.qty ?? ""));

  const jumlahNum = Number(jumlah) || 0;
  const beda = jumlahNum !== (Number(card.qty) || 0);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!karyawanId || jumlahNum <= 0) return;
    const karyawan = karyawanList.find((k) => k.id === karyawanId);
    onConfirm({ cardId: card.id, karyawanId, karyawanNama: karyawan?.nama ?? "", qty: jumlahNum });
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative bg-aurum-surface w-full max-w-sm h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl"
      >
        <div className="shrink-0 flex items-center justify-between px-4 py-4 border-b border-aurum-border">
          <div>
            <h2 className="font-body text-sm text-aurum-text">Terima Jahitan</h2>
            <p className="text-[11px] text-aurum-text-muted mt-0.5">
              {card.kode_produk} · {card.size} · {cardWarnaLabel(card.warna)} · rencana {card.qty}{" "}
              pcs
            </p>
          </div>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-xl leading-none transition"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-body text-aurum-text-muted mb-1">Penjahit</label>
            {karyawanList.length === 0 ? (
              <p className="text-xs text-aurum-text-muted">
                Belum ada karyawan tim Jahit yang aktif. Tambahkan dulu di Finance &rarr; Karyawan.
              </p>
            ) : (
              <select
                value={karyawanId}
                onChange={(e) => setKaryawanId(e.target.value)}
                className="w-full px-3 py-2.5 bg-aurum-surface border border-aurum-border text-aurum-text text-sm focus:outline-none focus:border-aurum-accent transition"
              >
                <option value="">— Pilih penjahit —</option>
                {karyawanList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-body text-aurum-text-muted mb-1">
              Jumlah Diterima (pcs)
            </label>
            <input
              type="number"
              min="0"
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              className="w-full px-3 py-2.5 bg-aurum-surface border border-aurum-border text-aurum-text text-sm focus:outline-none focus:border-aurum-accent transition"
            />
            {beda && (
              <p className="text-[11px] text-aurum-warning">
                ⚠ Beda dari rencana ({card.qty} pcs) — kartu akan disimpan dengan jumlah ini.
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0 border-t border-aurum-border px-4 py-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={receiving}
            className="flex-1 py-2.5 border border-aurum-border text-xs font-body text-aurum-text-muted hover:text-aurum-text transition disabled:opacity-40"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={receiving || !karyawanId || jumlahNum <= 0}
            className="flex-[2] py-2.5 bg-aurum-accent text-aurum-on-accent text-xs font-body hover:bg-aurum-accent-hover disabled:opacity-50 transition"
          >
            {receiving ? "Menyimpan..." : "Konfirmasi Terima"}
          </button>
        </div>
      </form>
    </div>
  );
}
