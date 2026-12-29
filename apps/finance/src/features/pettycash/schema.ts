export type PettycashJenis = "isi" | "keluar";

export interface Pettycash {
  id: string;
  tanggal: string;
  jenis: PettycashJenis | string;
  kategori: string;
  keterangan: string | null;
  jumlah: number;
  created_by?: string | null;
  created_at?: string;
}

export interface PettycashPayload {
  tanggal: string;
  jenis: PettycashJenis | string;
  kategori: string;
  keterangan: string | null;
  jumlah: number;
}
