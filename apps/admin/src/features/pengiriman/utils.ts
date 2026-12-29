import type { PelangganLike } from "./schema";

export function fmtDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "-";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "-";
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const PAPER_WIDTHS_MM: Record<number, { label: string }> = {
  78: { label: "78mm" },
  100: { label: "100mm" },
};

const CSS_PX_PER_MM = 96 / 25.4;

export function mmToPx(mm: number | string): number {
  return Math.round(Number(mm) * CSS_PX_PER_MM);
}

export function isPenerimaLengkap(pelanggan: PelangganLike | null | undefined): boolean {
  return !!(
    pelanggan?.nama?.trim() &&
    pelanggan?.no_hp?.trim() &&
    pelanggan?.alamat?.trim() &&
    pelanggan?.ekspedisi_biasa?.trim()
  );
}

export type PengirimMode = "DEERA" | "MARYAM" | "MANUAL";
export const PENGIRIM_MODES: PengirimMode[] = ["DEERA", "MARYAM", "MANUAL"];
export const PENGIRIM_NAMES: Record<"DEERA" | "MARYAM", string> = {
  DEERA: "DEERA",
  MARYAM: "MARYAM CIDENG",
};

export function resolvePengirimMode(namaPengirim: string): PengirimMode {
  if (namaPengirim === PENGIRIM_NAMES.DEERA) return "DEERA";
  if (namaPengirim === PENGIRIM_NAMES.MARYAM) return "MARYAM";
  return "MANUAL";
}
