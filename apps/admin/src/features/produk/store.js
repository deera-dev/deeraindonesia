import { create } from "zustand";

export const DEFAULT_PRODUCT_FILTER = {
  size: "",
  warna: "",
  stokStatus: "semua",
  lokasi: "semua",
  hargaMin: "",
  hargaMax: "",
  hppMin: "",
  hppMax: "",
  // "semua" | "cideng" | "tegalgubug" -- filter kode yg BELUM PERNAH
  // dibawa ke pasar itu (lihat `belumKePasarMap`, get_kode_belum_ke_pasar).
  belumKePasar: "semua",
  sort: "terbaru",
  // Produk "sold out permanen" (lihat utils.js filterAndSortProducts)
  // disembunyikan dari grid utama by default -- admin harus sengaja
  // pilih "Nonaktif"/"Semua" di filter utk melihatnya lagi.
  statusProduk: "aktif",
};

export const useProductFilterStore = create((set, get) => ({
  applied: { ...DEFAULT_PRODUCT_FILTER },
  draft: { ...DEFAULT_PRODUCT_FILTER },
  isModalOpen: false,

  openModal: () => set((s) => ({ isModalOpen: true, draft: { ...s.applied } })),
  closeModal: () => set((s) => ({ isModalOpen: false, draft: { ...s.applied } })),

  setDraft: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),

  applyDraft: () => set((s) => ({ applied: { ...s.draft }, isModalOpen: false })),

  resetAll: () =>
    set({
      applied: { ...DEFAULT_PRODUCT_FILTER },
      draft: { ...DEFAULT_PRODUCT_FILTER },
      isModalOpen: false,
    }),
}));
