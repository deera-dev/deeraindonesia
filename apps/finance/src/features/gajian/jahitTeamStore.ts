import { create } from "zustand";
import { persist } from "zustand/middleware";
import { cardKey, type KartuDraft } from "./jahitDraft";

/** What was picked in the sewing list of one week and is not saved yet. */
export interface JahitTeamDraft {
  /** Cards scanned or typed by hand, per sewer. */
  scanned: Record<string, KartuDraft[]>;
  /** Changed pcs and wages, per card. */
  edits: Record<string, Partial<KartuDraft>>;
  removed: string[];
  ticks: Record<string, boolean>;
}

const EMPTY: JahitTeamDraft = { scanned: {}, edits: {}, removed: [], ticks: {} };

interface JahitTeamStore {
  drafts: Record<string, JahitTeamDraft>;
  update: (gajianId: string, change: (d: JahitTeamDraft) => JahitTeamDraft) => void;
}

const isEmpty = (d: JahitTeamDraft) =>
  d.removed.length === 0 &&
  [d.scanned, d.edits, d.ticks].every((part) => Object.keys(part).length === 0);

export const useJahitTeamStore = create<JahitTeamStore>()(
  persist(
    (set) => ({
      drafts: {},
      update: (gajianId, change) =>
        set((s) => {
          const before = s.drafts[gajianId] ?? EMPTY;
          const next = change(before);
          if (next === before) return s;
          const { [gajianId]: _old, ...rest } = s.drafts;
          return { drafts: isEmpty(next) ? rest : { ...rest, [gajianId]: next } };
        }),
    }),
    { name: "gajian_jahit_draft_v1" },
  ),
);

export function useJahitTeamDraft(gajianId: string) {
  const draft = useJahitTeamStore((s) => s.drafts[gajianId] ?? EMPTY);
  const update = (change: (d: JahitTeamDraft) => JahitTeamDraft) =>
    useJahitTeamStore.getState().update(gajianId, change);
  return { draft, update };
}

const without = <T>(map: Record<string, T>, ids: Set<string>) =>
  Object.fromEntries(Object.entries(map).filter(([id]) => !ids.has(id)));

/** Forgets everything about these cards, so an old draft can't bring them back. */
export function dropCards(d: JahitTeamDraft, cardIds: Iterable<string>): JahitTeamDraft {
  const ids = new Set(cardIds);
  const known =
    d.removed.some((id) => ids.has(id)) ||
    Object.keys(d.edits).some((id) => ids.has(id)) ||
    Object.values(d.scanned).some((list) => list.some((it) => ids.has(cardKey(it))));
  if (!known) return d;
  return {
    ...d,
    removed: d.removed.filter((id) => !ids.has(id)),
    edits: without(d.edits, ids),
    scanned: Object.fromEntries(
      Object.entries(d.scanned)
        .map(([id, list]) => [id, list.filter((it) => !ids.has(cardKey(it)))] as const)
        .filter(([, list]) => list.length > 0),
    ),
  };
}

/** Keeps a tick only when it differs from the standard, so a card that needs a look later unticks. */
export function setTick(d: JahitTeamDraft, id: string, on: boolean, standard: boolean) {
  const ticks = without(d.ticks, new Set([id]));
  return { ...d, ticks: on === standard ? ticks : { ...ticks, [id]: on } };
}

/** Forgets the scans and the tick of one person. */
export function dropPerson(d: JahitTeamDraft, id: string): JahitTeamDraft {
  const ids = new Set([id]);
  const typed = new Set((d.scanned[id] ?? []).flatMap((it) => it.draftId ?? []));
  return {
    ...d,
    removed: d.removed.filter((r) => !typed.has(r)),
    scanned: without(d.scanned, ids),
    ticks: without(d.ticks, ids),
  };
}
