import { useEffect, useState } from "react";
import type { Karyawan } from "../karyawan/schema";
import {
  useJahit,
  useJahitSetoranTim,
  useLookupJahitCard,
  useRefreshJahit,
  useSaveJahit,
} from "./hooks";
import {
  buildJahitPayload,
  draftFromCard,
  draftWithCards,
  type KartuDraft,
  sumKartu,
  sumPcs,
  totalJahit,
} from "./jahitDraft";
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

type ById<T> = Record<string, T>;

/** Everyone in the sewing team with cards to pay this week, in one list. */
export function useJahitTeam(gajianId: string, karyawanList: Karyawan[], offerDeposits: boolean) {
  const { rows, loading: loadingRows, failed: rowsFailed } = useJahit(gajianId);
  const team = karyawanList.filter((k) => k.tim === "jahit");
  const members = team.length > 0 ? team : karyawanList;
  const setoran = useJahitSetoranTim(offerDeposits ? members.map((k) => k.id) : []);
  const { lookup } = useLookupJahitCard();
  const saveJahit = useSaveJahit();
  const refreshRows = useRefreshJahit(gajianId);
  const [scanned, setScanned] = useState<ById<KartuDraft[]>>({});
  const [edits, setEdits] = useState<ById<Partial<KartuDraft>>>({});
  const [removed, setRemoved] = useState<string[]>([]);
  const [justSaved, setJustSaved] = useState<string[]>([]);
  const [ticks, setTicks] = useState<ById<boolean>>({});
  const [saving, setSaving] = useState(false);

  const paidCardIds = new Set(
    rows.flatMap((r) => (r.kartu_items ?? []).map((it) => it.jahit_card_id ?? "")),
  );
  const isHidden = (id: string) =>
    paidCardIds.has(id) || justSaved.includes(id) || removed.includes(id);
  const nameOf = (id: string) => karyawanList.find((k) => k.id === id)?.nama;

  // A saved card stays hidden until the entry that holds it has been loaded.
  useEffect(() => {
    const paid = rows.flatMap((r) => (r.kartu_items ?? []).map((it) => it.jahit_card_id));
    setJustSaved((p) =>
      p.some((id) => paid.includes(id)) ? p.filter((id) => !paid.includes(id)) : p,
    );
  }, [rows]);

  const ids = [
    ...members.map((k) => k.id),
    ...Object.keys(scanned).filter((id) => !members.some((k) => k.id === id)),
  ];
  const groups: SewerGroup[] = ids.flatMap((id) => {
    const seen = new Set<string>();
    const cards = [
      ...(setoran.byKaryawan[id] ?? []).map(draftFromCard),
      ...(scanned[id] ?? []),
    ].flatMap((it) => {
      const cardId = it.jahitCardId as string;
      if (seen.has(cardId) || isHidden(cardId)) return [];
      seen.add(cardId);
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
        on: ticks[id] ?? missingRate + paidBefore === 0,
      },
    ];
  });

  function addCard(card: JahitCard, karyawanId: string): ScanResult {
    const nama = nameOf(karyawanId) ?? "";
    const listed = groups.some(
      (g) => g.id === karyawanId && g.cards.some((it) => it.jahitCardId === card.id),
    );
    if (listed) return { kind: "listed", nama, card };
    setRemoved((p) => p.filter((id) => id !== card.id));
    setScanned((p) => ({ ...p, [karyawanId]: [...(p[karyawanId] ?? []), draftFromCard(card)] }));
    return { kind: "added", nama, card };
  }

  async function scan(text: string): Promise<ScanResult> {
    const cardId = parseJahitQr(text);
    if (!cardId) return { kind: "unknown" };
    const card = await lookup(cardId);
    if (!card) return { kind: "missing" };
    if (paidCardIds.has(card.id)) {
      const row = rows.find((r) => r.kartu_items?.some((it) => it.jahit_card_id === card.id));
      return { kind: "paid", nama: row?.karyawan?.nama ?? "", card };
    }
    if (!card.karyawan_id || !nameOf(card.karyawan_id)) return { kind: "ask", card };
    return addCard(card, card.karyawan_id);
  }

  function editCards(cardIds: string[], patch: Partial<KartuDraft>) {
    setEdits((p) => {
      const next = { ...p };
      for (const id of cardIds) next[id] = { ...next[id], ...patch };
      return next;
    });
  }

  function forget(id: string) {
    const drop = <T>(p: ById<T>) => {
      const { [id]: _gone, ...rest } = p;
      return rest;
    };
    setScanned(drop);
    setTicks(drop);
  }

  /** One entry per person, one after the other. Returns the names that failed. */
  async function saveAll() {
    setSaving(true);
    const saved: string[] = [];
    const failed: { nama: string; error: unknown }[] = [];
    for (const g of groups.filter((x) => x.on)) {
      const draft = draftWithCards(g.existing, g.cards);
      const total = totalJahit(draft, g.existing);
      try {
        await saveJahit({
          payload: buildJahitPayload({ gajianId, karyawanId: g.id, draft, total }),
          editingId: g.existing?.id,
        });
        saved.push(g.nama);
        setJustSaved((p) => [...p, ...g.cards.map((it) => it.jahitCardId as string)]);
        forget(g.id);
      } catch (error) {
        failed.push({ nama: g.nama, error });
      }
    }
    await refreshRows();
    setSaving(false);
    return { saved, failed };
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
    toggle: (g: SewerGroup) => setTicks((p) => ({ ...p, [g.id]: !g.on })),
    editCards,
    removeCard: (cardId: string) => setRemoved((p) => [...p, cardId]),
    scan,
    addCard,
    /** After the full form saved this person: load the entry before the list can be used again. */
    afterFormSave: async (id: string) => {
      await refreshRows();
      forget(id);
    },
    saveAll,
    saving,
  };
}
