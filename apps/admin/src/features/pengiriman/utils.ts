import type { PelangganLike, Pengiriman } from "./schema";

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

/** Mobile numbers in the groups people read them in; anything else stays as typed. */
export function fmtPhone(raw: string | null | undefined): string {
  const text = (raw ?? "").trim();
  if (!/^\+?[\d\s().-]+$/.test(text)) return text;
  const digits = text.replace(/\D/g, "").replace(/^62/, "0");
  if (!/^08\d{8,11}$/.test(digits)) return text;
  const middle = digits.length === 10 ? 7 : 8;
  return `${digits.slice(0, 4)}-${digits.slice(4, middle)}-${digits.slice(middle)}`;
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

/** What a receiver fills in; one from an earlier shipment may not be a customer. */
export interface Receiver {
  id: string | null;
  nama: string;
  no_hp?: string | null;
  alamat?: string | null;
  ekspedisi_biasa?: string | null;
}

/** Receivers of earlier shipments, each once, with the details used last. */
export function previousReceivers(list: Pengiriman[], max = 12): Receiver[] {
  const seen = new Map<string, Receiver>();
  for (const p of [...list].sort((a, b) => b.tanggal.localeCompare(a.tanggal))) {
    const nama = p.nama_penerima?.trim();
    const key = p.pelanggan_id ?? nama?.toUpperCase();
    if (!nama || !key || seen.has(key)) continue;
    seen.set(key, {
      id: p.pelanggan_id ?? null,
      nama,
      no_hp: p.no_telp_penerima,
      alamat: p.alamat,
      ekspedisi_biasa: p.nama_ekspedisi,
    });
  }
  return [...seen.values()].slice(0, max);
}
