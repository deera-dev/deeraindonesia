import type { GajianMinggu } from "../gajian/schema";

export type Tindakan =
  | { key: string; kind: "gajian-draft"; tanggal: string; gajianId: string }
  | { key: string; kind: "pettycash-habis"; saldo: number };

/** This week has its own card, so only older weeks are listed here. */
export function buildPerluTindakan(
  gajianList: GajianMinggu[],
  sabtuIni: string,
  pettycashSaldo: number,
): Tindakan[] {
  const items: Tindakan[] = [];
  for (const g of gajianList) {
    if (g.status !== "final" && g.tanggal_sabtu !== sabtuIni) {
      items.push({
        key: `draft-${g.id}`,
        kind: "gajian-draft",
        tanggal: g.tanggal_sabtu,
        gajianId: g.id,
      });
    }
  }
  if (pettycashSaldo <= 0) {
    items.push({ key: "pettycash", kind: "pettycash-habis", saldo: pettycashSaldo });
  }
  return items;
}

export function gajianSebelum(gajianList: GajianMinggu[], sabtuIni: string): GajianMinggu | null {
  return (
    gajianList
      .filter((g) => g.tanggal_sabtu < sabtuIni)
      .sort((a, b) => b.tanggal_sabtu.localeCompare(a.tanggal_sabtu))[0] ?? null
  );
}
