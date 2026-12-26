import { type BiayaPasarRow, type computeSaldoHarian } from "@deera/shared/lib/bepUtils";
import { LOCATIONS } from "@deera/shared/lib/marketDay";

export const MARKET_LOCS = LOCATIONS.filter((l) => l !== "gudang");
export const LOC_LABEL: Record<string, string | undefined> = {
  cideng: "Cideng",
  tegalgubug: "Tegalgubug",
};
export type DefaultBiaya = Record<
  string,
  { transport_per_trip: number; sewa_lapak_per_tahun: number }
>;

export type LedgerPoint = ReturnType<typeof computeSaldoHarian>["ledger"][number];
export type BiayaRow = BiayaPasarRow & { lokasi?: string };
export interface ChartPoint extends LedgerPoint {
  dailyNet: number;
  tanggalLabel: string;
}

export const CHART_COLORS = {
  accent: "rgb(var(--accent))",
  success: "rgb(var(--success))",
  warning: "rgb(var(--warning))",
  danger: "rgb(var(--danger))",
  muted: "rgb(var(--text-muted))",
};

export function fmtRp(n: number | null | undefined) {
  const v = Math.round(n ?? 0);
  return (v < 0 ? "-Rp " : "Rp ") + Math.abs(v).toLocaleString("id-ID");
}

export function fmtPcs(n: number | null | undefined) {
  return (Math.round((n ?? 0) * 10) / 10).toLocaleString("id-ID");
}

export function fmtRpCompact(n: number | null | undefined) {
  const v = Math.round(n ?? 0);
  const abs = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}jt`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(0)}rb`;
  return `${sign}${abs}`;
}

export function fmtTanggalShort(tanggal: string) {
  const d = new Date(tanggal + "T00:00:00");
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit" });
}

export function fmtTanggalLong(tanggal: string) {
  const d = new Date(tanggal + "T00:00:00");
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
