import type { SaleItem, StokAdjustment } from "../../shared/types";

export type RiwayatCategory = "semua" | "transaksi" | "pelanggan" | "produk" | "stok" | "produksi";

export type RiwayatPreset = "today" | "week" | "month" | "all";

export interface HistorySnapshot {
  kode?: string | null;
  nama?: string | null;
  no_hp?: string | null;
  alamat?: string | null;
  bahan?: string | null;
  hpp?: number | null;
  variants?: { size: string; harga?: number | null }[] | null;
  warna?: string[] | null;
  from_location?: string | null;
  to_location?: string | null;
  [key: string]: unknown;
}

export interface ProductHistoryRow {
  id: string;
  action: string;
  category: string;
  kode: string | null;
  nama: string | null;
  snapshot: HistorySnapshot | null;
  before_snapshot: HistorySnapshot | null;
  user_email: string | null;
  user_name: string | null;
  changed_at: string;
}

export interface LogActivityInput {
  action: string;
  category?: string;
  kode?: string;
  nama?: string;
  snapshot?: unknown;
  before?: unknown;
}

export interface SaleRiwayatItem {
  _id: string;
  _type: "sale";
  changed_at: string;
  action: string;
  category: "transaksi";
  kode: string;
  nama: string;
  user_name: string;
  total: number;
  discount: number;
  location: string;
  buyer_name: string | null;
  buyer_hp: string | null;
  items: SaleItem[];
  stok_adjustments: StokAdjustment[];
}

export interface HistoryRiwayatItem extends ProductHistoryRow {
  _id: string;
  _type: "history";
}

export type RiwayatItem = SaleRiwayatItem | HistoryRiwayatItem;

export interface DateRange {
  dateFrom: string | null;
  dateTo: string | null;
}

export interface ActionMeta {
  label: string;
  badgeCls: string;
}
