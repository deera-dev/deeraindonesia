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

/** For chart axes: "20 jt", "2,5 jt", "500 rb". */
export function fmtRpCompact(n: number | null | undefined) {
  const v = Math.round(n ?? 0);
  const abs = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  const short = (unit: number, name: string) =>
    `${sign}${(abs / unit).toLocaleString("id-ID", { maximumFractionDigits: 2 })} ${name}`;
  if (abs >= 1_000_000_000) return short(1_000_000_000, "M");
  if (abs >= 1_000_000) return short(1_000_000, "jt");
  if (abs >= 1_000) return short(1_000, "rb");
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
