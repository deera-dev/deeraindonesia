import { Button, Modal } from "@deera/shared/components/aurum";
import { useState } from "react";
import type { JahitCard, KaryawanJahit } from "../schema";
import { cardWarnaLabel, groupCardsByWarna } from "../utils";

export default function BagikanModal({
  cards,
  karyawanList,
  defaultKaryawanId,
  busy,
  onConfirm,
  onClose,
}: {
  cards: JahitCard[];
  karyawanList: KaryawanJahit[];
  defaultKaryawanId?: string | null;
  busy: boolean;
  onConfirm: (params: { cardIds: string[]; karyawan: KaryawanJahit }) => void;
  onClose: () => void;
}) {
  const [karyawanId, setKaryawanId] = useState(
    defaultKaryawanId && karyawanList.some((k) => k.id === defaultKaryawanId)
      ? defaultKaryawanId
      : "",
  );
  const [picked, setPicked] = useState<string[]>(cards.map((c) => c.id));
  const karyawan = karyawanList.find((k) => k.id === karyawanId);
  const warnaRows = groupCardsByWarna(cards);
  const kodes = [...new Set(cards.map((c) => c.kode_produk))];
  const toggle = (ids: string[]) =>
    setPicked((p) =>
      ids.every((id) => p.includes(id))
        ? p.filter((x) => !ids.includes(x))
        : [...new Set([...p, ...ids])],
    );
  const pickedQty = cards
    .filter((c) => picked.includes(c.id))
    .reduce((s, c) => s + (Number(c.qty) || 0), 0);

  return (
    <Modal
      open
      title={kodes.length === 1 ? `Bagikan ${kodes[0]}` : "Bagikan ke penjahit"}
      onClose={onClose}
      footer={
        <Button
          className="w-full"
          loading={busy}
          disabled={!karyawan || picked.length === 0}
          onClick={() => karyawan && onConfirm({ cardIds: picked, karyawan })}
        >
          {karyawan ? `Bagikan ke ${karyawan.nama}` : "Pilih penjahit dulu"}
        </Button>
      }
    >
      <div className="space-y-4">
        {karyawanList.length === 0 ? (
          <p className="font-body text-sm text-aurum-text-muted">
            Belum ada karyawan tim Jahit yang aktif. Tambahkan dulu di Finance, menu Karyawan.
          </p>
        ) : (
          <div role="radiogroup" aria-label="Penjahit" className="flex flex-wrap gap-2">
            {karyawanList.map((k) => {
              const on = k.id === karyawanId;
              return (
                <button
                  key={k.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setKaryawanId(k.id)}
                  className={`min-h-11 rounded-full px-4 font-body text-sm font-bold ${
                    on
                      ? "bg-aurum-accent text-aurum-on-accent"
                      : "bg-aurum-surface-raised text-aurum-text"
                  }`}
                >
                  {k.nama}
                </button>
              );
            })}
          </div>
        )}
        {warnaRows.length > 1 && (
          <div className="space-y-1">
            <p className="font-body text-xs text-aurum-text-muted">
              {picked.length} kartu · {pickedQty} pcs. Hapus centang warna yang tidak ikut.
            </p>
            <ul className="space-y-1" aria-label="Warna yang dibagikan">
              {warnaRows.map((w) => {
                const ids = w.cards.map((c) => c.id);
                return (
                  <li key={w.key}>
                    <label className="flex items-center gap-3 rounded-xl bg-aurum-surface-raised px-3 py-2">
                      <input
                        type="checkbox"
                        checked={ids.every((id) => picked.includes(id))}
                        onChange={() => toggle(ids)}
                        className="w-5 h-5 accent-aurum-accent"
                      />
                      <span className="flex-1 min-w-0 flex flex-col">
                        <span className="font-body text-sm font-bold text-aurum-text break-words">
                          {kodes.length > 1 ? `${w.kode} · ` : ""}
                          {cardWarnaLabel(w.warna)}
                        </span>
                        <span className="font-body text-xs text-aurum-text-muted break-words">
                          {w.sizes.join(", ")}
                        </span>
                      </span>
                      <span className="shrink-0 font-body text-xs text-aurum-text-muted">
                        {w.totalQty} pcs
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {warnaRows.length === 1 && cards.length > 1 && (
          <p className="font-body text-sm text-aurum-text">
            {cardWarnaLabel(warnaRows[0]!.warna)} · {warnaRows[0]!.sizes.join(", ")} ·{" "}
            {warnaRows[0]!.totalQty} pcs
          </p>
        )}
        {cards.length === 1 && (
          <p className="font-body text-sm text-aurum-text">
            {cards[0]!.kode_produk} · {cards[0]!.size} · {cardWarnaLabel(cards[0]!.warna)} ·{" "}
            {cards[0]!.qty} pcs
          </p>
        )}
      </div>
    </Modal>
  );
}
