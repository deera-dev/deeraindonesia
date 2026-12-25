import type { SaleItem } from "../../shared/types";

export interface SuratJalanSale {
  id?: string | number | null;
  supabase_id?: string | null;
  created_at?: string | null;
  buyer_name?: string | null;
  buyer_hp?: string | null;
  location?: string | null;
  created_by_name?: string | null;
  items?: (SaleItem & { isRetur?: boolean })[] | null;
}

export interface SuratJalanRowData {
  no: number;
  kode: string;
  size: string;
  qty: number;
}

export interface SuratJalanData {
  no: string;
  tanggal: string;
  buyer: string;
  hp: string;
  lokasi: string;
  staff: string;
  rows: SuratJalanRowData[];
  total: number;
  fileName: string;
}
