import { useEffect, useRef, useState } from "react";
import type { Karyawan } from "../karyawan/schema";
import {
  useFreshJahit,
  useJahit,
  useJahitSetoranTim,
  useLookupJahitCard,
  useRefreshJahit,
  useSaveJahit,
} from "./hooks";
import {
  buildJahitPayload,
  cardKey,
  draftFromCard,
  draftWithCards,
  type KartuDraft,
  sumKartu,
  sumPcs,
  totalJahit,
} from "./jahitDraft";
import { freshGroups, isTaken, paidCardIds } from "./jahitTeamFresh";
import {
  dropCards,
  dropPerson,
  setTick,
  useJahitTeamDraft,
  useJahitTeamStore,
} from "./jahitTeamStore";
import type { GajiJahit, JahitCard } from "./schema";
import { parseJahitQr } from "./utils";

export interface SewerGroup {
  id: string;
  nama: string;
  cards: KartuDraft[];
  /** Entry this week already has; new cards are added to it. */
  existing: GajiJahit | null;
  pcs: number;
  total: number;
  missingRate: number;
  paidBefore: number;
  on: boolean;
}

export type ScanResult =
  | { kind: "added"; nama: string; card: JahitCard }
  | { kind: "listed"; nama: string; card: JahitCard }
  | { kind: "paid"; nama: string; card: JahitCard }
  | { kind: "ask"; card: JahitCard }
  | { kind: "unknown" }
  | { kind: "missing" };

const needsNoCheck = (g: Pick<SewerGroup, "missingRate" | "paidBefore">) =>
  g.missingRate + g.paidBefore === 0;

