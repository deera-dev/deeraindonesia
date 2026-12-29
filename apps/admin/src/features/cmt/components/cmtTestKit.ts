import { vi } from "vitest";

export const api = {
  fetchCmtJahitKirim: vi.fn(),
  fetchAvailablePotonganByKode: vi.fn(),
  createKirimCmtJahit: vi.fn(),
  setorKirimCmtJahit: vi.fn(),
  batalKirimCmtJahit: vi.fn(),
  updateHargaUpahKirim: vi.fn(),
  updateQtyKirimCmtJahitRows: vi.fn(),
  updateKirimCmtJahit: vi.fn(),
  fetchCmtSetoranFull: vi.fn(),
  createSetoranFull: vi.fn(),
  fetchCmtFullKirim: vi.fn(),
  createCmtFullKirim: vi.fn(),
  deleteCmtFullKirim: vi.fn(),
  fetchCmtKasbon: vi.fn(),
  createCmtKasbon: vi.fn(),
  deleteCmtKasbon: vi.fn(),
  fetchGajiCmtFinalizedIds: vi.fn(),
  tandaiCmtJahitDibayarLangsung: vi.fn(),
  fetchCmtVendors: vi.fn(),
  saveCmtVendor: vi.fn(),
};

export const PRODUCTS = [
  {
    kode: "D-01-OSK",
    image: "a.jpg",
    variants: [{ size: "Midi" }, { size: "Gamis" }],
    warna: ["HITAM", "MERAH"],
  },
  { kode: "D-02-SFN", image: null, variants: [], warna: [] },
];

export function resetApi() {
  for (const fn of Object.values(api)) fn.mockReset().mockResolvedValue(undefined);
  for (const fn of [
    api.fetchCmtJahitKirim,
    api.fetchAvailablePotonganByKode,
    api.fetchCmtSetoranFull,
    api.fetchCmtFullKirim,
    api.fetchCmtKasbon,
    api.fetchGajiCmtFinalizedIds,
    api.fetchCmtVendors,
  ]) {
    fn.mockResolvedValue([]);
  }
}

export const kirimRow = (o = {}) => ({
  id: "r1",
  kirim_no: "CMT-1",
  nama_vendor: "Bu Tini",
  kode_produk: "D-01-OSK",
  size: "Midi",
  warna: "HITAM",
  qty: 10,
  qty_setor: null,
  harga_upah: 7000,
  status: "dikirim",
  tanggal_kirim: "2026-12-01",
  estimasi_selesai: null,
  tanggal_setor: null,
  catatan: null,
  created_at: "2026-12-01",
  ...o,
});
