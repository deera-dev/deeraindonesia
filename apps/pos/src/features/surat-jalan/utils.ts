import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { effectiveQty } from "../../shared/lib/salesUtils";
import type { SuratJalanData, SuratJalanRowData, SuratJalanSale } from "./schema";

const LABELS = LOCATION_LABELS as Record<string, string | undefined>;

const BULAN = [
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

function validDate(iso: string | null | undefined): Date {
  const d = iso ? new Date(iso) : new Date();
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export function buildSuratJalanRows(sale: SuratJalanSale | null | undefined): SuratJalanRowData[] {
  const map = new Map<string, Omit<SuratJalanRowData, "no">>();
  for (const item of sale?.items ?? []) {
    if (!item?.kode || item.isRetur) continue;
    const qty = Number(effectiveQty(item)) || 0;
    if (qty <= 0) continue;
    const kode = String(item.kode).toUpperCase();
    const size = String(item.size ?? "").toUpperCase();
    const key = `${kode}|${size}`;
    const prev = map.get(key);
    if (prev) prev.qty += qty;
    else map.set(key, { kode, size, qty });
  }
  return [...map.values()].map((r, i) => ({ no: i + 1, ...r }));
}

export function totalPcs(rows: SuratJalanRowData[]): number {
  return rows.reduce((s, r) => s + r.qty, 0);
}

export function formatTanggal(iso: string | null | undefined): string {
  const d = validDate(iso);
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

export function suratJalanNo(sale: SuratJalanSale | null | undefined): string {
  const d = validDate(sale?.created_at);
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const id = String(sale?.supabase_id ?? sale?.id ?? "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 4)
    .toUpperCase();
  return id ? `SJ-${ymd}-${id}` : `SJ-${ymd}`;
}

export function suratJalanFileName(sale: SuratJalanSale | null | undefined, no: string): string {
  const buyer = String(sale?.buyer_name ?? "")
    .replace(/[^A-Za-z0-9 ]+/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return `Surat-Jalan-${buyer ? `${buyer}-` : ""}${no}.pdf`;
}

export function buildSuratJalanData(sale: SuratJalanSale | null | undefined): SuratJalanData {
  const rows = buildSuratJalanRows(sale);
  const no = suratJalanNo(sale);
  return {
    no,
    tanggal: formatTanggal(sale?.created_at),
    buyer: sale?.buyer_name ? String(sale.buyer_name).toUpperCase() : "",
    hp: sale?.buyer_hp ?? "",
    lokasi: (sale?.location ? LABELS[sale.location] : undefined) ?? sale?.location ?? "",
    staff: sale?.created_by_name ? String(sale.created_by_name).toUpperCase() : "",
    rows,
    total: totalPcs(rows),
    fileName: suratJalanFileName(sale, no),
  };
}
