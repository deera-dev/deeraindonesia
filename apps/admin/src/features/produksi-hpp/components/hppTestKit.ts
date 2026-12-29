import { vi } from "vitest";
import type { BahanItem, HppTemplate, ProduksiBatchLike } from "../schema";

export const api = {
  fetchHppTemplates: vi.fn(),
  fetchHppConfig: vi.fn(),
  fetchHppConfigRows: vi.fn(),
  fetchBahanOptions: vi.fn(),
  saveHppTemplates: vi.fn(),
  deleteHppTemplate: vi.fn(),
  seedHppTemplateBahan: vi.fn(),
  saveHppConfigValue: vi.fn(),
};

export const data = {
  products: [] as { kode: string; image?: string; bahan?: string; warna?: string[] }[],
  batches: [] as ProduksiBatchLike[],
};

export const CONFIG = {
  kancing_satuan: 500,
  plastik: 1800,
  hangtag: 200,
  tali_hangtag: 100,
  merk: 200,
  pin: 2800,
  kain_keras: 200,
  poin_denny: 10000,
  poin_haikal: 10000,
  studio: 100000,
};

export const oskelin: BahanItem = {
  bahan_id: "b1",
  bahan_type: "beli",
  nama_bahan: "Oskelin",
  kode_bahan: "OSK-1",
  jenis: "motif",
  qty_dipakai: 9,
  untuk_n_baju: 3,
  satuan_ukur: "meter",
  satuan: "yard",
  harga_satuan: 21500,
  warna_qtys: [
    { warna: "HITAM", qty: 4 },
    { warna: "MERAH", qty: 5 },
  ],
  qty_per_baju: 3.28,
  subtotal: 1,
};

export const wolfis: BahanItem = {
  bahan_id: "p1",
  bahan_type: "pinjam",
  nama_bahan: "Wolfis",
  kode_bahan: null,
  jenis: "tambahan",
  qty_dipakai: 1.5,
  untuk_n_baju: 2,
  satuan_ukur: "yard",
  satuan: "yard",
  harga_satuan: 15000,
  warna_qtys: [],
  qty_per_baju: 0.75,
  subtotal: 11250,
};

export const template = (o: Partial<HppTemplate> = {}): HppTemplate => ({
  id: "t1",
  kode_produk: "D-07-OSK",
  total_hpp: 85000,
  bahan_items: [oskelin, wolfis],
  upah_jahit: 30000,
  bordir: 5000,
  kancing_qty: 2,
  biaya_studio: 0,
  kancing_extra: [
    { label: "Renda", qty: 30, satuan: "cm", harga_per: 50 },
    { label: "Kosong", qty: 0, harga_per: 5 },
  ],
  ...o,
});

/** What cutting a batch leaves behind: the fabrics, nothing filled in. */
export const seeded = (kode: string, bahan: BahanItem[] = [oskelin]): HppTemplate =>
  template({
    id: `seed-${kode}`,
    kode_produk: kode,
    total_hpp: 0,
    bahan_items: bahan.map((b) => ({
      ...b,
      qty_dipakai: "",
      satuan_ukur: b.satuan,
      untuk_n_baju: "",
      warna_qtys: [],
      qty_per_baju: 0,
      subtotal: 0,
    })),
    upah_jahit: 0,
    bordir: 0,
    kancing_qty: 0,
    kancing_extra: [],
  });

export const batch = (kode_produk: string, o: Partial<ProduksiBatchLike> = {}) => ({
  id: `batch-${kode_produk}`,
  kode_produk,
  batch_no: "PROD-1",
  created_at: "2026-12-12T00:00:00Z",
  tanggal_produksi: "2026-12-12",
  sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 15 }] }],
  ...o,
});

export function resetKit(o: {
  templates?: HppTemplate[];
  products?: typeof data.products;
  batches?: ProduksiBatchLike[];
  bahanOptions?: unknown[];
}) {
  for (const fn of Object.values(api)) fn.mockReset().mockResolvedValue(undefined);
  api.fetchHppTemplates.mockResolvedValue(o.templates ?? []);
  api.fetchHppConfig.mockResolvedValue(CONFIG);
  api.fetchHppConfigRows.mockResolvedValue([]);
  api.fetchBahanOptions.mockResolvedValue(o.bahanOptions ?? []);
  data.products = o.products ?? [];
  data.batches = o.batches ?? [];
}
