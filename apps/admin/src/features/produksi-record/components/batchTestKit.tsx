import { vi } from "vitest";

export const BAHAN_OPTIONS = [
  {
    id: "b1",
    nama_bahan: "Wolfis Premium",
    kode_bahan: "WLF",
    satuan: "yard",
    harga_satuan: 25000,
  },
  { id: "b2", nama_bahan: "Sifon Napolly", kode_bahan: "SFN", satuan: "yard", harga_satuan: 30000 },
].map((b) => ({ ...b, jumlah: 100, _type: "beli" as const, _label: b.nama_bahan }));

export const PRODUCTS = [
  { id: "p1", kode: "D-07-OSK", bahan: "Oskelin", image: "oskelin.jpg", warna: ["NAVY"] },
  { id: "p2", kode: "D-90-WLF", bahan: "Wolfis Premium", image: null },
];

export const api = {
  fetchBatches: vi.fn(),
  fetchKaryawanPotong: vi.fn(),
  fetchHppTemplate: vi.fn(),
  createBatches: vi.fn(),
  updateBatch: vi.fn(),
  deleteBatchAndProduct: vi.fn(),
  resyncBahanDipakai: vi.fn(),
};

export function resetApi() {
  api.fetchBatches.mockResolvedValue([]);
  api.fetchKaryawanPotong.mockResolvedValue([
    { id: "k1", nama: "Pak Udin" },
    { id: "k2", nama: "Pak Slamet" },
  ]);
  api.fetchHppTemplate.mockResolvedValue(null);
  api.createBatches.mockResolvedValue({ failures: [] });
  api.updateBatch.mockResolvedValue({ jahitCardsError: null, extraFailures: [] });
}
