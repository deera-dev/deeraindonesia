import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { RecentItem, SearchTarget } from "./schema";

interface SearchState {
  isOpen: boolean;
  isReady: boolean;
  hasHeaderButton: boolean;
  target: SearchTarget | null;
  setOpen: (isOpen: boolean) => void;
  setReady: (isReady: boolean, hasHeaderButton: boolean) => void;
  setTarget: (target: SearchTarget | null) => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  isOpen: false,
  isReady: false,
  hasHeaderButton: false,
  target: null,
  setOpen: (isOpen) => set({ isOpen }),
  setReady: (isReady, hasHeaderButton) => set({ isReady, hasHeaderButton }),
  setTarget: (target) => set({ target }),
}));

const MAX_RECENT = 6;

interface RecentState {
  owner: string | null;
  items: RecentItem[];
  add: (owner: string, item: RecentItem) => void;
  clear: () => void;
}

export const useRecentStore = create<RecentState>()(
  persist(
    (set) => ({
      owner: null,
      items: [],
      add: (owner, item) =>
        set((s) => {
          const same = (r: RecentItem) => JSON.stringify(r.target) === JSON.stringify(item.target);
          const kept = s.owner === owner ? s.items.filter((r) => !same(r)) : [];
          return { owner, items: [item, ...kept].slice(0, MAX_RECENT) };
        }),
      clear: () => set({ items: [] }),
    }),
    { name: "deera-search-recent" },
  ),
);
