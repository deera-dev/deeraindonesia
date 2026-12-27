import { Button, Modal } from "@deera/shared/components/aurum";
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
  const [karyawanId, setKaryawanId] = useState(card.karyawan_id ?? "");
  const [ganti, setGanti] = useState(!card.karyawan_id);
  const [jumlah, setJumlah] = useState(Number(card.qty) || 0);
  const rencana = Number(card.qty) || 0;
  const karyawan = karyawanList.find((k) => k.id === karyawanId);
  const nama = karyawan?.nama ?? card.karyawan_nama ?? "";

  function submit() {
    if (!karyawanId || jumlah <= 0) return;
    onConfirm({ cardId: card.id, karyawanId, karyawanNama: nama, qty: jumlah });
  }

  return (
    <Modal
      open
      title="Setor jahitan"
      onClose={onClose}
      footer={
        <Button
          className="w-full"
          variant="highlight"
          loading={receiving}
          disabled={!karyawanId || jumlah <= 0}
          onClick={submit}
        >
          Simpan setoran
        </Button>
      }
    >
      <div className="space-y-5">
        <p className="font-body text-base font-bold text-aurum-text text-center break-words">
          {card.kode_produk} · {card.size} · {cardWarnaLabel(card.warna)}
        </p>

        <div className="flex items-center justify-center gap-6">
          <button
            type="button"
            aria-label="Kurangi"
            onClick={() => setJumlah((n) => Math.max(0, n - 1))}
            className="w-12 h-12 rounded-full bg-aurum-surface-raised font-body text-2xl text-aurum-text"
          >
            −
          </button>
          <input
            aria-label="Jumlah disetor"
            type="number"
            inputMode="numeric"
            min="0"
            value={jumlah}
            onChange={(e) => setJumlah(Math.max(0, Number(e.target.value) || 0))}
            className="w-24 text-center bg-transparent font-body text-4xl font-extrabold text-aurum-text focus:outline-none"
          />
          <button
            type="button"
            aria-label="Tambah"
            onClick={() => setJumlah((n) => n + 1)}
            className="w-12 h-12 rounded-full bg-aurum-surface-raised font-body text-2xl text-aurum-text"
          >
            +
          </button>
        </div>
        <p
          className={`font-body text-sm text-center ${jumlah !== rencana ? "text-aurum-warning" : "text-aurum-text-muted"}`}
        >
          {jumlah !== rencana ? `Beda dari rencana ${rencana} pcs` : `Rencana ${rencana} pcs`}
        </p>

        {!ganti && card.karyawan_id ? (
          <div className="flex items-center justify-between rounded-xl bg-aurum-surface-raised px-4 py-3">
            <span className="font-body text-sm text-aurum-text">
              Dari <b>{nama}</b>
            </span>
            <button
              type="button"
              onClick={() => setGanti(true)}
              className="font-body text-sm font-bold text-aurum-accent"
            >
              Ganti
            </button>
          </div>
        ) : karyawanList.length === 0 ? (
          <p className="font-body text-sm text-aurum-text-muted">
            Belum ada karyawan tim Jahit yang aktif. Tambahkan dulu di Finance, menu Karyawan.
          </p>
        ) : (
          <div role="radiogroup" aria-label="Penjahit" className="flex flex-wrap gap-2">
            {karyawanList.map((k) => (
              <button
                key={k.id}
                type="button"
                role="radio"
                aria-checked={k.id === karyawanId}
                onClick={() => setKaryawanId(k.id)}
                className={`min-h-11 rounded-full px-4 font-body text-sm font-bold ${
                  k.id === karyawanId
                    ? "bg-aurum-accent text-aurum-on-accent"
                    : "bg-aurum-surface-raised text-aurum-text"
                }`}
              >
                {k.nama}
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
