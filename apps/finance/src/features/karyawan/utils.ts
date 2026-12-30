import type { OverflowMenuItem } from "@deera/shared/components/aurum";
import type { Karyawan, Tim } from "./schema";

export const TIM_OPTIONS: { value: Tim; label: string }[] = [
  { value: "potong", label: "Tim Potong" },
  { value: "jahit", label: "Tim Jahit" },
  { value: "finishing", label: "Tim Finishing" },
  { value: "qc", label: "Tim QC" },
  { value: "kreatif", label: "Tim Kreatif" },
  { value: "lainnya", label: "Lainnya" },
];

export function timLabel(value: string | null | undefined): string {
  return TIM_OPTIONS.find((t) => t.value === value)?.label ?? value ?? "—";
}

export const rekeningText = (k: Pick<Karyawan, "nama_bank" | "no_rekening">) =>
  [k.nama_bank, k.no_rekening].filter(Boolean).join(" ");

export const toggleItem = (k: Karyawan, onToggle: (k: Karyawan) => void): OverflowMenuItem => ({
  key: "aktif",
  label: k.aktif ? "Non-aktifkan" : "Aktifkan",
  destructive: k.aktif,
  onClick: () => onToggle(k),
});

/** Cuts the teams into two columns of about the same height, in the same order. */
export function splitTeams<T>(byTim: [string, T[]][]): [string, T[]][][] {
  const height = (part: [string, T[]][]) => part.reduce((s, [, list]) => s + list.length + 1, 0);
  let best = byTim.length;
  let gap = Number.POSITIVE_INFINITY;
  for (let cut = 1; cut < byTim.length; cut++) {
    const next = Math.abs(height(byTim.slice(0, cut)) - height(byTim.slice(cut)));
    if (next < gap) {
      gap = next;
      best = cut;
    }
  }
  return [byTim.slice(0, best), byTim.slice(best)].filter((part) => part.length > 0);
}
