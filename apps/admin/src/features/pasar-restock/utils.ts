import { warnaName } from "../../shared/warna";
import type { RestockCard } from "./schema";

// Default target minimal pcs per warna di tiap pasar — admin: "sekarang
// default minimal seri pasar cideng adalah 2, tegalgubuk minimal 3, tapi
// tetap bisa di edit minimal serinya". Nilai AKTUAL yang dipakai (termasuk
// hasil edit admin) disimpan di store.js (Zustand + persist), ini cuma
// default awal/fallback.
export const DEFAULT_TARGET_SERI: Record<string, number> = { cideng: 2, tegalgubug: 3 };
export const TIDAK_BERGERAK_DAYS = 14;
export const PRODUK_BARU_DAYS = 14;

export const MARKETS = ["cideng", "tegalgubug"];

export function getDefaultTargetMarket(today: Date = new Date()): string | null {
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const day = tomorrow.getDay();
  if (day === 1 || day === 4) return "cideng";
  if (day === 5) return "tegalgubug";
  return null;
}

export function marketLabel(market: string | null | undefined): string {
  if (market === "cideng") return "Cideng";
  if (market === "tegalgubug") return "Tegalgubug";
  return "-";
}

// Kunci unik per baris restock (kode x ukuran x warna) — dipakai utk state
// checklist "tambahkan ke transfer" di PasarRestockPage.
export function restockItemKey(kode: string, size: string, warna: string): string {
  return `${kode}__${size}__${warna}`;
}

// Transfer SELALU dari Gudang (lihat handleBuatTransfer) — qty yang
// dikirim TIDAK BOLEH lebih dari stok Gudang yang benar-benar ada
// sekarang, walau "butuh" (target - stok pasar) lebih besar dari itu.
// BUG FIX (November 2026, laporan admin: transfer kebuat qty 2 padahal
// Gudang cuma ada 1) — approve_transfer() menambahkan FULL qty ke lokasi
// tujuan tanpa mengecek stok asal cukup atau tidak (cuma clamp lokasi
// asal ke 0), jadi kalau "butuh" > stok Gudang, approve transfer ini
// akan menciptakan stok dari udara di pasar tujuan.
export function restockTransferQty(d: { butuh?: number; gudangQty?: number }): number {
  return Math.max(0, Math.min(d.butuh ?? 0, d.gudangQty ?? 0));
}

function parseTanggalUTC(tanggal: string | null | undefined): number | null {
  if (!tanggal) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(tanggal));
  if (!match) return null;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function isProdukBaru(
  tanggal: string | null | undefined,
  today: Date = new Date(),
): boolean {
  const produksiUTC = parseTanggalUTC(tanggal);
  if (produksiUTC === null) return false;
  const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const days = (todayUTC - produksiUTC) / (1000 * 60 * 60 * 24);
  return days >= 0 && days <= PRODUK_BARU_DAYS;
}

export type RestockSort = "terbaru" | "urgensi";

export const RESTOCK_SORTS: RestockSort[] = ["terbaru", "urgensi"];

export function restockSortLabel(sort: RestockSort): string {
  return sort === "urgensi" ? "Mendesak" : "Terbaru";
}

export function sortRestockList(
  list: RestockCard[] | null | undefined,
  sortBy: RestockSort = "terbaru",
): RestockCard[] {
  const arr = [...(list ?? [])];
  arr.sort((a, b) => {
    if (sortBy === "urgensi") {
      if (Boolean(a.anyHampirHabis) !== Boolean(b.anyHampirHabis)) return a.anyHampirHabis ? -1 : 1;
      if ((a.maxButuh ?? 0) !== (b.maxButuh ?? 0)) return (b.maxButuh ?? 0) - (a.maxButuh ?? 0);
    }
    const at = parseTanggalUTC(a.tanggal);
    const bt = parseTanggalUTC(b.tanggal);
    if (at !== bt) {
      if (at === null) return 1;
      if (bt === null) return -1;
      return bt - at;
    }
    return (b.kode ?? "").localeCompare(a.kode ?? "");
  });
  return arr;
}

