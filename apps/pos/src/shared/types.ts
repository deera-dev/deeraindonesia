export type PosLocation = "gudang" | "cideng" | "tegalgubug" | (string & {});

export interface StokAdjustment {
  kode: string;
  size: string;
  warna: string;
  location: PosLocation;
  delta: number;
}

export interface StokBreakdown {
  location?: PosLocation;
  qty?: number;
}

export interface WarnaQty {
  warna: string;
  qty: number | string;
  breakdown?: StokBreakdown[];
}

export interface SaleItem {
  kode: string;
  nama?: string;
  size?: string;
  warna?: string | WarnaQty[];
  harga?: number;
  qty?: number | string;
  hpp?: number;
  breakdown?: StokBreakdown[];
  [key: string]: unknown;
}

export interface SaleLike {
  buyer_name?: string | null;
  items?: SaleItem[] | null;
}
