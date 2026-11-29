import { create } from "zustand";
import { persist } from "zustand/middleware";

// "counted" (progress hitung) TIDAK lagi disimpan di sini -- itu sekarang
// shared lewat tabel stok_opname_counted (lihat queries.js/hooks.js),
// admin: "saya mau semua akun sync, jadi progressnya sama". Yang tersisa
// di sini cuma preferensi UI per device (tab lokasi yg lagi dibuka,
// status panduan) -- wajar beda-beda per orang/device.
export const useStokOpnameSessionStore = create(
  persist(
    (set) => ({
      loc: null,
      guideDismissed: false,

      setLoc: (loc) => set({ loc }),
      dismissGuide: () => set({ guideDismissed: true }),
      showGuide: () => set({ guideDismissed: false }),
    }),
    { name: "stok_opname_session_v1" },
  ),
);
