import { useSyncExternalStore } from "react";

const QUERY = "(pointer: coarse)";
const media = () => (typeof window.matchMedia === "function" ? window.matchMedia(QUERY) : null);

function subscribe(onChange: () => void) {
  const mq = media();
  mq?.addEventListener?.("change", onChange);
  return () => mq?.removeEventListener?.("change", onChange);
}

/** True when the main pointer is a finger: phones and tablets, not laptops. */
export function useTouchDevice(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => media()?.matches ?? false,
    () => false,
  );
}