export interface RestockPick {
  kode: string;
  size: string;
  warna: string;
  qty: number;
}

/** Everything of this product that Gudang can send to the market now. */
export function restockPicks(card: RestockCard): RestockPick[] {
  return card.details.flatMap((d) => {
    const qty = restockTransferQty(d);
    return qty > 0 ? [{ kode: card.kode, size: d.size, warna: d.warna, qty }] : [];
  });
}

const pickKey = (p: Omit<RestockPick, "qty">) => restockItemKey(p.kode, p.size, p.warna);

/** Chosen product codes, each with the keys of its colors that stay behind. No amounts. */
export type RestockSelection = ReadonlyMap<string, ReadonlySet<string>>;

/** What is chosen of this product, with the amounts the list has now. */
export function chosenPicks(card: RestockCard, selection: RestockSelection): RestockPick[] {
  const left = selection.get(card.kode);
  return left ? restockPicks(card).filter((p) => !left.has(pickKey(p))) : [];
}

function withProduct(
  selection: RestockSelection,
  card: RestockCard,
  left: ReadonlySet<string>,
): RestockSelection {
  const next = new Map(selection).set(card.kode, left);
  if (chosenPicks(card, next).length === 0) next.delete(card.kode);
  return next;
}

export function toggleColor(
  selection: RestockSelection,
  card: RestockCard,
  key: string,
): RestockSelection {
  const colors = card.details.map((d) => pickKey({ kode: card.kode, ...d }));
  const isIn = chosenPicks(card, selection).length > 0;
  const left = new Set(isIn ? selection.get(card.kode) : colors);
  if (!left.delete(key)) left.add(key);
  return withProduct(selection, card, left);
}

/** One tap on a product: brings all its colors, or none when some are already in. */
export function toggleProduct(selection: RestockSelection, card: RestockCard): RestockSelection {
  const isIn = chosenPicks(card, selection).length > 0;
  if (!isIn) return withProduct(selection, card, new Set());
  const next = new Map(selection);
  next.delete(card.kode);
  return next;
}

export function selectAll(cards: RestockCard[]): RestockSelection {
  return new Map(cards.filter((c) => restockPicks(c).length > 0).map((c) => [c.kode, new Set()]));
}

export const sumPicks = (picks: RestockPick[]) => picks.reduce((s, p) => s + p.qty, 0);

const SHOWN_COLORS = 3;

/** "Hitam 2, Navy 2, Maroon 2, +2 warna", one line per size. */
export function pickLines(picks: RestockPick[]): { size: string; text: string }[] {
  const bySize = new Map<string, RestockPick[]>();
  for (const p of picks) bySize.set(p.size, [...(bySize.get(p.size) ?? []), p]);
  return [...bySize].map(([size, rows]) => {
    const shown = rows
      .slice(0, SHOWN_COLORS)
      .map((p) => (p.warna ? `${warnaName(p.warna)} ${p.qty}` : `${p.qty} pcs`));
    const rest = rows.length - SHOWN_COLORS;
    return { size, text: [...shown, ...(rest > 0 ? [`+${rest} warna`] : [])].join(", ") };
  });
}

export interface RestockAlerts {
  /** Colors Gudang can only partly fill. */
  short: string[];
  almostGone: string[];
  pendingQty: number;
}

export function restockAlerts(card: RestockCard): RestockAlerts {
  const name = (d: { warna: string; size: string }) => (d.warna ? warnaName(d.warna) : d.size);
  return {
    short: card.details
      .filter((d) => restockTransferQty(d) > 0 && restockTransferQty(d) < d.butuh)
      .map((d) => `${name(d)} ${restockTransferQty(d)} dari ${d.butuh}`),
    almostGone: card.details.filter((d) => d.hampirHabis).map(name),
    pendingQty: card.details.reduce((s, d) => s + (d.pendingQty ?? 0), 0),
  };
}
