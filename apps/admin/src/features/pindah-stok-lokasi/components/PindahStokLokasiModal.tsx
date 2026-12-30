import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { LOCATION_LABELS, LOCATIONS } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import { useMoveStokLokasi } from "../hooks";

const inputCls =
  "w-full bg-aurum-surface border border-aurum-border px-4 py-3 text-aurum-text text-base focus:outline-none focus:border-aurum-accent disabled:opacity-40 transition";
const labelCls = "block text-sm text-aurum-text mb-2";

export interface PindahStokLokasiModalProps {
  onClose: () => void;
  onDone?: () => void;
}

export default function PindahStokLokasiModal({ onClose, onDone }: PindahStokLokasiModalProps) {
  useBackButtonClose(true, onClose);
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [password, setPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const moveStokLokasi = useMoveStokLokasi();

  const sameLocation = fromLocation && fromLocation === toLocation;
  const canSubmit =
    fromLocation &&
    toLocation &&
    !sameLocation &&
    password &&
    confirmText.trim().toUpperCase() === "PINDAH";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setErrMsg("");
    setSaving(true);
    try {
      const result = await moveStokLokasi({ fromLocation, toLocation, password });
      toast.success(
        `Stok dipindah: ${result?.total_pcs ?? 0} pcs dari ${(LOCATION_LABELS as Record<string, string>)[fromLocation]} ke ${(LOCATION_LABELS as Record<string, string>)[toLocation]}.`,
      );
      onDone?.();
    } catch (err: unknown) {
      setErrMsg((err as Error)?.message ?? String(err));
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={saving ? undefined : onClose} />

      <form
        onSubmit={handleSubmit}
        className="relative bg-aurum-surface w-full max-w-lg lg:max-w-3xl mx-auto border-t-2 md:border border-aurum-border shadow-xl flex flex-col h-[100dvh] md:h-auto md:max-h-[90dvh]"
      >
        <div className="flex-shrink-0 flex items-center justify-between px-5 py-4 border-b-2 border-aurum-border">
          <h2 className="text-aurum-accent text-2xl leading-none font-display">
            Pindahkan Stok Lokasi
          </h2>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            disabled={saving}
            className="w-10 h-10 flex items-center justify-center text-aurum-text-muted hover:text-aurum-danger transition text-2xl disabled:opacity-40"
          >
            ×
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-6">
          <div className="mb-5 px-4 py-3 bg-aurum-warning-soft border border-aurum-warning/30 text-sm text-aurum-warning leading-relaxed">
            ⚠ Seluruh stok (semua produk, ukuran, warna) di lokasi asal akan dipindahkan ke lokasi
            tujuan dan lokasi asal akan menjadi 0. Aksi ini tidak bisa dibatalkan.
          </div>

          <div className="lg:grid lg:grid-cols-2 lg:gap-x-5">
            <div className="mb-5">
              <label className={labelCls} htmlFor="pindah-stok-from">
                Dari Lokasi
              </label>
              <select
                id="pindah-stok-from"
                value={fromLocation}
                onChange={(e) => setFromLocation(e.target.value)}
                disabled={saving}
                className={inputCls}
              >
                <option value="">Pilih lokasi asal...</option>
                {LOCATIONS.map((loc: string) => (
                  <option key={loc} value={loc}>
                    {(LOCATION_LABELS as Record<string, string>)[loc]}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-5">
              <label className={labelCls} htmlFor="pindah-stok-to">
                Ke Lokasi
              </label>
              <select
                id="pindah-stok-to"
                value={toLocation}
                onChange={(e) => setToLocation(e.target.value)}
                disabled={saving}
                className={inputCls}
              >
                <option value="">Pilih lokasi tujuan...</option>
                {LOCATIONS.map((loc: string) => (
                  <option key={loc} value={loc}>
                    {(LOCATION_LABELS as Record<string, string>)[loc]}
                  </option>
                ))}
              </select>
              {sameLocation && (
                <p className="mt-2 text-sm text-aurum-danger">
                  Lokasi asal dan tujuan tidak boleh sama.
                </p>
              )}
            </div>

            <div className="mb-5">
              <label className={labelCls} htmlFor="pindah-stok-confirm">
                Ketik <span className="text-aurum-accent">PINDAH</span> untuk konfirmasi
              </label>
              <input
                id="pindah-stok-confirm"
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                disabled={saving}
                placeholder="PINDAH"
                className={inputCls}
              />
            </div>

            <div className="mb-2">
              <label className={labelCls} htmlFor="pindah-stok-password">
                Password Akun Anda
              </label>
              <input
                id="pindah-stok-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={saving}
                placeholder="Masukkan password untuk konfirmasi"
                className={inputCls}
                autoComplete="current-password"
              />
            </div>
          </div>
          {errMsg && (
            <p className="mt-4 text-sm text-aurum-danger bg-aurum-danger-soft border border-aurum-danger/30 px-4 py-3">
              {errMsg}
            </p>
          )}
        </div>

        <div className="flex-shrink-0 border-t-2 border-aurum-border p-4 flex gap-3">
          <button
            type="submit"
            disabled={!canSubmit || saving}
            className="flex-1 py-4 bg-aurum-danger text-white text-base hover:bg-aurum-danger/90 transition disabled:opacity-40"
          >
            {saving ? "Memindahkan..." : "Pindahkan Stok"}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-8 py-4 border border-aurum-border text-base text-aurum-text-muted hover:text-aurum-text hover:border-aurum-text transition disabled:opacity-40"
          >
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}
