import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useState } from "react";
import type { BahanOption } from "../schema";
import { fmtRp } from "../utils";

export default function BahanPickerModal({
  options,
  onSelect,
  onClose,
}: {
  options: BahanOption[];
  onSelect: (o: BahanOption) => void;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const [q, setQ] = useState("");
  const filtered = options.filter(
    (o) =>
      o._label.toLowerCase().includes(q.toLowerCase()) ||
      (o.kode_bahan ?? "").toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-sm h-[100dvh] md:h-auto md:max-h-[85dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="p-4 border-b border-aurum-border">
          <p className="font-body text-xs text-aurum-text mb-2">Pilih Bahan</p>
          <input
            autoFocus
            type="text"
            placeholder="Cari nama atau kode..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full px-3 py-2 bg-aurum-surface border border-aurum-border text-aurum-text text-sm focus:outline-none focus:border-aurum-accent"
          />
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-aurum-border">
          {filtered.length === 0 && (
            <p className="p-4 text-sm text-aurum-text-muted text-center">Tidak ditemukan.</p>
          )}
          {filtered.map((o) => (
            <button
              key={`${o._type}-${o.id}`}
              onClick={() => onSelect(o)}
              className="w-full text-left px-4 py-3 hover:bg-aurum-surface-raised transition"
            >
              <p className="text-sm text-aurum-text">{o.nama_bahan}</p>
              <p className="text-xs text-aurum-text-muted">
                {o._type === "pinjam" ? "Pinjam" : "Beli"} · {fmtRp(o.harga_satuan)}/{o.satuan}
                {o.kode_bahan ? ` · ${o.kode_bahan}` : ""}
              </p>
            </button>
          ))}
        </div>
        <div className="p-3 border-t border-aurum-border">
          <button
            onClick={onClose}
            className="w-full py-2.5 font-body text-xs border border-aurum-border text-aurum-text-muted hover:text-aurum-text transition"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
