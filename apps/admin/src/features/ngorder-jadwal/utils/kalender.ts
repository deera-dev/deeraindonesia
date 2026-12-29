import type { Trip } from "../schema";
import { localDateStr } from "./format";

export const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
export const NAMA_HARI_SINGKAT = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export function monthGrid(year: number, month: number): string[][] {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weeks = Math.ceil((offset + daysInMonth) / 7);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) =>
      localDateStr(new Date(year, month, 1 - offset + w * 7 + d)),
    ),
  );
}

const byMulai = (a: Trip, b: Trip) =>
  (a.tanggal_mulai ?? "").localeCompare(b.tanggal_mulai ?? "") ||
  (a.nama ?? "").localeCompare(b.nama ?? "");

export function tripsOnDate(trips: Trip[] | null | undefined, ymd: string): Trip[] {
  return (trips ?? [])
    .filter((t) => t.tanggal_mulai <= ymd && t.tanggal_selesai >= ymd)
    .sort(byMulai);
}

export function tripsInMonth(
  trips: Trip[] | null | undefined,
  year: number,
  month: number,
): Trip[] {
  const first = localDateStr(new Date(year, month, 1));
  const last = localDateStr(new Date(year, month + 1, 0));
  return (trips ?? [])
    .filter((t) => t.tanggal_mulai <= last && t.tanggal_selesai >= first)
    .sort(byMulai);
}

export interface WeekBar {
  trip: Trip;
  start: number;
  span: number;
  contLeft: boolean;
  contRight: boolean;
  row: number;
}

export function layoutWeekBars(
  trips: Trip[] | null | undefined,
  weekDays: string[],
): { bars: WeekBar[]; rows: number } {
  const first = weekDays[0]!;
  const last = weekDays[6]!;
  const bars: WeekBar[] = (trips ?? [])
    .filter((t) => t.tanggal_mulai <= last && t.tanggal_selesai >= first)
    .map((trip) => {
      const contLeft = trip.tanggal_mulai < first;
      const contRight = trip.tanggal_selesai > last;
      const start = contLeft ? 0 : weekDays.indexOf(trip.tanggal_mulai);
      const end = contRight ? 6 : weekDays.indexOf(trip.tanggal_selesai);
      return { trip, start, span: end - start + 1, contLeft, contRight, row: 0 };
    })
    .sort(
      (a, b) =>
        a.start - b.start ||
        b.span - a.span ||
        (a.trip.nama ?? "").localeCompare(b.trip.nama ?? ""),
    );
  const rows: WeekBar[][] = [];
  for (const bar of bars) {
    let r = 0;
    while (
      rows[r]?.some((o) => bar.start <= o.start + o.span - 1 && o.start <= bar.start + bar.span - 1)
    )
      r++;
    (rows[r] ??= []).push(bar);
    bar.row = r;
  }
  return { bars, rows: rows.length };
}
