import type { BatchStock } from "@deera/shared/lib/batchStock";

export type NumLike = number | string | null | undefined;

export interface KaryawanRef {
  nama: string;
  no_rekening?: string | null;
  nama_bank?: string | null;
  tim?: string | null;
}

export interface TambahanItem {
  label: string;
  jumlah: NumLike;
}

export interface KasbonDeduction {
  kasbon_id: string;
  karyawan_id: string | null;
  nama: string;
  jumlah: number;
}

export interface UnlockLogEntry {
  at: string;
  by: string | null;
}

/** What unlocking a week gives back, or why it can't. */
export interface UnlockPreview {
  kasbon: {
    nama: string;
    jumlah: number;
    sisa?: number;
    sisa_baru?: number;
    dihapus?: boolean;
  }[];
  kas: { jumlah: number; dihapus?: boolean } | null;
  problems: string[];
}

export interface GajianMinggu {
  id: string;
  tanggal_sabtu: string;
  status: "draft" | "final" | string;
  catatan?: string | null;
  total_potong?: number | null;
  total_jahit?: number | null;
  total_finishing?: number | null;
  total_qa?: number | null;
  total_kreatif?: number | null;
  total_cmt?: number | null;
  total_gaji?: number | null;
  pettycash?: number | null;
  tambahan?: TambahanItem[] | null;
  kasbon_deductions?: KasbonDeduction[] | null;
  total_request?: number | null;
  /** Missing until the server can unlock a week. */
  unlock_log?: UnlockLogEntry[] | null;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface GajianTotals {
  potong: number;
  jahit: number;
  finishing: number;
  qa: number;
  kreatif: number;
  cmt: number;
  gaji: number;
}

export interface GajianRequestPayload {
  pettycash: number;
  tambahan: TambahanItem[];
  kasbonDeductions: KasbonDeduction[];
  totalRequest: number;
}

export interface FinalizeGajianPayload extends GajianRequestPayload {
  totals: GajianTotals;
}

export interface KartuItem {
  kode?: string;
  warna?: string;
  ukuran?: string;
  jumlah?: NumLike;
  upah?: NumLike;
  jahit_card_id?: string | null;
  /** Of a typed card, so a save that is tried again can't pay it twice. */
  typed_id?: string;
  _o?: { kode?: string; jumlah?: NumLike } | null;
}

export interface PermakItem {
  keterangan?: string;
  jumlah?: NumLike;
  upah?: NumLike;
}

export interface FinishingItem {
  kode_produk?: string;
  jumlah?: NumLike;
  kancing_per_pcs?: NumLike;
  kancing_qty?: NumLike;
  pakai_lubang?: boolean;
  lubang_per_pcs?: NumLike;
  lubang_qty?: NumLike;
}

interface GajiRowBase {
  id: string;
  gajian_id: string;
  total_upah: number | null;
  catatan?: string | null;
  created_at?: string;
}

export interface GajiPotong extends GajiRowBase {
  karyawan_id: string | null;
  jumlah_pola: number | null;
  jumlah_sampel: number | null;
  qty_potongan: number | null;
  tarif_potongan: number | null;
  karyawan?: KaryawanRef | null;
}

export interface GajiJahit extends GajiRowBase {
  karyawan_id: string | null;
  kartu_items: KartuItem[] | null;
  permak_items: PermakItem[] | null;
  karyawan?: KaryawanRef | null;
}

export interface GajiFinishing extends GajiRowBase {
  karyawan_id?: string | null;
  items: FinishingItem[] | null;
  karyawan?: KaryawanRef | null;
}

export interface GajiQC extends GajiRowBase {
  karyawan_id: string | null;
  kode_produk?: string | null;
  jumlah_pcs: number | null;
  karyawan?: KaryawanRef | null;
}

export interface GajiKreatif extends GajiRowBase {
  karyawan_id: string | null;
  jumlah_video: number | null;
  jumlah_foto: number | null;
  jumlah_logo: number | null;
  karyawan?: KaryawanRef | null;
}

export interface GajiCmt extends GajiRowBase {
  nama_vendor: string | null;
  no_rekening?: string | null;
  nama_bank?: string | null;
  tanggal_kirim?: string | null;
  tanggal_terima?: string | null;
  jumlah_kirim: number | null;
  jumlah_terima: number | null;
  harga_upah: number | null;
}

export type GajiPayload = Record<string, unknown>;

export interface SaveGajiArgs<P = GajiPayload> {
  payload: P;
  editingId?: string | null;
}

export type JahitPayload = GajiPayload & { kartu_items?: KartuItem[] | null };
export type FinishingPayload = GajiPayload & { items?: FinishingItem[] | null };

export type RincianRow<T> = Omit<
  T,
  "id" | "gajian_id" | "created_at" | "catatan" | "karyawan_id"
> & {
  karyawan?: KaryawanRef | null;
};

export interface RincianLine {
  label: string;
  sub: number;
}

export interface PerKaryawanEntry extends Partial<KaryawanRef> {
  total: number;
  rincian: RincianLine[];
}

export type PerKaryawanList = [string, PerKaryawanEntry][];

export interface JahitCard {
  id: string;
  batch_id?: string | null;
  kode_produk?: string | null;
  size?: string | null;
  warna?: string | null;
  qty?: NumLike;
  status?: string | null;
  created_at?: string | null;
  karyawan_id?: string | null;
  karyawan_nama?: string | null;
  cmt_jahit_kirim_id?: string | null;
  gajian_jahit_id?: string | null;
  stok_masuk_log?: { id: string }[] | null;
  produksi_batch?: { upah_jahit?: number | null; tukang_potong_nama?: string | null } | null;
}

export interface CmtJahitKirim {
  id: string;
  kirim_no?: string | null;
  kode_produk?: string | null;
  size?: string | null;
  warna?: string | null;
  qty?: NumLike;
  qty_setor?: NumLike;
  nama_vendor?: string | null;
  harga_upah?: NumLike;
  status?: string | null;
  created_at?: string | null;
  gaji_cmt_id?: string | null;
}

export interface CmtSetoranFull {
  id: string;
  nama_vendor?: string | null;
  harga_upah?: NumLike;
  items?: { qty?: NumLike }[] | null;
  created_at?: string | null;
  gaji_cmt_id?: string | null;
}

export interface PendingCmtGroup {
  namaVendor: string | null | undefined;
  hargaUpah: number;
  jahitIds: string[];
  fullIds: string[];
  jumlahKirim: number;
  jumlahTerima: number;
  totalUpah: number;
}

export interface StokRow {
  kode?: string;
  size: string;
  warna: string;
  gudang?: NumLike;
  cideng?: NumLike;
  tegalgubug?: NumLike;
  ngorder?: NumLike;
}

export interface SoldRow {
  size: string;
  warna: string;
  qty: number;
}

export interface StokMasukLog {
  size: string;
  warna: string;
  qty_kartu: number | null;
  created_at?: string;
}

export interface PendingUnit {
  id: string;
  qty: number;
  size?: string | null;
  warna?: string | null;
  cardId: string | null;
  cmtKirimId: string | null;
  batchId?: string | null;
}

/** Pieces that went into Gudang when their batch was saved (DECISIONS.md §1a). */
export interface FromBatch {
  inStock: number;
  unchecked: number;
  counted: boolean;
}

export interface ReconciliationRow {
  kode: string | undefined;
  size: string;
  warna: string;
  qtyKartu: number | string;
  cardId: string | null;
  cmtKirimId?: string | null;
  batchId?: string | null;
  fromBatch?: FromBatch | null;
  qtyKartuPlaceholder: number;
  stokSaatIni: number;
  terjualSaatIni: number;
  /** Negative when pieces of a new batch leave Gudang again. */
  qtyDitambahkan: number;
}

export interface KodeReconciliation {
  kode: string | undefined;
  jumlahFinance: number;
  cardsSum: number;
  mismatch: boolean;
  rows: ReconciliationRow[];
  soldRows: SoldRow[];
  stokRows: StokRow[];
  batchStock?: BatchStock[];
  loggedHere?: number;
  limit?: number | null;
}

export type IntakeStatus = "ok" | "none" | "empty" | "short" | "blocked";

export interface IntakeCheckResult {
  status: IntakeStatus;
  tambah: number;
  /** Pieces that leave Gudang because fewer were finished than cut. */
  keluar: number;
  kurang: number;
  alasan: string;
}

export interface StockIntakeRow {
  kode: string;
  size: string;
  warna: string;
  qtyKartu: NumLike;
  stokSaatIni: number;
  terjualSaatIni: number;
  qtyDitambahkan: number;
  cardId?: string | null;
  cmtKirimId?: string | null;
  batchId?: string | null;
  fromBatch?: FromBatch | null;
}

export interface ProdukOption {
  kode: string;
  variants?: { size?: string | null }[] | null;
  warna?: string[] | null;
}
