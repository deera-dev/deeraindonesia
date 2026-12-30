import { byUse } from "@deera/shared/lib/suggest";
import { fmtTanggalPendek } from "../../shared/lib/format";
import type { Karyawan } from "../karyawan/schema";
import { TIM_OPTIONS } from "../karyawan/utils";
import type { Kasbon, KasbonRiwayat } from "./schema";

const POTONGAN_GAJIAN = /^Potongan gajian (\d{4}-\d{2}-\d{2})$/;

export function potonganGajianTanggal(keterangan: string | null | undefined): string | null {
  return keterangan?.match(POTONGAN_GAJIAN)?.[1] ?? null;
}

export type RiwayatJenis = "bayar" | "tambah";
export type RiwayatEntry = KasbonRiwayat & { jenis: RiwayatJenis; index: number };

/** Payments and additions in one list, newest first. index points into its own array. */
export function riwayatKasbon(k: Pick<Kasbon, "cicilan" | "tambahan">): RiwayatEntry[] {
  return [
    ...(k.cicilan ?? []).map((c, index) => ({ ...c, jenis: "bayar" as const, index })),
    ...(k.tambahan ?? []).map((t, index) => ({ ...t, jenis: "tambah" as const, index })),
  ].sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
}

export function persenTerbayar(k: Pick<Kasbon, "jumlah" | "sisa">): number {
  return k.jumlah > 0 ? Math.round(((k.jumlah - k.sisa) / k.jumlah) * 100) : 0;
}

/** Newest change in a few words, e.g. "bayar 12 Des 2026". */
export function perubahanTerakhir(k: Kasbon): string {
  const last = riwayatKasbon(k)[0];
  if (!last) return `pinjam ${fmtTanggalPendek(k.tanggal)}`;
  const verb =
    last.jenis === "tambah"
      ? "tambah"
      : potonganGajianTanggal(last.keterangan)
        ? "potong gaji"
        : "bayar";
  return `${verb} ${fmtTanggalPendek(last.tanggal)}`;
}

/** People who still owe come first, then team by team. */
export function urutKaryawan(list: Karyawan[], rows: Pick<Kasbon, "karyawan_id" | "status">[]) {
  const owing = new Set(rows.filter((r) => r.status === "belum").map((r) => r.karyawan_id));
  const teams: string[] = TIM_OPTIONS.map((t) => t.value);
  const rank = (k: Karyawan) =>
    owing.has(k.id) ? -1 : teams.includes(k.tim) ? teams.indexOf(k.tim) : teams.length;
  return [...list].sort((a, b) => rank(a) - rank(b) || a.nama.localeCompare(b.nama));
}

/** Notes worth offering again: short ones, the most used first. */
export function catatanPendek(notes: (string | null | undefined)[]): string[] {
  return byUse(notes).filter((note) => note.length <= 40 && !potonganGajianTanggal(note));
}
