export interface KeuanganWarnaQty {
  qty?: number | null;
}

export interface KeuanganItem {
  harga?: number | null;
  hpp?: number | null;
  qty?: number | null;
  warna?: KeuanganWarnaQty[] | string | null;
}

export interface KeuanganSale {
  id: string;
  date: string | null;
  created_at: string | null;
  type: string | null;
  total: number | null;
  discount: number | null;
  items: KeuanganItem[] | null;
}

export interface KeuanganRow {
  omset: number;
  keuntungan: number;
  count: number;
}

export interface WeekRow extends KeuanganRow {
  key: string;
  label: string;
}

export interface KeuanganSummary {
  omset: number;
  modal: number;
  keuntungan: number;
  totalDiskon: number;
  totalRetur: number;
  marginPct: number;
  transaksi: number;
  returCount: number;
}
