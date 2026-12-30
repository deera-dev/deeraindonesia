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
const DAYS_BACK = 45;

/** The last days that moved the balance, and since when it has been above zero. */
export function balanceDays(ledger: LedgerPoint[]) {
  const days = ledger
    .slice(-DAYS_BACK)
    .filter((d) => d.isMarketDay || d.saldoBaru !== d.saldoSebelumnya);
  const isAhead = (ledger.at(-1)?.saldoBaru ?? -1) >= 0;
  const lastBehind = ledger.map((d) => d.saldoBaru < 0).lastIndexOf(true);
  return {
    days,
    brokeEvenOn: isAhead && lastBehind >= 0 ? (ledger[lastBehind + 1]?.tanggal ?? null) : null,
    covered: days.filter((d) => d.saldoBaru >= d.saldoSebelumnya).length,
  };
}

export function fmtRp(n: number | null | undefined) {
  const v = Math.round(n ?? 0);
  return (v < 0 ? "-Rp " : "Rp ") + Math.abs(v).toLocaleString("id-ID");
}

export function fmtPcs(n: number | null | undefined) {
  return (Math.round((n ?? 0) * 10) / 10).toLocaleString("id-ID");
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
