import type { JahitCard, JahitCardStatus, KodeGroup } from "./schema";

export function statusLabel(status: JahitCardStatus | string | null | undefined): string {
  if (status === "ready_finishing") return "Disetor";
  if (status === "done") return "Selesai";
  return "Di penjahit";
}

export function groupByStatus(cards: JahitCard[] | null | undefined): {
  belum_diterima: JahitCard[];
  ready_finishing: JahitCard[];
} {
  const groups: { belum_diterima: JahitCard[]; ready_finishing: JahitCard[] } = {
    belum_diterima: [],
    ready_finishing: [],
  };
  for (const c of cards ?? []) {
    (c?.status === "ready_finishing" ? groups.ready_finishing : groups.belum_diterima).push(c);
  }
  return groups;
}

export interface PenjahitGroup {
  key: string;
  nama: string;
  cards: JahitCard[];
  totalQty: number;
}

export const BELUM_DIBAGIKAN = "_";

export function groupByPenjahit(cards: JahitCard[] | null | undefined): PenjahitGroup[] {
  const map = new Map<string, PenjahitGroup>();
  for (const c of cards ?? []) {
    const key = c.karyawan_id ?? BELUM_DIBAGIKAN;
    const g = map.get(key) ?? {
      key,
      nama: c.karyawan_id ? (c.karyawan_nama ?? "Penjahit") : "Belum dibagikan",
      cards: [],
      totalQty: 0,
    };
    g.cards.push(c);
    g.totalQty += Number(c.qty) || 0;
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => {
    if (a.key === BELUM_DIBAGIKAN) return -1;
    if (b.key === BELUM_DIBAGIKAN) return 1;
    return a.nama.localeCompare(b.nama, "id");
  });
}

export function cardAgeDays(card: JahitCard, now: Date = new Date()): number | null {
  const at =
    card.status === "ready_finishing"
      ? card.moved_to_finishing_at
      : (card.assigned_at ?? card.created_at);
  if (!at) return null;
  const ms = now.getTime() - new Date(at).getTime();
  return Number.isNaN(ms) ? null : Math.max(0, Math.floor(ms / 86_400_000));
}

export function ageTone(days: number | null): "danger" | "warning" | "neutral" {
  if (days == null) return "neutral";
  if (days > 30) return "danger";
  if (days > 14) return "warning";
  return "neutral";
}

export function initials(nama: string): string {
  const parts = nama.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function cardWarnaLabel(warna: string | null | undefined): string {
  return warna === "_" ? "(tanpa warna)" : (warna ?? "");
}

export function groupCardsByKode(cards: JahitCard[] | null | undefined): KodeGroup[] {
  const order: string[] = [];
  const byKode: Record<string, KodeGroup> = {};
  for (const c of cards ?? []) {
    if (!byKode[c.kode_produk]) {
      byKode[c.kode_produk] = { kode: c.kode_produk, nama: c.nama_produk, cards: [], totalQty: 0 };
      order.push(c.kode_produk);
    }
    byKode[c.kode_produk]!.cards.push(c);
    byKode[c.kode_produk]!.totalQty += Number(c.qty) || 0;
  }
  return order.map((kode) => byKode[kode]!);
}

export interface WarnaGroup {
  key: string;
  kode: string;
  warna: string;
  sizes: string[];
  cards: JahitCard[];
  totalQty: number;
}

export function groupCardsByWarna(cards: JahitCard[] | null | undefined): WarnaGroup[] {
  const map = new Map<string, WarnaGroup>();
  for (const c of cards ?? []) {
    const key = `${c.kode_produk}__${c.warna}`;
    const g = map.get(key) ?? {
      key,
      kode: c.kode_produk,
      warna: c.warna,
      sizes: [],
      cards: [],
      totalQty: 0,
    };
    g.cards.push(c);
    if (c.size && !g.sizes.includes(c.size)) g.sizes.push(c.size);
    g.totalQty += Number(c.qty) || 0;
    map.set(key, g);
  }
  return [...map.values()];
}

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

export function parseJahitQr(text: string | null | undefined): string | null {
  const match = String(text ?? "").match(UUID_RE);
  return match ? match[0]! : null;
}

const SITE = "https://deera.id";

export function jahitCardScanUrl(cardId: string): string {
  return `${SITE}/j/${encodeURIComponent(cardId)}`;
}

export function filterCards(
  cards: JahitCard[] | null | undefined,
  search: string | null | undefined,
): JahitCard[] {
  const q = (search ?? "").trim().toLowerCase();
  if (!q) return cards ?? [];
  return (cards ?? []).filter((c) => {
    return (
      (c.kode_produk ?? "").toLowerCase().includes(q) ||
      (c.nama_produk ?? "").toLowerCase().includes(q) ||
      (c.size ?? "").toLowerCase().includes(q) ||
      (c.warna ?? "").toLowerCase().includes(q) ||
      (c.karyawan_nama ?? "").toLowerCase().includes(q)
    );
  });
}
