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
  size?: string;
  warna?: string | WarnaQty[] | null;
  harga?: number;
  qty?: number | null;
  hpp?: number;
  breakdown?: StokBreakdown[];
  [key: string]: unknown;
}

interface ChangedItem {
  kode: string;
  size?: string;
}

export type SaleChange =
  | (ChangedItem & { type: "item_added"; qty: number; harga: number })
  | (ChangedItem & { type: "item_removed"; qty: number; harga: number })
  | (ChangedItem & { type: "qty"; warna?: string; from: number; to: number })
  | (ChangedItem & { type: "price"; from: number; to: number })
  | (ChangedItem & { type: "source"; warna?: string; from: StokBreakdown[]; to: StokBreakdown[] })
  | { type: "discount"; from: number; to: number }
  | { type: "total"; from: number; to: number }
  | { type: "buyer_name"; from: string | null; to: string | null }
  | { type: "buyer_hp"; from: string | null; to: string | null };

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
  bahan?: string;
  image?: string | null;
  hpp?: number | null;
  warna?: string[] | null;
  variants?: ProductVariant[] | null;
  stokByWarna?: StokByWarna;
  [key: string]: unknown;
}
