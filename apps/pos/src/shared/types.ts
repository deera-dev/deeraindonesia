export type PosLocation = "gudang" | "cideng" | "tegalgubug" | (string & {});

export interface StokAdjustment {
  kode: string;
  size: string;
  warna: string;
  location: PosLocation;
  delta: number;
  delta_diminta?: number;
}

export interface StokBreakdown {
  location: PosLocation;
  qty: number;
}

export interface WarnaQty {
  nama: string;
  qty: number;
  breakdown?: StokBreakdown[];
}

export interface SaleItem {
  kode: string;
  nama?: string;
  size?: string;
  warna?: string | WarnaQty[] | null;
  harga?: number;
  qty?: number | null;
  hpp?: number;
  breakdown?: StokBreakdown[];
  [key: string]: unknown;
}

export interface SaleLike {
  buyer_name?: string | null;
  items?: SaleItem[] | null;
}

export interface ProductVariant {
  size: string;
  harga: number;
  ld?: number;
  pb?: number;
}

export type StokByWarna = Record<string, Record<string, Record<string, number>>>;

export interface PosProduct {
  kode: string;
  nama?: string;
  bahan?: string;
  image?: string | null;
  hpp?: number | null;
  warna?: string[] | null;
  variants?: ProductVariant[] | null;
  stokByWarna?: StokByWarna;
  [key: string]: unknown;
}
