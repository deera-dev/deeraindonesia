import { useRouterState } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const SHOW_DELAY_MS = 120;

export function RouteProgressBar({ active }: { active: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }
    const t = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => clearTimeout(t);
  }, [active]);

  if (!visible) return null;
  return (
    <div role="progressbar" aria-label="Memuat halaman" className="aurum-route-progress">
      <div className="aurum-route-progress-bar" />
    </div>
  );
}

export function useScrollTopOnPageChange(pathname: string) {
  const last = useRef(pathname);
  useLayoutEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    window.scrollTo(0, 0);
  }, [pathname]);
}

export function RouteProgress() {
  const active = useRouterState({ select: (s) => s.status === "pending" || s.isLoading });
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useScrollTopOnPageChange(pathname);
  return <RouteProgressBar active={active} />;
}

export function RoutePending() {
  return (
    <div className="aurum-route-pending">
      <RouteProgressBar active />
    </div>
  );
}

/** Sheets push a history entry for the back button; that is not a new page, so don't scroll. */
export function scrollOnNewPageOnly() {
  let last: string | undefined;
  return ({ location }: { location: { href: string } }) => {
    const moved = location.href !== last;
    last = location.href;
    return moved;
  };
}

export const routerDefaults = {
  defaultPreload: "intent",
  defaultPreloadDelay: 30,
  defaultPendingMs: 2500,
  defaultPendingComponent: RoutePending,
  scrollRestoration: scrollOnNewPageOnly(),
} as const;

export function preloadWhenIdle(loaders: Array<() => Promise<unknown>>) {
  if (typeof window === "undefined") return;
  const run = () => {
    for (const load of loaders) load().catch(() => {});
  };
  const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(run);
  else setTimeout(run, 1500);
}
