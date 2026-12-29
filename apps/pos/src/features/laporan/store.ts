import { create } from "zustand";
import { DEFAULT_SUB_TAB, type LaporanSubTab } from "./subTabs";

export const useLaporanSubTabStore = create<{
  subTab: LaporanSubTab;
  setSubTab: (subTab: LaporanSubTab) => void;
}>()((set) => ({
  subTab: DEFAULT_SUB_TAB,
  setSubTab: (subTab) => set({ subTab }),
}));
