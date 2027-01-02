import type { GajiJahit, JahitCard, KartuItem, NumLike, PermakItem, ProdukOption } from "./schema";
import { calcSavedManual, calcUpahJahit, kartuDariCard, resolveManual } from "./utils";

/** One card in the form. "" means: keep what is saved in _o. */
export interface KartuDraft {
  _o?: KartuItem;
  kode: string;
  warna: string;
  ukuran: string;
  jumlah: string;
  upah: NumLike;
  historicalUpah?: number | null;
  jahitCardId?: string;
  /** Names a typed card until it is saved; it has no card in production to point at. */
  draftId?: string;
  cardStatus?: string | null;
  /** The batch has no wage, so the default is used until someone picks one. */
  rateMissing?: boolean;
}

export interface PermakDraft {
  _o?: PermakItem;
  keterangan: string;
  jumlah: string;
  upah: string;
}

export interface JahitDraft {
  kartus: KartuDraft[];
  permaks: PermakDraft[];
}

export function draftFromEntry(initial: GajiJahit | null | undefined): JahitDraft {
  return {
    kartus: initial?.kartu_items?.length
      ? initial.kartu_items.map((it) => ({
          _o: it,
          kode: "",
          warna: "",
          ukuran: "",
          jumlah: "",
          upah: it.upah ?? 20000,
        }))
      : [],
    permaks: (initial?.permak_items ?? []).map((it) => ({
      _o: it,
      keterangan: "",
      jumlah: "",
      upah: "",
    })),
  };
}

export function draftFromCard(card: JahitCard): KartuDraft {
  return {
    ...kartuDariCard(card),
    rateMissing: !(Number(card.produksi_batch?.upah_jahit) > 0),
  };
}

/** What the lists of cards that are not saved yet go by. */
export const cardKey = (it: KartuDraft) => it.jahitCardId ?? it.draftId ?? "";

/** True for a card that was scanned or deposited: its code, size and color come from production. */
export const isRealCard = (it: KartuDraft) => Boolean(it.jahitCardId ?? it._o?.jahit_card_id);

/** Codes, sizes and wages the cards are filled in from. */
export interface JahitCatalog {
  produkList: ProdukOption[];
  /** Last wage paid per code. */
  history: Record<string, NumLike>;
  /** Wage planned in the newest batch per code. */
  batch: Record<string, NumLike>;
}

export function wageFor(kode: string, { history, batch }: Pick<JahitCatalog, "history" | "batch">) {
  const last = Number(history[kode]) || null;
  return { last, wage: last ?? (Number(batch[kode]) || null) };
}

const sizesOf = (produk: ProdukOption | undefined) =>
  (produk?.variants ?? []).map((v) => v.size).filter((s): s is string => Boolean(s));

export function choicesFor(kode: string, produkList: ProdukOption[]) {
  const produk = produkList.find((p) => p.kode === kode);
  return { known: !!produk, sizes: sizesOf(produk), colors: (produk?.warna ?? []).filter(Boolean) };
}

/** Another code: size and color start over, and the wage follows the code when it is known. */
export function withKode(it: KartuDraft, kode: string, catalog: JahitCatalog): KartuDraft {
  const { sizes } = choicesFor(kode, catalog.produkList);
  const { last, wage } = wageFor(kode, catalog);
  return {
    ...it,
    kode,
    ukuran: sizes.length === 1 ? (sizes[0] as string) : "",
    warna: "",
    upah: wage ?? it.upah,
    historicalUpah: last,
  };
}

let typedSeq = 0;
const typedId = () => globalThis.crypto?.randomUUID?.() ?? `t${Date.now()}-${typedSeq++}`;

export interface TypedCards {
  kode: string;
  ukuran: string;
  upah: number;
  last: number | null;
  /** Pcs per color; the color is "" when only a total was given. */
  pcs: { warna: string; jumlah: string }[];
}

/** One card per color that has pcs. */
export function typedCards({ kode, ukuran, upah, last, pcs }: TypedCards): KartuDraft[] {
  return pcs
    .filter((p) => Number(p.jumlah) > 0)
    .map(({ warna, jumlah }) => ({
      kode,
      ukuran,
      warna,
      jumlah,
      upah,
      historicalUpah: last,
      draftId: typedId(),
    }));
}

