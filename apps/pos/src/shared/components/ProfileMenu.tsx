import { AppVersionInfo, ConfirmDialog } from "@deera/shared/components/aurum";
import { signOut, useAuth } from "@deera/shared/features/auth/hooks";
import { useTheme } from "@deera/shared/features/theme/hooks";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import PrinterSettingsModal from "./PrinterSettingsModal";

const itemCls =
  "w-full flex items-center justify-between gap-3 min-h-[44px] px-4 text-left font-body text-sm text-aurum-text hover:bg-aurum-surface-raised";

export default function ProfileMenu() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showPrinter, setShowPrinter] = useState(false);

  const name = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Kasir";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function handleLogout() {
    setLoggingOut(true);
    await signOut();
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Akun ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="w-11 h-11 rounded-full bg-aurum-accent text-aurum-on-accent font-body font-bold text-base flex items-center justify-center hover:bg-aurum-accent-hover"
      >
        {name.charAt(0).toUpperCase()}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            role="menu"
            className="absolute right-0 top-12 z-50 w-64 rounded-[22px] border border-transparent bg-aurum-surface shadow-xl overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-aurum-border">
              <p className="font-body text-sm font-semibold text-aurum-text truncate">{name}</p>
              {user?.email && (
                <p className="font-body text-xs text-aurum-text-muted truncate">{user.email}</p>
              )}
            </div>
            <button type="button" role="menuitem" onClick={toggleTheme} className={itemCls}>
              <span>{isDark ? "Mode terang" : "Mode gelap"}</span>
              <span className="text-xs text-aurum-text-muted">
                Sekarang: {isDark ? "gelap" : "terang"}
              </span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setShowPrinter(true);
              }}
              className={itemCls}
            >
              Pengaturan Printer
            </button>
            <Link to="/riwayat" role="menuitem" onClick={() => setOpen(false)} className={itemCls}>
              Riwayat Perubahan
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setConfirmLogout(true);
              }}
              className={`${itemCls} border-t border-aurum-border text-aurum-danger`}
            >
              Keluar
            </button>
            <AppVersionInfo app="pos" className="border-t border-aurum-border px-4 py-3" />
          </div>
        </>
      )}

      {showPrinter && <PrinterSettingsModal open onClose={() => setShowPrinter(false)} />}

      <ConfirmDialog
        open={confirmLogout}
        title="Keluar dari akun?"
        message="Kamu perlu masuk lagi untuk memakai POS. Transaksi yang belum terkirim tetap tersimpan di HP ini."
        confirmLabel="Keluar"
        danger
        loading={loggingOut}
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}
