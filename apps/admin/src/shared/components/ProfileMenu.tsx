import { AppVersionInfo, ConfirmDialog } from "@deera/shared/components/aurum";
import { signOut, useAuth } from "@deera/shared/features/auth/hooks";
import { useTheme } from "@deera/shared/features/theme/hooks";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useNotifications } from "../../features/notifikasi";
import NavCount from "./NavCount";

const itemCls =
  "w-full flex items-center justify-between gap-3 px-4 py-3 text-left font-body text-sm text-aurum-text hover:bg-aurum-surface-raised";

export default function ProfileMenu({ align = "right" }: { align?: "left" | "right" }) {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const name = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Admin";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function handleLogout() {
    setLoggingOut(true);
    await signOut();
    navigate({ to: "/login", replace: true });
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
            className={`absolute top-12 z-50 w-64 rounded-xl border border-aurum-border bg-aurum-surface shadow-xl overflow-hidden ${
              align === "right" ? "right-0" : "left-0"
            }`}
          >
            <div className="px-4 py-3 border-b border-aurum-border">
              <p className="font-body text-sm font-semibold text-aurum-text truncate">{name}</p>
              {user?.email && (
                <p className="font-body text-xs text-aurum-text-muted truncate">{user.email}</p>
              )}
            </div>
            <Link
              to="/notifikasi"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={itemCls}
            >
              <span>Notifikasi</span>
              <NavCount count={unreadCount} />
            </Link>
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
                setConfirmLogout(true);
              }}
              className={`${itemCls} border-t border-aurum-border text-aurum-danger`}
            >
              Keluar
            </button>
            <AppVersionInfo app="admin" className="border-t border-aurum-border px-4 py-3" />
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmLogout}
        title="Keluar dari akun?"
        message="Kamu perlu masuk lagi untuk memakai Admin."
        confirmLabel="Keluar"
        danger
        loading={loggingOut}
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}
