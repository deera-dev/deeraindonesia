import type { FromBatch } from "../schema";

export function gudangChange(tambah: number, keluar: number): string {
  if (keluar > 0 && tambah > 0) return `+${tambah}, −${keluar}`;
  return keluar > 0 ? `−${keluar}` : `+${tambah}`;
}

export function fromBatchText({ inStock, unchecked, counted }: FromBatch): string {
  if (counted) return "Sudah dihitung waktu stok opname, jadi stoknya tidak diubah.";
  if (unchecked === 0) return `${inStock} pcs sudah masuk Gudang sejak dicatat, sudah dicek.`;
  return `${inStock} pcs sudah masuk Gudang sejak dicatat, ${unchecked} belum dicek.`;
}
