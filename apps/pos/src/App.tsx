import ToastContainer from "@deera/shared/components/ToastContainer";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { getMarketLocation } from "@deera/shared/lib/marketDay";
import { RouterProvider } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { flushPendingSales, syncPelanggan, syncProducts, syncStok } from "./lib/sync";
import { router } from "./router";
import LoginScreen from "./shared/components/LoginScreen";
import NotificationGate from "./shared/components/NotificationGate";
import { usePasarNotification } from "./shared/hooks/usePasarNotification";
import { usePushSubscription } from "./shared/hooks/usePushSubscription";
import { PosShellContext } from "./shared/posShell";
import type { PosLocation } from "./shared/types";

export default function App() {
  const { user, loading: authLoading } = useAuth();
  usePasarNotification();
  usePushSubscription();

  const [location, setLocation] = useState<PosLocation>(() => getMarketLocation());
  const [laporanKey, setLaporanKey] = useState(0);

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null);
  const [failedCount, setFailedCount] = useState(0);

  const doSync = useCallback(async () => {
    if (!navigator.onLine) return;
    setSyncing(true);
    try {
      await Promise.all([syncProducts(), syncStok(), syncPelanggan()]);
      const { errors } = await flushPendingSales();
      setLastSyncAt(new Date());
      setFailedCount(errors ?? 0);
      setSyncError(null);
    } catch (err) {
      setSyncError((err as Error | null)?.message ?? "Terjadi kesalahan saat mengirim data");
    }
    setSyncing(false);
  }, []);

  useEffect(() => {
    if (user) doSync();

    const onOnline = () => {
      setIsOnline(true);
      doSync();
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
        <p className="text-aurum-text-muted text-xl">Memuat...</p>
      </div>
    );
  }

  if (!user) return <LoginScreen />;

  return (
    <NotificationGate>
      <PosShellContext.Provider
        value={{
          location,
          setLocation,
          laporanKey,
          onSaleCreated: () => setLaporanKey((k) => k + 1),
          sync: { isOnline, syncing, syncError, failedCount, lastSyncAt, onSync: doSync },
        }}
      >
        <RouterProvider router={router} />
      </PosShellContext.Provider>
      <ToastContainer />
    </NotificationGate>
  );
}
