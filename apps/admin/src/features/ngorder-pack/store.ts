import { localDateStr } from "@deera/shared/lib/bepUtils";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SelectedMap } from "../transfer/selection";
import type { PackSize } from "./schema";
import { DEFAULT_PACK } from "./utils";

interface PackState {
  size: PackSize;
  /** Null until something was picked, so the slow movers can go in first. */
  selected: SelectedMap | null;
  day: string;
  setSize: (size: PackSize) => void;
  setSelected: (selected: SelectedMap | null) => void;
}

export const useNgorderPackStore = create<PackState>()(
  persist(
    (set) => ({
      size: DEFAULT_PACK,
      selected: null,
      day: "",
      setSize: (size) => set({ size }),
      setSelected: (selected) => set({ selected, day: localDateStr() }),
    }),
    {
      name: "ngorder_pack_v1",
      partialize: ({ size, selected, day }) => ({ size, selected, day }),
      // Yesterday's picks no longer fit today's stock and sales.
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<PackState>;
        const isToday = s.day === localDateStr();
        return {
          ...current,
          size: s.size ?? current.size,
          day: s.day ?? "",
          selected: isToday ? (s.selected ?? null) : null,
        };
      },
    },
  ),
);
