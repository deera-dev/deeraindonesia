import { useLayoutEffect } from "react";
import { useWideScreen } from "./useWideScreen";

export type DockSize = "default" | "wide";

const open: DockSize[] = [];

function paint() {
  const root = document.documentElement;
  const last = open[open.length - 1];
  if (last) root.dataset.dock = last;
  else delete root.dataset.dock;
}

/**
 * Keeps room for a detail column at the right edge while it is open, so the list
 * beside it stays visible and usable. Returns false on narrow screens, where the
 * caller stays a sheet.
 */
export function useDock(wanted: boolean, size: DockSize = "default"): boolean {
  const docked = useWideScreen() && wanted;
  useLayoutEffect(() => {
    if (!docked) return;
    open.push(size);
    paint();
    return () => {
      open.splice(open.lastIndexOf(size), 1);
      paint();
    };
  }, [docked, size]);
  return docked;
}
