import type { Tim } from "./schema";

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
