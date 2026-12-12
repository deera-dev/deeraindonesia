import { create } from "zustand";
import { persist } from "zustand/middleware";

type DraftFields = Record<string, unknown>;

interface RingkasanDraftState {
  drafts: Record<string, DraftFields>;
  setField: (id: string, key: string, value: unknown) => void;
  clear: (id: string) => void;
}

export const useRingkasanDraftStore = create<RingkasanDraftState>()(
  persist(
    (set) => ({
      drafts: {},
      setField: (id, key, value) =>
        set((s) => ({ drafts: { ...s.drafts, [id]: { ...(s.drafts[id] ?? {}), [key]: value } } })),
      clear: (id) =>
        set((s) => {
          const { [id]: _drop, ...rest } = s.drafts;
          return { drafts: rest };
        }),
    }),
    { name: "gajian_ringkasan_draft_v1" },
  ),
);
