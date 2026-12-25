import { vi } from "vitest";

export const JAM_3_PAGI_WIB_SABTU = "2026-12-11T20:00:00Z";
export const JAM_3_PAGI_WIB_1_JANUARI = "2026-12-31T20:00:00Z";

const env = globalThis.process.env;
let previousTz;

export function setWibClock(iso) {
  previousTz = env.TZ;
  env.TZ = "Asia/Jakarta";
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
}

export function restoreClock() {
  vi.useRealTimers();
  if (previousTz === undefined) delete env.TZ;
  else env.TZ = previousTz;
}
