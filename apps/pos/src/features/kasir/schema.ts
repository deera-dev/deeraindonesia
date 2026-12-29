import type { LocalSale } from "../../lib/db";
import type {
  PosLocation,
  PosProduct,
  ProductVariant,
  SaleItem,
  StokBreakdown,
  WarnaQty,
} from "../../shared/types";

export type DiskonMode = "rp" | "persen";

export interface CartItem {
  key: string;
  kode: string;
  size: string;
  harga: number;
  hpp: number;
  qty: number | null;
  warna: WarnaQty[] | null;
  image?: string | null;
  breakdown?: StokBreakdown[];
  [key: string]: unknown;
}

export interface EditingKeep {
  id: string;
  buyer_name: string | null;
  buyer_hp: string | null;
  pelanggan_id: string | null;
}

export interface WarnaPanelState {
  product: PosProduct;
  variant: ProductVariant;
}

export type LocationQtyMap = Partial<Record<PosLocation, number>>;

export interface SizeDraft {
  warna: Record<string, number>;
  breakdown: Record<string, LocationQtyMap>;
}

export interface ExchangeInput {
  originalSale: LocalSale | null;
  pickedSale?: LocalSale | null;
  items: SaleItem[];
  total: number;
  clientRef?: string;
}

export interface KasirStruk {
  date: string;
  created_at: string;
  type: "sale" | "tukar_tambah";
  location: PosLocation;
  buyer_name: string | null;
  buyer_hp: string | null;
  created_by_name: string;
  items: SaleItem[];
  discount: number;
  total: number;
  saleSubtotal?: number;
  returTotal?: number;
}
