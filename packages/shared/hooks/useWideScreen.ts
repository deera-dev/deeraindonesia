import { useCallback, useSyncExternalStore } from "react";

/** Width from which a detail sheet stands beside its list. Keep in step with `data-dock` in aurum-components.css. */
export const DOCK_WIDTH = 1280;
/** Width from which rows that people compare are shown as a table. */
export const TABLE_WIDTH = 1024;

/** True on a laptop or desktop window at least `min` pixels wide. Phones always get false. */
export function useWideScreen(min: number = DOCK_WIDTH): boolean {
  const query = `(min-width: ${min}px)`;
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mq = typeof window.matchMedia === "function" ? window.matchMedia(query) : null;
      mq?.addEventListener?.("change", onChange);
      return () => mq?.removeEventListener?.("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => (typeof window.matchMedia === "function" ? window.matchMedia(query).matches : false),
    () => false,
  );
}
