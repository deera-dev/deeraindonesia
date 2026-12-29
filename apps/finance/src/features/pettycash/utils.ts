import type { Pettycash } from "./schema";

export const PETTYCASH_KATEGORI_OPTIONS: string[] = [
  "Konsumsi",
  "Transport",
  "ATK & Perlengkapan",
  "Operasional",
  "Lainnya",
];

type Row = Pick<Pettycash, "tanggal" | "jenis" | "jumlah" | "kategori" | "keterangan">;

const localDate = (tanggal: string) => new Date(`${tanggal}T00:00:00`);

/** "Hari ini", "Kemarin" or a short date such as "Sel, 22 Des". */
export function labelHari(tanggal: string, today: string): string {
  if (!tanggal) return "Tanpa tanggal";
  if (tanggal === today) return "Hari ini";
  const days = Math.round((localDate(today).getTime() - localDate(tanggal).getTime()) / 86_400_000);
  if (days === 1) return "Kemarin";
  return localDate(tanggal).toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(tanggal.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  });
}

export const namaBulan = (bulan: string) =>
  localDate(`${bulan}-01`).toLocaleDateString("id-ID", { month: "long", year: "numeric" });

export function geserBulan(bulan: string, step: number): string {
  const [year = 0, month = 1] = bulan.split("-").map(Number);
  const d = new Date(year, month - 1 + step, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export const sumJenis = (rows: Pick<Row, "jenis" | "jumlah">[], jenis: string) =>
  rows.filter((r) => r.jenis === jenis).reduce((s, r) => s + (r.jumlah || 0), 0);

export interface HariPettycash<T> {
  tanggal: string;
  rows: T[];
  /** Money in minus money out on that day. */
  net: number;
}

/** Newest day first; rows keep the order they came in. */
export function groupPerHari<T extends Row>(rows: T[]): HariPettycash<T>[] {
  const map = new Map<string, T[]>();
  for (const r of rows) {
    const key = r.tanggal ?? "";
    map.set(key, [...(map.get(key) ?? []), r]);
  }
  return [...map]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([tanggal, list]) => ({
      tanggal,
      rows: list,
      net: sumJenis(list, "isi") - sumJenis(list, "keluar"),
    }));
}

/** Notes used most often for this kind of spending. */
export function catatanSering(rows: Row[], kategori: string, jenis = "keluar", max = 4): string[] {
  const count = new Map<string, number>();
  for (const r of rows) {
    const note = r.keterangan?.trim();
    if (!note || r.kategori !== kategori || r.jenis !== jenis) continue;
    count.set(note, (count.get(note) ?? 0) + 1);
  }
  return [...count]
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([note]) => note);
}
