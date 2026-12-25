export interface RestockDetail {
  size: string;
  warna: string;
  butuh: number;
  gudangQty: number;
  marketQty: number;
  otherMarket?: string | null;
  otherQty?: number;
  menipis: boolean;
  hampirHabis: boolean;
  total: number;
  pendingQty?: number;
}

export interface RestockCard {
  kode: string;
  details: RestockDetail[];
  tanggal?: string | null;
  maxButuh?: number;
  anyHampirHabis?: boolean;
}

export interface PasarRestockData {
  restock: RestockCard[];
  tidak_bergerak: RestockCard[];
}
