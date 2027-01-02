import type { CmtJahitKirim, GajiFinishing, JahitCard, NumLike } from "./schema";

/** What the records say about one code, over all weeks and every finishing person. */
export interface FinishingStatus {
  kode: string;
  /** Pcs in production. */
  cut: number;
  /** Pcs of which the finishing has been entered in any week. */
  finished: number;
  /** Pcs recorded as rejected, which are never finished. */
  rejected: number;
  /** Something came back from a sewer or a vendor. */
  back: boolean;
  /** Everything that came back is in stock already, so what is missing will not come anymore. */
  settled: boolean;
}

export interface FinishingOffer {
  kode: string;
  pcs: number;
}

/** Codes older than this are found by typing them. */
export const OFFER_WEEKS = 12;

export function weeksBefore(date: string, weeks: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - weeks * 7);
  return d.toISOString().slice(0, 10);
}

export function finishedPerKode(
  rows: Pick<GajiFinishing, "items">[] | null | undefined,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const it of (rows ?? []).flatMap((r) => r.items ?? [])) {
    if (it.kode_produk) out[it.kode_produk] = (out[it.kode_produk] ?? 0) + (Number(it.jumlah) || 0);
  }
  return out;
}

export function statusOf(
  kode: string,
  src: {
    cards: JahitCard[];
    cmt: CmtJahitKirim[];
    cut: NumLike;
    finished: NumLike;
    rejected?: number;
  },
): FinishingStatus {
  const finished = Number(src.finished) || 0;
  const isBack = (c: JahitCard) => c.status === "ready_finishing" || c.status === "done";
  // Vendor goods that are in stock are not in `cmt` anymore.
  const waiting = src.cmt.length > 0 || src.cards.some((c) => !c.stok_masuk_log?.length);
  return {
    kode,
    cut: Number(src.cut) || 0,
    finished,
    rejected: src.rejected ?? 0,
    back: src.cmt.length > 0 || src.cards.some(isBack),
    settled: !waiting && (src.cards.length > 0 || finished > 0),
  };
}

/** Pcs still to pay. What this week's entry holds itself does not count as paid elsewhere. */
export const leftOf = (s: FinishingStatus, savedHere = 0) =>
  Math.max(0, s.cut - s.finished - s.rejected + savedHere);

/** Codes to tap: this week's sewing first, then what came back, then the rest as it was given. */
export function offersFrom(
  statuses: FinishingStatus[],
  sewn: FinishingOffer[],
  savedKodes: string[],
): FinishingOffer[] {
  const sewnPcs = new Map(sewn.map((s) => [s.kode, s.pcs]));
  const rank = (s: FinishingStatus) => (sewnPcs.has(s.kode) ? 2 : s.back ? 1 : 0);
  return statuses
    .filter((s) => !savedKodes.includes(s.kode) && (sewnPcs.has(s.kode) || !s.settled))
    .sort((a, b) => rank(b) - rank(a))
    .map((s) => ({
      kode: s.kode,
      // A code without a production record can only go by what was sewn.
      pcs: s.cut > 0 ? leftOf(s) : Math.max(0, (sewnPcs.get(s.kode) ?? 0) - s.finished),
    }))
    .filter((o) => o.pcs > 0);
}
