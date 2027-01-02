import { cardKey, type KartuDraft } from "./jahitDraft";
import type { SewerGroup } from "./jahitTeam";
import type { GajiJahit, JahitCard } from "./schema";

/** Reads straight from the server, never from what this phone loaded earlier. */
export interface FreshJahit {
  rows: () => Promise<GajiJahit[]>;
  setoran: (karyawanId: string) => Promise<JahitCard[]>;
  card: (cardId: string) => Promise<JahitCard | null>;
}

export interface SkippedCards {
  nama: string;
  cards: number;
}

/** Ids of every card in these entries, scanned and typed. */
export const paidCardIds = (rows: GajiJahit[]) =>
  rows.flatMap((r) => (r.kartu_items ?? []).flatMap((it) => it.jahit_card_id || it.typed_id || []));

/** The card is gone, or was paid after it got into this list. */
export const isTaken = (now: JahitCard | null, listed: KartuDraft) =>
  !now || (now.status === "done" && listed.cardStatus !== "done");

/**
 * Checks the ticked people against the server right before saving: cards someone else
 * already paid are left out, and the rest goes onto the entry as it is now.
 */
export async function freshGroups(
  groups: SewerGroup[],
  fresh: FreshJahit,
  hasDeposits: (karyawanId: string) => boolean,
): Promise<{ groups: SewerGroup[]; skipped: SkippedCards[]; takenIds: string[] }> {
  const rows = await fresh.rows();
  const paid = new Set(paidCardIds(rows));
  const takenIds: string[] = [];
  const checked = await Promise.all(
    groups.map(async (g) => {
      const deposits = hasDeposits(g.id) ? await fresh.setoran(g.id) : [];
      const waiting = new Set(deposits.map((c) => c.id));
      const taken = await Promise.all(
        g.cards.map(async (it) => {
          const id = cardKey(it);
          if (paid.has(id)) return true;
          if (!it.jahitCardId) return false;
          return !waiting.has(id) && isTaken(await fresh.card(id), it);
        }),
      );
      takenIds.push(...g.cards.flatMap((it, i) => (taken[i] ? cardKey(it) : [])));
      return {
        ...g,
        cards: g.cards.filter((_, i) => !taken[i]),
        existing: rows.find((r) => r.karyawan_id === g.id) ?? null,
      };
    }),
  );
  return {
    groups: checked.filter((g) => g.cards.length > 0),
    skipped: checked.flatMap((g, i) => {
      const cards = (groups[i]?.cards.length ?? 0) - g.cards.length;
      return cards > 0 ? [{ nama: g.nama, cards }] : [];
    }),
    takenIds,
  };
}
