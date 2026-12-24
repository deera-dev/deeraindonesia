import { type ReactNode, useState } from "react";

const SUPPORTED = "Notification" in window;

export default function NotificationGate({ children }: { children: ReactNode }) {
  const [permission, setPermission] = useState(SUPPORTED ? Notification.permission : "granted");
  const [requesting, setRequesting] = useState(false);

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
    if (current === "granted") window.dispatchEvent(new Event("deera-notif-granted"));
  }

  return (
    <div className="fixed inset-0 z-[300] bg-aurum-bg flex flex-col items-center justify-center px-6 text-center">
      {permission === "default" ? (
        <>
          <div className="text-6xl mb-5 select-none">🔔</div>
          <h2 className="font-display text-2xl text-aurum-text mb-3 tracking-wide">
            Aktifkan Notifikasi
          </h2>
          <p className="text-aurum-text-muted text-sm leading-relaxed max-w-xs mb-8">
            Aplikasi membutuhkan izin notifikasi agar setiap transaksi baru langsung tercatat dan
            terdeteksi.
          </p>
          <button
            onClick={handleAllow}
            disabled={requesting}
            className="w-full max-w-xs py-4 bg-aurum-accent hover:bg-aurum-accent-hover text-aurum-on-accent font-semibold tracking-[0.12em] uppercase text-sm transition disabled:opacity-60"
          >
            {requesting ? "Meminta izin…" : "Aktifkan Notifikasi"}
          </button>
        </>
      ) : (
        <>
          <div className="text-6xl mb-5 select-none">🔕</div>
          <h2 className="font-display text-2xl text-aurum-text mb-3 tracking-wide">
            Notifikasi Diblokir
          </h2>
          <p className="text-aurum-text-muted text-sm leading-relaxed max-w-xs mb-5">
            Izin notifikasi sudah diblokir. Aktifkan secara manual lewat pengaturan perangkat, lalu
            kembali ke sini dan tap tombol di bawah.
          </p>

          <div className="w-full max-w-xs text-left space-y-3 mb-8">
            <div className="bg-aurum-surface-raised border border-aurum-border px-4 py-3 text-xs text-aurum-text space-y-1">
              <p className="font-bold text-aurum-text uppercase tracking-[0.08em]">
                Android Chrome
              </p>
              <p>Pengaturan HP → Aplikasi → Chrome → Izin → Notifikasi → Izinkan</p>
            </div>
            <div className="bg-aurum-surface-raised border border-aurum-border px-4 py-3 text-xs text-aurum-text space-y-1">
              <p className="font-bold text-aurum-text uppercase tracking-[0.08em]">
                Atau lewat Chrome
              </p>
              <p>
                Buka Chrome → ketuk ⋮ → Setelan → Setelan situs → Notifikasi → cari{" "}
                <span className="font-mono text-aurum-accent">pos.deera.id</span> → Izinkan
              </p>
            </div>
          </div>

          <button
            onClick={handleRecheck}
            className="w-full max-w-xs py-4 bg-aurum-accent hover:bg-aurum-accent-hover text-aurum-on-accent font-semibold tracking-[0.12em] uppercase text-sm transition"
          >
            Saya sudah mengizinkan
          </button>
        </>
      )}
    </div>
  );
}
