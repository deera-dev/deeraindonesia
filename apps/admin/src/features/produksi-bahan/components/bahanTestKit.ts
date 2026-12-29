import { vi } from "vitest";
import type { BahanItemRow } from "../schema";

export const api = {
  fetchBahanItems: vi.fn(),
  saveBahanItem: vi.fn(),
  toggleLunas: vi.fn(),
  deleteBahanItem: vi.fn(),
  fetchStokBahan: vi.fn(),
  detectDupes: vi.fn(),
  mergeDupeGroups: vi.fn(),
};

export const bahanRow = (o: Partial<BahanItemRow> = {}): BahanItemRow => ({
  id: "b1",
  nama_bahan: "Wolfis",
  kode_bahan: "WLF-01",
  satuan: "yard",
  jumlah: 10,
  harga_satuan: 15000,
  total_harga: 150000,
  tanggal: "2026-01-05",
  jatuh_tempo: "2026-05-05",
  status_bayar: "belum",
  catatan: null,
  foto_url: null,
  ...o,
});

export function resetApi({
  pembelian = [],
  pinjam = [],
}: {
  pembelian?: BahanItemRow[];
  pinjam?: BahanItemRow[];
} = {}) {
  for (const fn of Object.values(api)) fn.mockReset().mockResolvedValue(undefined);
  api.fetchBahanItems.mockImplementation(async (table: string) =>
    table === "bahan_pinjam" ? pinjam : pembelian,
  );
  api.fetchStokBahan.mockResolvedValue([]);
  api.detectDupes.mockResolvedValue([]);
}
