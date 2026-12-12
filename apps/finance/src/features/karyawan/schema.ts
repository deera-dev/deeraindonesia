export type Tim = "potong" | "jahit" | "finishing" | "qc" | "kreatif" | "lainnya";

export interface Karyawan {
  id: string;
  nama: string;
  tim: Tim | string;
  no_rekening: string | null;
  nama_bank: string | null;
  aktif: boolean;
  catatan?: string | null;
  created_at?: string;
}

export interface KaryawanPayload {
  nama: string;
  tim: Tim | string;
  no_rekening: string | null;
  nama_bank: string | null;
  aktif: boolean;
}
