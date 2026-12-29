import { create } from "zustand";
import { persist } from "zustand/middleware";

interface VisitUsModalState {
  seen: boolean;
  lastShownDate: string | null;
  open: boolean;
  initOpen: () => void;
  show: () => void;
  close: () => void;
}

export const useVisitUsModalStore = create<VisitUsModalState>()(
  persist(
    (set, get) => ({
      seen: false,
      lastShownDate: null,
      open: false,
      initOpen: () => {
        const { seen, lastShownDate } = get();
        set({ open: !seen && !lastShownDate });
      },
      show: () => set({ open: true }),
      close: () => set({ open: false, seen: true }),
    }),
    {
      name: "deera-catalog-visit-us",
      partialize: (state) => ({ seen: state.seen, lastShownDate: state.lastShownDate }),
    },
  ),
);

interface CatalogSearchState {
  open: boolean;
  query: string;
  show: () => void;
  close: () => void;
  setQuery: (query: string) => void;
}

export const useCatalogSearchStore = create<CatalogSearchState>((set) => ({
  open: false,
  query: "",
  show: () => set({ open: true }),
  close: () => set({ open: false, query: "" }),
  setQuery: (query) => set({ query }),
}));

export type CatalogStatus = "terlaris" | "baru";

interface CatalogFilterState {
  open: boolean;
  status: CatalogStatus | null;
  bahan: string | null;
  ukuran: string | null;
  show: () => void;
  close: () => void;
  setStatus: (status: CatalogStatus) => void;
  setBahan: (bahan: string) => void;
  setUkuran: (ukuran: string) => void;
  reset: () => void;
}

export const useCatalogFilterStore = create<CatalogFilterState>((set) => ({
  open: false,
  status: null,
  bahan: null,
  ukuran: null,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
  setStatus: (status) =>
    set((s) => ({ status: s.status === status ? null : status, ukuran: null })),
  setBahan: (bahan) => set((s) => ({ bahan: s.bahan === bahan ? null : bahan })),
  setUkuran: (ukuran) =>
    set((s) => ({ ukuran: s.ukuran === ukuran ? null : ukuran, status: null })),
  reset: () => set({ status: null, bahan: null, ukuran: null }),
}));

interface GrosirInfoState {
  open: boolean;
  show: () => void;
  close: () => void;
}

export const useGrosirInfoStore = create<GrosirInfoState>((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}));

interface CatalogScrollState {
  lastActiveKode: string | null;
  setLastActiveKode: (kode: string | null) => void;
}

export const useCatalogScrollStore = create<CatalogScrollState>((set) => ({
  lastActiveKode: null,
  setLastActiveKode: (kode) => set({ lastActiveKode: kode }),
}));

export type CatalogView = "grid" | "slides";

interface CatalogViewState {
  view: CatalogView;
  setView: (view: CatalogView) => void;
}

export const useCatalogViewStore = create<CatalogViewState>((set) => ({
  view: "grid",
  setView: (view) => set({ view }),
}));
