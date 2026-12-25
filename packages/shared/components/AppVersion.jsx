import { useEffect, useState } from "react";
import { useAppVersion } from "../hooks/useAppVersion";
import { formatVersion } from "../lib/appVersion";

const SNOOZE_MS = 30 * 60_000;
const RECHECK_MS = 3_000;

const primaryBtn =
  "px-4 py-2 text-sm font-semibold text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition";

function reloadApp() {
  window.location.reload();
}

export function AppVersionInfo({ app, className = "" }) {
  const { current, production, isChecking, isError, updateAvailable } = useAppVersion(app);

  let productionText = "Belum tercatat";
  if (isChecking) productionText = "Mengecek…";
  else if (isError) productionText = "Belum bisa dicek";
  else if (production) productionText = formatVersion(production.version, production.builtAt);

  return (
    <div className={`text-xs text-skin-text3 ${className}`}>
      <p>
        Versi app ini:{" "}
        <span className="text-skin-text">{formatVersion(current.version, current.builtAt)}</span>
      </p>
      <p>
        Versi terbaru: <span className="text-skin-text">{productionText}</span>
      </p>
      {updateAvailable && (
        <button type="button" onClick={reloadApp} className={`mt-2 w-full ${primaryBtn}`}>
          Muat Ulang
        </button>
      )}
    </div>
  );
}

export function AppUpdatePrompt({ app, holdWhile }) {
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
      className="fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[70] mx-auto max-w-md border-2 border-skin-bdr bg-skin-card p-4 shadow-xl"
    >
      <p className="text-sm font-semibold text-skin-text">Ada versi baru</p>
      <p className="mt-1 text-sm text-skin-text2">Muat ulang supaya memakai versi terbaru.</p>
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setSnoozedUntil(Date.now() + SNOOZE_MS)}
          className="px-4 py-2 text-sm font-semibold text-skin-text3 hover:text-skin-text transition"
        >
          Nanti
        </button>
        <button type="button" onClick={reloadApp} className={primaryBtn}>
          Muat Ulang
        </button>
      </div>
    </div>
  );
}
