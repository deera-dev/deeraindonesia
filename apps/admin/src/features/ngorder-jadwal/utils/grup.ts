import type { TokoLike, TripToko } from "../schema";

export interface GroupedTripTokoItem extends TripToko {
  skor: number | null;
  prioritas: string | null;
  no_hp: string | null;
  media_sosial: unknown;
  rank: number;
}

export interface GroupedTripToko {
  daerah: string;
  items: GroupedTripTokoItem[];
  total: number;
  dikunjungi: number;
}

export function groupTripToko(
  list: TripToko[] | null | undefined,
  tokoList: TokoLike[] | null | undefined,
): GroupedTripToko[] {
  const byId = new Map((tokoList ?? []).map((t) => [t.id, t]));
  const groups = new Map<string, GroupedTripTokoItem[]>();
  for (const t of list ?? []) {
    const src = byId.get(t.toko_id);
    const daerah = (t.daerah || src?.daerah || "Belum ditentukan").toUpperCase();
    const item: GroupedTripTokoItem = {
      ...t,
      daerah,
      skor: src?.skor ?? null,
      prioritas: src?.prioritas ?? null,
      no_hp: src?.no_hp ?? null,
      media_sosial: src?.media_sosial ?? null,
      rank: 0,
    };
    if (!groups.has(daerah)) groups.set(daerah, []);
    groups.get(daerah)!.push(item);
  }
  const out: GroupedTripToko[] = [...groups.entries()].map(([daerah, items]) => {
    items.sort((a, b) => (b.skor ?? -1) - (a.skor ?? -1) || a.nama.localeCompare(b.nama));
    items.forEach((it, i) => (it.rank = i + 1));
    return {
      daerah,
      items,
      total: items.length,
      dikunjungi: items.filter((i) => i.dikunjungi).length,
    };
  });
  out.sort(
    (a, b) =>
      (b.items[0]!.skor ?? -1) - (a.items[0]!.skor ?? -1) || a.daerah.localeCompare(b.daerah),
  );
  return out;
}
