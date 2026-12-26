export interface CmtJahitKirimRow {
  id: string;
  kirim_no: string;
  nama_vendor: string;
  tanggal_kirim: string;
  estimasi_selesai: string | null;
  tanggal_setor: string | null;
  harga_upah: number;
  kode_produk: string;
  nama_produk: string;
  size: string;
  warna: string;
  qty: number;
  qty_setor: number | null;
  status: "dikirim" | "setor" | "selesai" | "batal";
  catatan: string | null;
  created_at: string;
  gaji_cmt_id?: string | null;
  dibayar_langsung?: boolean | null;
  dibayar_langsung_at?: string | null;
  dibayar_langsung_jumlah?: number | null;
}

export interface JahitCardAvailable {
  id: string;
  kode_produk: string;
  nama_produk: string;
  size: string;
  warna: string;
  qty: number;
  status?: string;
}

export interface CmtSetoranFullRow {
  id: string;
  nama_vendor: string;
  kode_produk: string;
  nama_produk: string | null;
  tanggal_setor: string;
  items: SetoranFullItem[];
  harga_upah: number;
  total_upah: number;
  catatan: string | null;
  created_at: string;
}

export interface SetoranFullItem {
  size: string;
  warna: string;
  qty: number | string;
}

export interface CmtFullKirimRow {
  id: string;
  nama_vendor: string;
  tanggal_kirim: string;
  estimasi_selesai: string | null;
  bahan: BahanKirimItem[];
  catatan: string | null;
  created_at: string;
}

export interface BahanKirimItem {
  nama_bahan: string;
  kode_bahan: string | null;
  satuan: string;
  jumlah: number | string;
}

export interface CardGroup {
  kode_produk: string;
  nama_produk: string;
  size: string;
  warna: string;
  qty: number;
  cardIds: string[];
}

export interface KirimGroup {
  kirimNo: string;
  namaVendor: string;
  tanggalKirim: string;
  estimasiSelesai: string | null;
  tanggalSetor: string | null;
  hargaUpah: number;
  rows: CmtJahitKirimRow[];
  status: "dikirim" | "setor" | "selesai" | "batal";
  totalQtyKirim: number;
  totalQtySetor: number;
  gajiCmtId: string | null;
  dibayarLangsung: boolean;
  dibayarLangsungJumlah: number | null;
  dibayarLangsungAt: string | null;
}

export interface KodeGroup<R = CmtJahitKirimRow> {
  kode: string;
  namaProduk: string;
  rows: R[];
  totalQty: number;
}

export interface CmtKasbonPotongan {
  tanggal: string;
  jumlah: number;
  kirim_no: string;
}

export interface CmtKasbonRow {
  id: string;
  nama_vendor: string;
  tanggal: string;
  jumlah: number;
  sisa: number;
  status: "belum" | "lunas";
  keterangan: string | null;
  riwayat_potongan: CmtKasbonPotongan[] | null;
  created_at?: string;
}

export interface TandaiDibayarTarget {
  group: KirimGroup;
  totalModal: number;
  kasbonDipakai: number;
  totalBersih: number;
}

export interface CmtVendor {
  nama: string;
  lokasi: string | null;
  upahTerakhir: number | null;
}
