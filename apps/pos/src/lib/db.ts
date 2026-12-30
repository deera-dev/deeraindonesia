import Dexie, { type Table } from "dexie";
import type { PosLocation, SaleChange, SaleItem, StokAdjustment } from "../shared/types";

export interface LocalSale {
  id?: number;
  status?: string;
  error_msg?: string | null;
  supabase_id?: string | null;
  client_ref?: string | null;
  date: string;
  created_at: string;
  type?: string;
  location: PosLocation;
  buyer_name?: string | null;
  buyer_hp?: string | null;
  pelanggan_id?: string | null;
  items?: SaleItem[];
  discount?: number;
  total?: number;
  stok_adjustments?: StokAdjustment[];
  created_by_email?: string | null;
  created_by_name?: string | null;
  edit_history?: { note?: string; by?: string; at?: string; changes?: SaleChange[] }[] | null;
  [key: string]: unknown;
}

export interface LocalStokWarna {
  kode: string;
  size: string;
  warna: string;
  gudang?: number;
  cideng?: number;
  tegalgubug?: number;
  [location: string]: unknown;
}

export interface LocalPelanggan {
  id: string;
  nama: string;
  no_hp?: string | null;
  alamat?: string | null;
  updated_at?: string;
  /** Set while the server does not have this row, or this change, yet. */
  sync_state?: "new" | "edited";
  [key: string]: unknown;
}

export type PosDb = Dexie & {
  products: Table<Record<string, unknown> & { kode: string }, string>;
  sales: Table<LocalSale, number>;
  stok_warna: Table<LocalStokWarna, [string, string, string]>;
  pelanggan: Table<LocalPelanggan, string>;
};

export const db = new Dexie("deera_pos") as PosDb;

db.version(1).stores({
  products: "kode, nama, created_at",
  sales: "++id, status, created_at, date",
});

db.version(2).stores({
  products: "kode, nama, created_at",
  sales: "++id, status, created_at, date",
  stok_warna: "[kode+size+warna], kode",
});

db.version(3).stores({
  products: "kode, nama, created_at",
  sales: "++id, status, created_at, date",
  stok_warna: "[kode+size+warna], kode",
  pelanggan: "id, nama, no_hp, updated_at",
});

db.version(4).stores({
  products: "kode, nama, created_at",
  sales: "++id, status, created_at, date, supabase_id",
  stok_warna: "[kode+size+warna], kode",
  pelanggan: "id, nama, no_hp, updated_at",
});
