import { env } from "../../env";
import { gaEvent } from "./ga";
import { gtmEvent } from "./gtm";

export function trackEvent(name: string, params: Record<string, unknown> = {}): void {
  try {
    if (typeof window === "undefined" || env.DEV) return;
    if (!gtmEvent(name, params)) gaEvent(name, params);
  } catch {}
}
