import { Button, Modal } from "@deera/shared/components/aurum";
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
    <Modal
      open
      title="Keep untuk pasar mana?"
      onClose={onCancel}
      footer={
        <Button variant="ghost" onClick={onCancel}>
          Batal
        </Button>
      }
    >
      <p className="text-sm text-aurum-text-muted mb-4">
        Pastikan lokasinya benar. Stok berkurang di lokasi ini saat keep dikirim atau dibayar.
      </p>
      <div className="space-y-2">
        {LOCATIONS.map((loc) => (
          <Button
            key={loc}
            variant={loc === currentLocation ? "primary" : "outline"}
            size="lg"
            className="w-full"
            onClick={() => onConfirm(loc)}
          >
            {getMarketLabel(loc)}
            {loc === currentLocation ? " (saat ini)" : ""}
          </Button>
        ))}
      </div>
    </Modal>
  );
}
