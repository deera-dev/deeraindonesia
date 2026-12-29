import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, DiskonMode, EditingKeep, ExchangeInput } from "./schema";

interface KasirDraft {
  cart: CartItem[];
  showDiskon: boolean;
  diskonInput: string;
  diskonMode: DiskonMode;
  editingKeep: EditingKeep | null;
  exchange: ExchangeInput | null;
}

interface KasirDraftState extends KasirDraft {
  setCart: (updater: CartItem[] | ((prev: CartItem[]) => CartItem[])) => void;
  setShowDiskon: (v: boolean) => void;
  setDiskonInput: (v: string) => void;
  setDiskonMode: (v: DiskonMode) => void;
  setEditingKeep: (v: EditingKeep | null) => void;
  setExchange: (v: ExchangeInput | null) => void;
  resetDraft: () => void;
}

const DRAFT_KEY = "pos_kasir_draft_v1";

const EMPTY_DRAFT: KasirDraft = {
  cart: [],
  showDiskon: false,
  diskonInput: "",
  diskonMode: "rp",
  editingKeep: null,
  exchange: null,
};

export const useKasirDraftStore = create<KasirDraftState>()(
  persist(
    (set) => ({
      ...EMPTY_DRAFT,
      setCart: (updater) =>
        set((s) => ({ cart: typeof updater === "function" ? updater(s.cart) : updater })),
      setShowDiskon: (v) => set({ showDiskon: v }),
      setDiskonInput: (v) => set({ diskonInput: v }),
      setDiskonMode: (v) => set({ diskonMode: v }),
      setEditingKeep: (v) => set({ editingKeep: v }),
      setExchange: (v) => set({ exchange: v }),
      resetDraft: () => set({ ...EMPTY_DRAFT }),
    }),
    {
      name: DRAFT_KEY,
      partialize: (state) => ({
        cart: state.cart,
        showDiskon: state.showDiskon,
        diskonInput: state.diskonInput,
        diskonMode: state.diskonMode,
        editingKeep: state.editingKeep,
        exchange: state.exchange,
      }),
    },
  ),
);

interface KasirViewState {
  showPhotos: boolean;
  setShowPhotos: (v: boolean) => void;
}

export const useKasirViewStore = create<KasirViewState>()(
  persist(
    (set) => ({
      showPhotos: false,
      setShowPhotos: (v) => set({ showPhotos: v }),
    }),
    { name: "pos_kasir_view_v1" },
  ),
);
