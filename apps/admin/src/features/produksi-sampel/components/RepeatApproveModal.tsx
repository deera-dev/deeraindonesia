import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useState } from "react";
import type { Sampel } from "../schema";

export default function RepeatApproveModal({
  sampel,
  fotos,
  onConfirm,
  onClose,
  saving,
}: {
  sampel: Sampel;
  fotos: string[];
  onConfirm: (catatan: string) => void;
  onClose: () => void;
  saving: boolean;
}) {
  useBackButtonClose(true, onClose);
  const [catatan, setCatatan] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <h2 className="font-body text-sm text-aurum-text">Setujui Produksi Ulang</h2>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            className="text-xl leading-none text-aurum-text-muted hover:text-aurum-text"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <p className="text-sm text-aurum-text">
            <strong>{sampel.nama}</strong> mengikuti produk{" "}
            <span className="font-mono text-aurum-accent">{sampel.repeat_dari_kode ?? "jadi"}</span>
            . Tidak perlu membuat sampel baru — foto produk jadi dipakai untuk Work Order.
          </p>
          {fotos.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {fotos.slice(0, 3).map((u) => (
                <img
                  key={u}
                  src={cldUrl(u, { width: 160, height: 210, crop: "fill" })}
                  alt=""
                  className="w-20 h-28 object-cover border border-aurum-border"
                />
              ))}
            </div>
          )}
          <div>
            <label className="block font-body text-xs text-aurum-text mb-1">
              Catatan (opsional)
            </label>
            <textarea
              rows={3}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Kosongkan kalau sama persis dengan sampel lama."
              className="w-full px-3 py-2 bg-aurum-surface-raised border border-aurum-border text-sm text-aurum-text placeholder:text-aurum-text-muted/70 focus:outline-none focus:border-aurum-accent resize-none"
            />
          </div>
          <p className="text-[11px] text-aurum-text-muted">
            Ada perubahan model? Tutup ini, lalu tekan ✓ untuk membuat sampel ulang.
          </p>
        </div>
        <div className="flex-shrink-0 border-t border-aurum-border p-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex-1 py-2.5 border border-aurum-border text-xs font-body text-aurum-text-muted hover:text-aurum-text disabled:opacity-40"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onConfirm(catatan.trim())}
            disabled={saving}
            className="flex-[2] py-2.5 bg-aurum-accent text-aurum-on-accent text-xs font-body hover:bg-aurum-accent-hover disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Setujui Produksi Ulang"}
          </button>
        </div>
      </div>
    </div>
  );
}
