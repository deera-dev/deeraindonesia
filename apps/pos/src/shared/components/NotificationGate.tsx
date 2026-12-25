import { Button } from "@deera/shared/components/aurum";
import { Bell, BellOff } from "lucide-react";
import { type ReactNode, useState } from "react";

const SUPPORTED = "Notification" in window;

const LANGKAH_HP = [
  "Buka Pengaturan HP",
  "Pilih Aplikasi, lalu Chrome",
  "Pilih Izin, lalu Notifikasi",
  "Pilih Izinkan",
];

const LANGKAH_CHROME = [
  "Di Chrome, ketuk titik tiga di kanan atas",
  "Pilih Setelan, lalu Setelan situs, lalu Notifikasi",
  "Cari pos.deera.id",
  "Pilih Izinkan",
];

function Langkah({ judul, items }: { judul: string; items: string[] }) {
  return (
    <div className="bg-aurum-surface border border-aurum-border rounded-xl px-4 py-3">
      <p className="font-semibold text-sm text-aurum-text mb-2">{judul}</p>
      <ol className="space-y-1.5 text-sm text-aurum-text list-decimal pl-5">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
    </div>
  );
}

export default function NotificationGate({ children }: { children: ReactNode }) {
  const [permission, setPermission] = useState(SUPPORTED ? Notification.permission : "granted");
  const [requesting, setRequesting] = useState(false);
  const [stillBlocked, setStillBlocked] = useState(false);

  if (permission === "granted") return children;

  async function handleAllow() {
    setRequesting(true);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === "granted") window.dispatchEvent(new Event("deera-notif-granted"));
    } catch {
      setPermission(Notification.permission);
    }
    setRequesting(false);
  }

  function handleRecheck() {
    const current = Notification.permission;
    setPermission(current);
    setStillBlocked(current !== "granted");
    if (current === "granted") window.dispatchEvent(new Event("deera-notif-granted"));
  }

  return (
    <div className="fixed inset-0 z-[300] bg-aurum-bg overflow-y-auto">
      <div className="min-h-full flex flex-col items-center justify-center px-6 py-10 text-center">
        <div className="w-full max-w-sm">
          {permission === "default" ? (
            <>
              <Bell size={56} strokeWidth={1.5} className="mx-auto mb-5 text-aurum-accent" />
              <h2 className="font-display text-2xl text-aurum-text mb-3">
                Izinkan notifikasi dulu
              </h2>
              <p className="text-aurum-text-muted text-base leading-relaxed mb-8">
                POS memberi tahu kamu saat ada penjualan baru dan saat ada keep. Tanpa izin ini, POS
                belum bisa dipakai.
              </p>
              <Button size="lg" className="w-full" onClick={handleAllow} loading={requesting}>
                Izinkan Notifikasi
              </Button>
              <p className="text-aurum-text-muted text-sm mt-4">
                Setelah tombol diketuk, pilih "Izinkan" di jendela yang muncul.
              </p>
            </>
          ) : (
            <>
              <BellOff size={56} strokeWidth={1.5} className="mx-auto mb-5 text-aurum-warning" />
              <h2 className="font-display text-2xl text-aurum-text mb-3">
                Notifikasi masih ditolak
              </h2>
              <p className="text-aurum-text-muted text-base leading-relaxed mb-6">
                Izinnya perlu dibuka sendiri di pengaturan, lalu kembali ke sini. Pilih salah satu
                cara di bawah.
              </p>
              <div className="text-left space-y-3 mb-8">
                <Langkah judul="Cara 1: lewat Pengaturan HP" items={LANGKAH_HP} />
                <Langkah judul="Cara 2: lewat Chrome" items={LANGKAH_CHROME} />
              </div>
              <Button size="lg" className="w-full" onClick={handleRecheck}>
                Saya sudah mengizinkan, cek lagi
              </Button>
              {stillBlocked && (
                <p className="text-aurum-danger text-sm mt-4">
                  Notifikasi masih ditolak. Ulangi langkah di atas, lalu cek lagi.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
