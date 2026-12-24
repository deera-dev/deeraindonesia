import LogoutConfirmModal from "@deera/shared/components/LogoutConfirmModal";
import ThemeToggle from "@deera/shared/components/ThemeToggle";
import { displayName, signOut } from "@deera/shared/features/auth/hooks";
import type { User } from "@supabase/supabase-js";
import { useState } from "react";
import type { PosLocation } from "../types";

export default function AppHeader({
  user,
  isOnline,
  syncing,
  syncError,
  failedCount,
  lastSyncAt,
  onSync,
  onShowSyncError,
  isDark,
  onToggleTheme,
}: {
  user: User | null | undefined;
  isOnline: boolean;
  syncing: boolean;
  syncError: string | null;
  failedCount: number;
  lastSyncAt: Date | null;
  onSync: () => void;
  onShowSyncError: () => void;
  isDark: boolean;
  location?: PosLocation;
  onLocationChange?: (location: PosLocation) => void;
  onToggleTheme: () => void;
}) {
  // Saran admin (November 2026): "Tambahkan popup konfirmasi logout ketika
  // button keluar dipencet" — sebelumnya langsung signOut() tanpa konfirmasi.
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await signOut();
  }

  function formatLastSync(d: Date | null) {
    if (!d) return null;
    return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  }

  const syncLabel = syncError
    ? "Gagal"
    : failedCount > 0
      ? `${failedCount} pending`
      : lastSyncAt
        ? formatLastSync(lastSyncAt)
        : "";

  return (
    <header className="bg-aurum-surface border-b border-aurum-border shadow-sm z-30 flex-shrink-0 overflow-x-hidden">
      <div className="flex items-center justify-between px-4 py-3 md:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-3xl text-aurum-accent leading-none flex-shrink-0 font-display">
            DEERA
          </h1>

          <button
            onClick={isOnline ? onSync : undefined}
            disabled={syncing}
            title={lastSyncAt ? `Terakhir sync: ${formatLastSync(lastSyncAt)}` : "Sync data"}
            className={`flex items-center gap-1.5 pl-2.5 pr-2 py-1 text-sm border rounded-full transition flex-shrink-0 disabled:opacity-60 ${
              syncError
                ? "border-aurum-danger/40 text-aurum-danger bg-aurum-danger-soft hover:bg-aurum-danger/20"
                : failedCount > 0
                  ? "border-aurum-warning/40 text-aurum-warning bg-aurum-warning-soft hover:bg-aurum-warning/20"
                  : isOnline
                    ? "border-aurum-success/40 text-aurum-success bg-aurum-success-soft hover:bg-aurum-success/20"
                    : "border-aurum-warning/40 text-aurum-warning bg-aurum-warning-soft"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                isOnline ? "bg-aurum-success" : "bg-aurum-warning"
              }`}
            />
            <span className="font-medium">{isOnline ? "Online" : "Offline"}</span>
            {isOnline && (
              <span
                className={`text-base leading-none ml-0.5 ${syncing ? "animate-spin inline-block" : ""}`}
              >
                ↻
              </span>
            )}
            {syncLabel && (
              <span className="hidden sm:inline text-xs opacity-70 ml-0.5">· {syncLabel}</span>
            )}
          </button>

          {syncError && (
            <button
              onClick={onShowSyncError}
              className="hidden sm:block text-xs text-aurum-danger underline flex-shrink-0"
            >
              Detail
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="text-sm tracking-[0.06em] uppercase text-aurum-text-muted hover:text-aurum-danger transition font-medium px-3 py-1.5 border border-aurum-border hover:border-aurum-danger/40 flex-shrink-0"
          >
            <span className="hidden md:inline text-aurum-text mr-1">{displayName(user)} ·</span>
            Keluar
          </button>
        </div>
      </div>

      {failedCount > 0 && !syncError && (
        <div className="bg-aurum-warning-soft border-t border-aurum-warning/40 px-4 py-2 flex items-center justify-between">
          <p className="text-sm text-aurum-warning">⏳ {failedCount} transaksi belum tersync</p>
          <button
            onClick={onSync}
            className="text-sm text-aurum-warning hover:underline font-semibold"
          >
            Coba ulang
          </button>
        </div>
      )}

      <LogoutConfirmModal
        open={showLogoutConfirm}
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutConfirm(false)}
        loading={loggingOut}
      />
    </header>
  );
}
