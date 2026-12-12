export type KasbonStatus = "belum" | "lunas";

export interface KasbonRiwayat {
  tanggal: string;
  jumlah: number;
  keterangan?: string | null;
}

export interface KasbonKaryawan {
  nama: string;
  no_rekening?: string | null;
  nama_bank?: string | null;
}

export interface Kasbon {
  id: string;
  karyawan_id: string | null;
  tanggal: string;
  jumlah: number;
  keterangan: string | null;
  cicilan: KasbonRiwayat[] | null;
  tambahan?: KasbonRiwayat[] | null;
  sisa: number;
  status: KasbonStatus | string;
  karyawan?: KasbonKaryawan | null;
  created_at?: string;
  updated_at?: string;
}

export type KasbonBelumLunas = Pick<
  Kasbon,
  "id" | "karyawan_id" | "jumlah" | "sisa" | "cicilan" | "keterangan" | "karyawan"
>;

export interface CreateKasbonArgs {
  karyawanId: string;
  tanggal: string;
  jumlah: number;
  keterangan: string | null;
  existingRows?: Kasbon[] | null;
}

export type CreateKasbonResult =
  | { accumulated: true; karyawanNama: string; newJumlah: number }
  | { accumulated: false };

export interface UpdateKasbonJumlahArgs {
  initial: Pick<Kasbon, "id" | "jumlah" | "sisa" | "keterangan">;
  jumlah: number;
  tanggal: string;
  keterangan?: string | null;
}

export interface PayCicilanArgs {
  kasbon: Pick<Kasbon, "id" | "sisa" | "cicilan">;
  jumlah: number;
  tanggal: string;
  keterangan?: string | null;
}

export interface UpdateRiwayatItemArgs {
  kasbon: Pick<Kasbon, "id" | "jumlah" | "sisa" | "cicilan" | "tambahan">;
  jenis: "tambah" | "cicilan" | string;
  index: number;
  tanggal: string;
  jumlah: number;
  keterangan?: string | null;
}

export interface KasbonDeductionArgs {
  jumlah: number;
  tanggal: string;
  keterangan?: string | null;
}

export interface KasbonSaldoResult {
  newSisa: number;
  newStatus: KasbonStatus;
}