/** Pcs of this code, size and color that are in the person's pay already. */
export function pcsAlreadyIn(have: KartuDraft[], kode: string, ukuran: string, warna: string) {
  const same = (it: KartuDraft) =>
    kartuText(it, "kode") === kode &&
    kartuText(it, "ukuran") === ukuran &&
    kartuText(it, "warna") === warna;
  return sumPcs(have.filter(same));
}

export const kartuText = (it: KartuDraft, k: "kode" | "warna" | "ukuran") =>
  it[k] !== "" ? it[k] : (it._o?.[k] ?? "");
export const kartuJumlah = (it: KartuDraft) =>
  it.jumlah !== "" ? Number(it.jumlah) : Number(it._o?.jumlah) || 0;
export const kartuSub = (it: KartuDraft) => kartuJumlah(it) * (Number(it.upah) || 0);
export const permakNum = (it: PermakDraft, k: "jumlah" | "upah") =>
  it[k] !== "" ? Number(it[k]) : Number(it._o?.[k]) || 0;

export const sumPcs = (kartus: KartuDraft[]) => kartus.reduce((s, it) => s + kartuJumlah(it), 0);
export const sumKartu = (kartus: KartuDraft[]) => kartus.reduce((s, it) => s + kartuSub(it), 0);

export function savedManualJahit(initial: GajiJahit | null | undefined): number {
  return calcSavedManual(initial, calcUpahJahit(initial ?? {}));
}

export function totalJahit(
  { kartus, permaks }: JahitDraft,
  initial: GajiJahit | null | undefined,
  manualJumlah = "",
): number {
  return (
    sumKartu(kartus) +
    permaks.reduce((s, it) => s + permakNum(it, "jumlah") * permakNum(it, "upah"), 0) +
    resolveManual(manualJumlah, savedManualJahit(initial))
  );
}

const typedIdOf = (it: KartuDraft) => it.draftId ?? it._o?.typed_id;

export function buildJahitPayload({
  gajianId,
  karyawanId,
  draft,
  total,
}: {
  gajianId: string;
  karyawanId: string;
  draft: JahitDraft;
  total: number;
}) {
  return {
    gajian_id: gajianId,
    karyawan_id: karyawanId,
    kartu_items: draft.kartus
      .filter((it) => it.jumlah !== "" || it._o?.jumlah)
      .map((it) => ({
        kode: kartuText(it, "kode"),
        warna: kartuText(it, "warna"),
        ukuran: kartuText(it, "ukuran"),
        jumlah: kartuJumlah(it),
        upah: it.upah,
        jahit_card_id: it.jahitCardId ?? it._o?.jahit_card_id ?? null,
        ...(typedIdOf(it) && { typed_id: typedIdOf(it) }),
      })),
    permak_items: draft.permaks
      .filter((it) => it.jumlah !== "" || it._o?.jumlah)
      .map((it) => ({
        keterangan: it.keterangan !== "" ? it.keterangan : (it._o?.keterangan ?? ""),
        jumlah: permakNum(it, "jumlah"),
        upah: permakNum(it, "upah"),
      })),
    total_upah: total,
  };
}

/** Adds cards to an entry that is already in this week, or starts a new one. */
export function draftWithCards(
  existing: GajiJahit | null | undefined,
  cards: KartuDraft[],
): JahitDraft {
  if (!existing) return { kartus: cards, permaks: [] };
  const base = draftFromEntry(existing);
  return { ...base, kartus: [...base.kartus, ...cards] };
}

export interface PcsPerKode {
  kode: string;
  pcs: number;
}

export function pcsPerKode(rows: Pick<GajiJahit, "kartu_items">[]): PcsPerKode[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    for (const it of r.kartu_items ?? []) {
      const pcs = Number(it.jumlah) || 0;
      if (it.kode && pcs > 0) map.set(it.kode, (map.get(it.kode) ?? 0) + pcs);
    }
  }
  return [...map].map(([kode, pcs]) => ({ kode, pcs }));
}
