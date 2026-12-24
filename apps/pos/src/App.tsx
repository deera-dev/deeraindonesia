import ToastContainer from "@deera/shared/components/ToastContainer";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { useTheme } from "@deera/shared/features/theme/hooks";
import { getMarketLocation } from "@deera/shared/lib/marketDay";
import { RouterProvider } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { flushPendingSales, syncPelanggan, syncProducts, syncStok } from "./lib/sync";
import { router } from "./router";
import AppHeader from "./shared/components/AppHeader";
import LoginScreen from "./shared/components/LoginScreen";
import NotificationGate from "./shared/components/NotificationGate";
import SyncErrorModal from "./shared/components/SyncErrorModal";
import { usePasarNotification } from "./shared/hooks/usePasarNotification";
import { usePushSubscription } from "./shared/hooks/usePushSubscription";
import { PosShellContext } from "./shared/posShell";
import type { PosLocation } from "./shared/types";

export default function App() {
  const { user, loading: authLoading } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  usePasarNotification();
  usePushSubscription();

  const [location, setLocation] = useState<PosLocation>(() => getMarketLocation());
  const [laporanKey, setLaporanKey] = useState(0);

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null);
  const [showSyncErr, setShowSyncErr] = useState(false);
  const [failedCount, setFailedCount] = useState(0);

  const doSync = useCallback(async (silent = false) => {
    if (!navigator.onLine) return;
    setSyncing(true);
    if (!silent) setSyncError(null);
    try {
      await Promise.all([syncProducts(), syncStok(), syncPelanggan()]);
      const { errors } = await flushPendingSales();
      setLastSyncAt(new Date());
      setFailedCount(errors ?? 0);
      setSyncError(null);
    } catch (err) {
      const msg = (err as Error | null)?.message ?? "Terjadi kesalahan saat sync";
      setSyncError(msg);
      if (!silent) setShowSyncErr(true);
    }
    setSyncing(false);
  }, []);

  useEffect(() => {
    if (user) doSync(true);

    const onOnline = () => {
      setIsOnline(true);
      doSync(true);
    };
    const onOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [user, doSync]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-aurum-bg flex items-center justify-center">
        <p className="text-aurum-text-muted text-xl tracking-[0.2em]">Memuat...</p>
      </div>
    );
  }

  if (!user) return <LoginScreen />;

  return (
    <NotificationGate>
      <main className="h-[100dvh] bg-aurum-bg text-aurum-text flex flex-col overflow-hidden pb-16">
        <AppHeader
          user={user}
          isOnline={isOnline}
          syncing={syncing}
          syncError={syncError}
          failedCount={failedCount}
          lastSyncAt={lastSyncAt}
          location={location}
          onLocationChange={setLocation}
          onSync={() => doSync(false)}
          onShowSyncError={() => setShowSyncErr(true)}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />

        <PosShellContext.Provider
          value={{
            location,
            setLocation,
            laporanKey,
            onSaleCreated: () => setLaporanKey((k) => k + 1),
          }}
        >
          <RouterProvider router={router} />
        </PosShellContext.Provider>

        {showSyncErr && (
          <SyncErrorModal
            error={syncError}
            onClose={() => setShowSyncErr(false)}
            onRetry={() => doSync(false)}
            retrying={syncing}
          />
        )}

        <ToastContainer />
      </main>
    </NotificationGate>
  );
}
