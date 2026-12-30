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

export function fmtWaktu(iso: string): string {
  const jam = new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  return `${fmtTanggalPendek(iso)} jam ${jam}`;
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

export function fmtSingkat(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toLocaleString("id-ID")} jt`;
  return value >= 1000 ? `${(value / 1000).toLocaleString("id-ID")} rb` : String(value);
}

export const inputCls =
  "w-full min-h-12 px-4 rounded-2xl border border-transparent bg-aurum-surface-raised font-body text-base text-aurum-text placeholder:text-aurum-text-muted outline-none focus:border-aurum-accent transition";

export const amountCls =
  "w-full bg-transparent border-0 p-0 font-body text-[34px] font-extrabold leading-tight tabular-nums text-aurum-text placeholder:text-aurum-text-muted outline-none";

export const labelCls = "block font-body text-sm font-bold text-aurum-text-muted";

export const linkCls =
  "font-body text-sm font-bold text-aurum-text underline underline-offset-4 decoration-aurum-border-strong";
