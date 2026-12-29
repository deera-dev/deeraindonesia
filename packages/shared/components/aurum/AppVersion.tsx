import { useEffect, useState } from "react";
import { useAppVersion } from "../../hooks/useAppVersion";
import { formatVersion, type VersionApp } from "../../lib/appVersion";
import { Button } from "./Button";

const SNOOZE_MS = 30 * 60_000;
const RECHECK_MS = 3_000;

function reloadApp() {
  window.location.reload();
}

export interface AppVersionInfoProps {
  app: VersionApp;
  className?: string;
}

export function AppVersionInfo({ app, className }: AppVersionInfoProps) {
  const { current, production, isChecking, isError, updateAvailable } = useAppVersion(app);

  let productionText = "Belum tercatat";
  if (isChecking) productionText = "Mengecek…";
  else if (isError) productionText = "Belum bisa dicek";
  else if (production) productionText = formatVersion(production.version, production.builtAt);

  return (
    <div
      className={["font-body text-xs text-aurum-text-muted", className].filter(Boolean).join(" ")}
    >
      <p className="flex flex-wrap justify-between gap-x-2">
        <span>Versi ini</span>
        <span className="text-aurum-text whitespace-nowrap">
          {formatVersion(current.version, current.builtAt)}
        </span>
      </p>
      <p className="flex flex-wrap justify-between gap-x-2">
        <span>Terbaru</span>
        <span className="text-aurum-text whitespace-nowrap">{productionText}</span>
      </p>
      {updateAvailable && (
        <Button size="sm" className="mt-2 w-full" onClick={reloadApp}>
          Muat Ulang
        </Button>
      )}
    </div>
  );
}

export interface AppUpdatePromptProps {
  app: VersionApp;
  holdWhile?: () => boolean;
}

export function AppUpdatePrompt({ app, holdWhile }: AppUpdatePromptProps) {
  const { updateAvailable } = useAppVersion(app);
  const [snoozedUntil, setSnoozedUntil] = useState(0);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!updateAvailable) return;
    const id = window.setInterval(() => setTick((t) => t + 1), RECHECK_MS);
    return () => window.clearInterval(id);
  }, [updateAvailable]);

  if (!updateAvailable || Date.now() < snoozedUntil || holdWhile?.()) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[70] mx-auto max-w-md rounded-xl border border-aurum-border bg-aurum-surface p-4 shadow-xl"
    >
      <p className="font-body text-sm font-semibold text-aurum-text">Ada versi baru</p>
      <p className="mt-1 font-body text-sm text-aurum-text-muted">
        Muat ulang supaya memakai versi terbaru.
      </p>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => setSnoozedUntil(Date.now() + SNOOZE_MS)}>
          Nanti
        </Button>
        <Button size="sm" onClick={reloadApp}>
          Muat Ulang
        </Button>
      </div>
    </div>
  );
}
