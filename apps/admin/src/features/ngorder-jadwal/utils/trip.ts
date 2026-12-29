import type { CreateTripInput, TokoLike, Trip, TripBiaya, TripSampel, TripToko } from "../schema";
import { BIAYA_LABEL, durasiHari, localDateStr } from "./format";

export const totalBiaya = (biaya: TripBiaya[] | null | undefined): number =>
  (biaya ?? []).reduce((s, b) => s + (Number(b.jumlah) || 0), 0);

export function biayaPerKategori(
  biaya: TripBiaya[] | null | undefined,
): Array<{ key: string; label: string; total: number }> {
  const sums = new Map<string, number>();
  for (const b of biaya ?? [])
    sums.set(b.kategori, (sums.get(b.kategori) ?? 0) + (Number(b.jumlah) || 0));
  return [...sums.entries()]
    .filter(([, total]) => total > 0)
    .map(([key, total]) => ({ key, label: BIAYA_LABEL[key] ?? key, total }))
    .sort((x, y) => y.total - x.total);
}

export interface TripSummary {
  hari: number;
  totalToko: number;
  dikunjungi: number;
  sampelBawa: number;
  sampelTerbagi: number;
  modal: number;
  terpakai: number;
  sisa: number;
  overBudget: boolean;
  persenModal: number;
}

export function summarizeTrip(trip: Partial<Trip> | null | undefined): TripSummary {
  const toko = trip?.toko ?? [];
  const sampel = trip?.sampel ?? [];
  const modal = Number(trip?.modal_awal) || 0;
  const terpakai = totalBiaya(trip?.biaya);
  return {
    hari: durasiHari(trip?.tanggal_mulai, trip?.tanggal_selesai),
    totalToko: toko.length,
    dikunjungi: toko.filter((t) => t.dikunjungi).length,
    sampelBawa: sampel.reduce((s, x) => s + (Number(x.qty) || 0), 0),
    sampelTerbagi: sampel.reduce((s, x) => s + (Number(x.terbagi) || 0), 0),
    modal,
    terpakai,
    sisa: modal - terpakai,
    overBudget: terpakai > modal,
    persenModal:
      modal > 0 ? Math.min(100, Math.round((terpakai / modal) * 100)) : terpakai > 0 ? 100 : 0,
  };
}

export function sortTrips(trips: Trip[] | null | undefined): Trip[] {
  const rank: Record<string, number> = { berjalan: 0, rencana: 1, selesai: 2, batal: 3 };
  return [...(trips ?? [])].sort((a, b) => {
    const ra = rank[a.status] ?? 9;
    const rb = rank[b.status] ?? 9;
    if (ra !== rb) return ra - rb;
    const cmp = (a.tanggal_mulai ?? "").localeCompare(b.tanggal_mulai ?? "");
    return ra <= 1 ? cmp : -cmp;
  });
}

/** Trips to pin on top: marked as running, or planned for today. */
export function activeTrips(
  trips: Trip[] | null | undefined,
  today: string = localDateStr(),
): Trip[] {
  return sortTrips(trips).filter(
    (t) =>
      t.status === "berjalan" ||
      (t.status === "rencana" && t.tanggal_mulai <= today && t.tanggal_selesai >= today),
  );
}

export function validateTrip({
  nama,
  tanggal_mulai,
  tanggal_selesai,
}: Partial<CreateTripInput>): string {
  if (!(nama ?? "").trim()) return "Nama jadwal wajib diisi.";
  if (!tanggal_mulai || !tanggal_selesai) return "Tanggal mulai & selesai wajib diisi.";
  if (tanggal_selesai < tanggal_mulai) return "Tanggal selesai tidak boleh sebelum tanggal mulai.";
  return "";
}

const LINK_CHARS = "abcdefghijkmnpqrstuvwxyz23456789";
export function newLinkCode(len = 6): string {
  const bytes = new Uint8Array(len);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < len; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => LINK_CHARS[b % LINK_CHARS.length]).join("");
}

export function addTokoToTrip(list: TripToko[] | null | undefined, toko: TokoLike): TripToko[] {
  if ((list ?? []).some((t) => t.toko_id === toko.id)) return list ?? [];
  return [
    ...(list ?? []),
    {
      toko_id: toko.id,
      nama: toko.nama,
      daerah: toko.daerah ?? "",
      dikunjungi: false,
      link: newLinkCode(),
    },
  ];
}
export const removeTokoFromTrip = (
  list: TripToko[] | null | undefined,
  tokoId: string,
): TripToko[] => (list ?? []).filter((t) => t.toko_id !== tokoId);
export const toggleTokoVisited = (
  list: TripToko[] | null | undefined,
  tokoId: string,
): TripToko[] =>
  (list ?? []).map((t) => (t.toko_id === tokoId ? { ...t, dikunjungi: !t.dikunjungi } : t));

export function addSampelToTrip(list: TripSampel[] | null | undefined, kode: string): TripSampel[] {
  if ((list ?? []).some((s) => s.kode === kode)) return list ?? [];
  return [...(list ?? []), { kode, qty: 1, terbagi: 0 }];
}
export const removeSampelFromTrip = (
  list: TripSampel[] | null | undefined,
  kode: string,
): TripSampel[] => (list ?? []).filter((s) => s.kode !== kode);
export function changeSampelQty(
  list: TripSampel[] | null | undefined,
  kode: string,
  field: "qty" | "terbagi",
  delta: number,
): TripSampel[] {
  return (list ?? []).map((s) => {
    if (s.kode !== kode) return s;
    const next = { ...s };
    if (field === "qty") {
      next.qty = Math.max(0, (Number(s.qty) || 0) + delta);
      next.terbagi = Math.min(Number(s.terbagi) || 0, next.qty);
    } else {
      next.terbagi = Math.min(Math.max(0, (Number(s.terbagi) || 0) + delta), Number(s.qty) || 0);
    }
    return next;
  });
}

let biayaSeq = 0;
const newId = (): string =>
  globalThis.crypto?.randomUUID?.() ?? `b-${Date.now().toString(36)}-${(biayaSeq++).toString(36)}`;
export function addBiaya(
  list: TripBiaya[] | null | undefined,
  {
    tanggal,
    kategori,
    jumlah,
    catatan,
  }: { tanggal: string; kategori: string; jumlah: number | string; catatan?: string | null },
): TripBiaya[] {
  const n = Math.round(Number(jumlah) || 0);
  if (n <= 0) return list ?? [];
  return [
    ...(list ?? []),
    { id: newId(), tanggal, kategori, jumlah: n, catatan: (catatan ?? "").trim() },
  ];
}
export const removeBiaya = (list: TripBiaya[] | null | undefined, id: string): TripBiaya[] =>
  (list ?? []).filter((b) => b.id !== id);

export function duplicateTripPayload(trip: Trip, today: string = localDateStr()): CreateTripInput {
  return {
    nama: `${trip.nama} (salinan)`,
    tanggal_mulai: today,
    tanggal_selesai: today,
    daerah: trip.daerah ?? [],
    peserta: trip.peserta ?? [],
    modal_awal: 0,
    status: "rencana",
    sampel: (trip.sampel ?? []).map((s) => ({ ...s, terbagi: 0 })),
    toko: (trip.toko ?? []).map((t) => ({ ...t, dikunjungi: false, link: newLinkCode() })),
    biaya: [],
    catatan: "",
  };
}
