import type { FreeformStatus } from "./schema";

export const COST_PER_IMAGE = 2685;
export const REFERENCE_SLOTS = 4;
export const HISTORY_LIMIT = 24;
export const POLL_INTERVAL_MS = 5000;
export const MAX_PROMPT_LENGTH = 5000;

export const ASPECT_OPTIONS = [
  { value: "1:1", label: "Persegi (1:1)" },
  { value: "3:4", label: "Potret (3:4)" },
  { value: "4:3", label: "Lanskap (4:3)" },
  { value: "9:16", label: "Story/Reel (9:16)" },
  { value: "16:9", label: "Lebar (16:9)" },
];

export function isFinished(status: FreeformStatus | undefined): boolean {
  return status === "completed" || status === "failed";
}

export function formatRp(value: number): string {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

export function readyReferences(slots: (string | null)[]): string[] {
  return slots.filter((s): s is string => !!s);
}

export function downloadName(id: string): string {
  return `generate-bebas-${id.slice(0, 8)}.jpg`;
}