/** Everyone in the sewing team with cards to pay this week, in one list. */
export function useJahitTeam(gajianId: string, karyawanList: Karyawan[], offerDeposits: boolean) {
  const { rows, loading: loadingRows, failed: rowsFailed } = useJahit(gajianId);
  const team = karyawanList.filter((k) => k.tim === "jahit");
  const members = team.length > 0 ? team : karyawanList;
  const setoran = useJahitSetoranTim(offerDeposits ? members.map((k) => k.id) : []);
  const { lookup } = useLookupJahitCard();
  const saveJahit = useSaveJahit();
  const refreshRows = useRefreshJahit(gajianId);
  const fresh = useFreshJahit(gajianId);
  const { draft, update } = useJahitTeamDraft(gajianId);
  const { scanned, edits, removed, ticks } = draft;
  const [justSaved, setJustSaved] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const paid = new Set(paidCardIds(rows));
  const isPaid = (id: string) => paid.has(id) || justSaved.includes(id);
  const nameOf = (id: string) => karyawanList.find((k) => k.id === id)?.nama;

  // A saved card stays hidden until the entry that holds it has been loaded.
  useEffect(() => {
    const ids = paidCardIds(rows);
    setJustSaved((p) =>
      p.some((id) => ids.includes(id)) ? p.filter((id) => !ids.includes(id)) : p,
    );
    useJahitTeamStore.getState().update(gajianId, (d) => dropCards(d, ids));
  }, [rows, gajianId]);

  // Kept scans may have been paid in another week since. Saving checks again.
  const freshCard = useRef(fresh.card);
  freshCard.current = fresh.card;
  useEffect(() => {
    if (!offerDeposits) return;
    const store = useJahitTeamStore.getState();
    for (const it of Object.values(store.drafts[gajianId]?.scanned ?? {}).flat()) {
      const id = it.jahitCardId;
      if (!id) continue;
      freshCard.current(id).then(
        (now) => {
          if (isTaken(now, it)) store.update(gajianId, (d) => dropCards(d, [id]));
        },
        () => {},
      );
    }
  }, [gajianId, offerDeposits]);

  let removedCount = 0;
  const ids = [
    ...members.map((k) => k.id),
    ...Object.keys(scanned).filter((id) => !members.some((k) => k.id === id)),
  ];
  const groups: SewerGroup[] = (offerDeposits ? ids : []).flatMap((id) => {
    const seen = new Set<string>();
    const cards = [
      ...(setoran.byKaryawan[id] ?? []).map(draftFromCard),
      ...(scanned[id] ?? []),
    ].flatMap((it) => {
      const cardId = cardKey(it);
      if (seen.has(cardId) || isPaid(cardId)) return [];
      seen.add(cardId);
      if (removed.includes(cardId)) {
        removedCount += 1;
        return [];
      }
      return [{ ...it, ...edits[cardId] }];
    });
    if (cards.length === 0) return [];
    const missingRate = cards.filter((it) => it.rateMissing).length;
    const paidBefore = cards.filter((it) => it.cardStatus === "done").length;
    return [
      {
        id,
        nama: nameOf(id) ?? "—",
        cards,
        existing: rows.find((r) => r.karyawan_id === id) ?? null,
        pcs: sumPcs(cards),
        total: sumKartu(cards),
        missingRate,
        paidBefore,
        on: ticks[id] ?? needsNoCheck({ missingRate, paidBefore }),
      },
    ];
  });

  function addCard(card: JahitCard, karyawanId: string): ScanResult {
    const nama = nameOf(karyawanId) ?? "";
    const listed = groups.some(
      (g) => g.id === karyawanId && g.cards.some((it) => it.jahitCardId === card.id),
    );
    if (listed) return { kind: "listed", nama, card };
    update((d) => ({
      ...d,
      removed: d.removed.filter((id) => id !== card.id),
      scanned: {
        ...d.scanned,
        [karyawanId]: [...(d.scanned[karyawanId] ?? []), draftFromCard(card)],
      },
    }));
    return { kind: "added", nama, card };
  }

  /** Cards typed by hand wait in the list like scanned ones. */
  function addTyped(cards: KartuDraft[], karyawanId: string) {
    update((d) => ({
      ...d,
      scanned: { ...d.scanned, [karyawanId]: [...(d.scanned[karyawanId] ?? []), ...cards] },
    }));
  }

  /** `forId` gets a card that has no sewer yet; a card of someone else stays with them. */
  async function scan(text: string, forId?: string | null): Promise<ScanResult> {
    const cardId = parseJahitQr(text);
    if (!cardId) return { kind: "unknown" };
    const card = await lookup(cardId);
    if (!card) return { kind: "missing" };
    if (paid.has(card.id)) {
      const row = rows.find((r) => r.kartu_items?.some((it) => it.jahit_card_id === card.id));
      return { kind: "paid", nama: row?.karyawan?.nama ?? "", card };
    }
    const sewer = card.karyawan_id && nameOf(card.karyawan_id) ? card.karyawan_id : forId;
    return sewer ? addCard(card, sewer) : { kind: "ask", card };
  }

  function editCards(cardIds: string[], patch: Partial<KartuDraft>) {
    update((d) => {
      const next = { ...d.edits };
      for (const id of cardIds) next[id] = { ...next[id], ...patch };
      return { ...d, edits: next };
    });
  }

  /** One entry per person, one after the other. Returns who failed and what was left out. */
  async function saveAll() {
    setSaving(true);
    const ticked = groups.filter((x) => x.on);
    const saved: string[] = [];
    const failed: { nama: string; error: unknown }[] = [];
    let checked: Awaited<ReturnType<typeof freshGroups>>;
    try {
      checked = await freshGroups(ticked, fresh, (id) => members.some((k) => k.id === id));
    } catch (error) {
      setSaving(false);
      return { saved, failed: ticked.map((g) => ({ nama: g.nama, error })), skipped: [] };
    }
    update((d) => dropCards(d, checked.takenIds));
    for (const g of checked.groups) {
      const entry = draftWithCards(g.existing, g.cards);
      const total = totalJahit(entry, g.existing);
      try {
        await saveJahit({
          payload: buildJahitPayload({ gajianId, karyawanId: g.id, draft: entry, total }),
          editingId: g.existing?.id,
        });
        saved.push(g.nama);
        const cardIds = g.cards.map(cardKey);
        setJustSaved((p) => [...p, ...cardIds]);
        update((d) => dropPerson(dropCards(d, cardIds), g.id));
      } catch (error) {
        failed.push({ nama: g.nama, error });
      }
    }
    await refreshRows();
    setSaving(false);
    return { saved, failed, skipped: checked.skipped };
  }

  return {
    rows,
    groups,
    members,
    loading: loadingRows || setoran.loading,
    /** Without this week's entries a person could get a second one, so saving waits. */
    canSave: !loadingRows && !rowsFailed,
    rowsFailed,
    failedNames: setoran.failedIds.map((id) => nameOf(id) ?? "—"),
    retry: () => {
      setoran.retry();
      if (rowsFailed) void refreshRows();
    },
    toggle: (g: SewerGroup) => update((d) => setTick(d, g.id, !g.on, needsNoCheck(g))),
    editCards,
    removeCard: (cardId: string) => update((d) => ({ ...d, removed: [...d.removed, cardId] })),
    /** Cards someone took out of the list that are still not paid. */
    removedCount,
    restoreRemoved: () => update((d) => ({ ...d, removed: [] })),
    scan,
    addCard,
    addTyped,
    /** After the full form saved this person: load the entry before the list can be used again. */
    afterFormSave: async (id: string) => {
      await refreshRows();
      update((d) => dropPerson(d, id));
    },
    saveAll,
    saving,
  };
}
