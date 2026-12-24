import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { getMarketLabel, LOCATIONS } from "@deera/shared/lib/marketDay";
import type { PosLocation } from "../../../shared/types";

// Saran admin (November 2026): keep yang disimpan sambil lupa ganti dropdown
// "Pasar" di atas (mis. abis edit keep lokasi lain, lupa balikin) bikin stok
// LOKASI YANG SALAH berkurang pas keep itu dibayar — dropdown "Pasar" dipakai
// dobel utk "saya lagi di mana sekarang" (penjualan biasa) DAN "keep ini utk
// lokasi mana", padahal dua hal beda. Keep BARU (bukan edit) wajib konfirmasi
// lokasi tujuannya di sini dulu — satu kali tap, bukan modal bertingkat,
// supaya tetap cocok dgn ritme pasar yang serba cepat.
export default function KeepLocationModal({
  currentLocation,
  onConfirm,
  onCancel,
}: {
  currentLocation: PosLocation;
  onConfirm: (location: PosLocation) => void;
  onCancel: () => void;
}) {
  useBackButtonClose(true, onCancel);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onCancel} />
      <div className="relative bg-aurum-surface w-full max-w-sm mx-auto border-t-2 md:border-2 border-aurum-border shadow-2xl overflow-hidden">
        <div className="bg-aurum-accent px-4 py-3 flex items-center justify-between">
          <span className="text-sm tracking-[0.1em] uppercase text-white font-medium">
            Keep untuk Pasar Mana?
          </span>
          <button onClick={onCancel} className="text-white/60 hover:text-white transition text-xl">
            ✕
          </button>
        </div>
        <div className="p-5">
          <p className="text-xs text-aurum-text-muted leading-relaxed mb-4">
            Pastikan lokasinya benar — stok baru berkurang di lokasi ini nanti pas keep dibayar.
          </p>
          <div className="space-y-2">
            {LOCATIONS.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => onConfirm(loc)}
                className={`w-full py-3 text-sm tracking-[0.08em] uppercase font-semibold border-2 transition ${
                  loc === currentLocation
                    ? "border-aurum-accent bg-aurum-accent-soft text-aurum-accent"
                    : "border-aurum-border text-aurum-text hover:border-aurum-accent hover:text-aurum-accent"
                }`}
              >
                {getMarketLabel(loc)}
                {loc === currentLocation ? " (saat ini)" : ""}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-full mt-3 py-2.5 text-xs tracking-[0.08em] uppercase text-aurum-text-muted hover:text-aurum-text transition"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
