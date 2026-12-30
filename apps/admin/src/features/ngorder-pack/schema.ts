import type { KeepItem } from "@deera/shared/features/keep/utils";
import type { StokWarnaRow } from "@deera/shared/features/stok/schema";
import type { Transfer } from "@deera/shared/features/transfers/schema";
import type { BukuPotonganData } from "../buku-potongan/schema";
import type { SelectedMap } from "../transfer/selection";

export interface PackSize {
  /** Series per size: this many of each color. */
  seri: number;
  /** Loose pieces per size, to show around. */
  sample: number;
}

export interface SoldItem extends KeepItem {
  harga?: number | null;
  hpp?: number | null;
}

export interface SoldRow {
  date: string | null;
  type: string | null;
  discount?: number | null;
  items: SoldItem[] | null;
}

export interface PackSources {
  /** Sales and returns of the last SALES_DAYS days. */
  sales: SoldRow[];
  everSold: BukuPotonganData["soldMap"];
  allStock: BukuPotonganData["stokRows"];
  gudang: StokWarnaRow[];
  carried: StokWarnaRow[];
  kept: KeepItem[];
  pending: Transfer[];
}

export interface PackProduct {
  kode: string;
  image?: string | null;
  warna?: string[] | null;
  created_at?: string | null;
}

export interface PackCandidate {
  kode: string;
  /** What may leave Gudang: without kept pieces and other waiting transfers. */
  rows: StokWarnaRow[];
  colorCount: number;
  pack: SelectedMap;
  why: string;
  notes: string[];
  isSlow: boolean;
  /** Slow, and nothing of it is on its way to Ngorder already. */
  isAuto: boolean;
  /** Pieces that would still be there after three more months at this pace. */
  stuck: number;
}
