export type SampelStatus = "planning" | "draft" | "approved" | "ditahan" | "rejected";

export interface BahanItemFoto {
  nama_bahan?: string;
  kode_bahan?: string | null;
  satuan?: string | null;
  foto?: string | null;
}

export interface ZonaCrop {
  url: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ZonaEntry {
  catatan: string;
  crop: ZonaCrop | null;
  motif: string | null;
  aktif: boolean;
}

export type ZonaCatatan = Record<string, ZonaEntry>;

export type WoSizeEntry = string;

export interface Sampel {
  id: string;
  nomor: string;
  nama: string;
  kode_produk?: string | null;
  tanggal: string | null;
  foto?: string[] | null;
  status: SampelStatus;
  wo_sampel_at?: string | null;
  wo_selesai_at?: string | null;
  wo_sizes?: WoSizeEntry[];
  wo_catatan?: string | null;
  rejection_note?: string | null;
  ditahan_note?: string | null;
  wo_catatan_zona?: ZonaCatatan | null;
  bahan_foto?: string | null;
  bahan_items?: BahanItemFoto[];
  model_foto?: string[];
  urutan?: number | null;
  created_at?: string;
  created_by?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  perubahan?: string | null;
  sesuai_sampel?: boolean | null;
  pinned?: boolean;
  is_repeat?: boolean;
  repeat_dari_id?: string | null;
  repeat_dari_kode?: string | null;
}

export interface PlanningEntry {
  nama: string;
  tanggal: string;
  repeat?: { id: string; kode: string } | null;
}

export interface NewPlan {
  tanggal: string;
  fotos: string[];
  bahanItems: BahanItemFoto[];
  repeat?: { id: string; kode: string } | null;
  notes?: ZonaCatatan | null;
  withSampel?: boolean;
}

export interface PlanEdit {
  fotos: string[];
  bahanItems: BahanItemFoto[];
}

export type DecisionChoice = "approve" | "ditahan" | "reject";

export interface Decision {
  choice: DecisionChoice | null;
  catatan?: string | null;
  alasan?: string | null;
}

export type DecisionsMap = Record<string, Decision>;
export type SampelMap = Record<string, Sampel>;

export interface WoDraft {
  sizes?: WoSizeEntry[];
  zonaCatatan?: ZonaCatatan;
}

export interface HistoryEntryLike {
  changed_at: string;
}

export interface TimelineEntry<T extends HistoryEntryLike = HistoryEntryLike> {
  type: "history";
  at: string;
  raw: T;
}

export interface SampelProduksi {
  batches: Array<{
    id: string;
    batch_no: string;
    kode_produk: string;
    total_kain: number;
    tanggal_produksi: string | null;
  }>;
  jahit: { total: number; disetor: number; selesai: number; diCmt: number };
}
