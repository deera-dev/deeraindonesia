import { create } from "zustand";
import type { HppFilter } from "./schema";

export const DEFAULT_HPP_FILTER: HppFilter = {
  hppMin: "",
  hppMax: "",
  sort: "terbaru",
};

interface HppTemplateFilterState {
  applied: HppFilter;
  draft: HppFilter;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  setDraft: (patch: Partial<HppFilter>) => void;
  applyDraft: () => void;
  patchApplied: (patch: Partial<HppFilter>) => void;
  resetAll: () => void;
}

export const useHppTemplateFilterStore = create<HppTemplateFilterState>()((set) => ({
  applied: { ...DEFAULT_HPP_FILTER },
  draft: { ...DEFAULT_HPP_FILTER },
  isModalOpen: false,

  openModal: () => set((s) => ({ isModalOpen: true, draft: { ...s.applied } })),
  closeModal: () => set((s) => ({ isModalOpen: false, draft: { ...s.applied } })),

  setDraft: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),

  applyDraft: () => set((s) => ({ applied: { ...s.draft }, isModalOpen: false })),

  patchApplied: (patch) => set((s) => ({ applied: { ...s.applied, ...patch } })),

  resetAll: () =>
    set({
      applied: { ...DEFAULT_HPP_FILTER },
      draft: { ...DEFAULT_HPP_FILTER },
      isModalOpen: false,
    }),
}));
