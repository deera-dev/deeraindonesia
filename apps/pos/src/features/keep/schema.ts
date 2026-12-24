import type { PosLocation, SaleItem, StokAdjustment } from "../../shared/types";

export type KeepStatus = "aktif" | "terkirim" | "lunas" | "batal";

export interface KeepOrder {
  id: string;
  date: string;
  created_at: string;
  updated_at?: string;
  location: PosLocation | null;
  buyer_name: string | null;
  buyer_hp: string | null;
  pelanggan_id: string | null;
  items: SaleItem[] | null;
  discount: number | null;
  total: number | null;
  catatan?: string | null;
  status: KeepStatus | (string & {});
  paid_at?: string | null;
  delivered_at?: string | null;
  stok_adjustments?: StokAdjustment[] | null;
  created_by_email?: string | null;
  created_by_name?: string | null;
}

export interface KeepFields {
  items: SaleItem[];
  total: number;
  discount?: number;
  buyerName?: string | null;
  buyerHp?: string | null;
  pelangganId?: string | null;
  location?: PosLocation | null;
}

export interface CreateKeepInput extends KeepFields {
  catatan?: string | null;
  user?: { email?: string | null; name?: string | null } | null;
}

export interface KeepStruk {
  date: string;
  created_at: string;
  type: "sale";
  location: PosLocation | null;
  buyer_name: string | null;
  buyer_hp: string | null;
  created_by_name: string | null;
  items: SaleItem[];
  discount: number;
  total: number;
  belum_lunas?: true;
}
