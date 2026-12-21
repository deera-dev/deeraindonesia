import { localDateStr } from "@deera/shared/lib/bepUtils";

export { localDateStr };

export function fmtRp(value: number | string | null | undefined): string {
  if (value === null || value === "") return "—";
  return "Rp " + Number(value).toLocaleString("id-ID");
}

export function fmtTanggal(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function fmtTanggalPendek(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getSabtu(date: Date | string | number = new Date()): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (6 - day + 7) % 7;
  d.setDate(d.getDate() + diff);
  return localDateStr(d);
}

export function getSenin(date: Date | string | number = new Date()): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return localDateStr(d);
}

export const inputCls =
  "w-full bg-aurum-surface border border-aurum-border text-aurum-text px-3 py-2.5 font-body text-sm rounded-none outline-none focus:border-aurum-accent transition placeholder:text-aurum-text-muted/70";

export const labelCls = "font-body text-xs tracking-[0.15em] uppercase text-aurum-text-muted";
