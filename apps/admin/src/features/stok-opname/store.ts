import { create } from "zustand";
import { persist } from "zustand/middleware";

interface StokOpnameSessionState {
  loc: string | null;
  guideDismissed: boolean;
  setLoc: (loc: string | null) => void;
  dismissGuide: () => void;
}

export const useStokOpnameSessionStore = create<StokOpnameSessionState>()(
  persist(
    (set) => ({
      loc: null,
      guideDismissed: false,

      setLoc: (loc) => set({ loc }),
      dismissGuide: () => set({ guideDismissed: true }),
    }),
    { name: "stok_opname_session_v1" },
  ),
);
