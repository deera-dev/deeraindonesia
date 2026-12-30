import type { SearchTarget } from "@deera/shared/features/search/schema";
import { getMarketLabel, getMarketLocation } from "@deera/shared/lib/marketDay";

export interface TindakanItem {
  key: string;
  label: string;
  to: string;
  status: "warning" | "info";
  /** Opens the page on the matching list instead of its default view. */
  target?: SearchTarget;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function pasarBesok(today: Date): string | null {
  const loc = getMarketLocation(addDays(today, 1));
  return loc === "gudang" ? null : getMarketLabel(loc);
}

export function buildPerluTindakan(c: {
  transferMenunggu: number;
  jahitBelumDiterima: number;
  tagihanSegera: number;
  sampelMenunggu: number;
  hitungStokGudang: number;
  pasarBesok: string | null;
}): TindakanItem[] {
  const items: TindakanItem[] = [];
  if (c.transferMenunggu > 0)
    items.push({
      key: "transfer",
      label: `${c.transferMenunggu} transfer perlu disetujui`,
      to: "/stok/transfer",
      status: "warning",
      target: { page: "/stok/transfer", tab: "pending" },
    });
  if (c.jahitBelumDiterima > 0)
    items.push({
      key: "jahit",
      label: `${c.jahitBelumDiterima} jahitan belum diterima`,
      to: "/produksi/jahit",
      status: "warning",
      target: { page: "/produksi/jahit", tab: "penjahit" },
    });
  if (c.tagihanSegera > 0)
    items.push({
      key: "tagihan",
      label: `${c.tagihanSegera} tagihan bahan minggu ini`,
      to: "/produksi/bahan",
      status: "warning",
    });
  if (c.sampelMenunggu > 0)
    items.push({
      key: "sampel",
      label: `${c.sampelMenunggu} sampel menunggu ditinjau`,
      to: "/produksi/rencana",
      status: "info",
      target: { page: "/produksi/rencana", tab: "perlu" },
    });
  if (c.hitungStokGudang > 0)
    items.push({
      key: "hitung",
      label: `Hitung ${c.hitungStokGudang} produk di Gudang`,
      to: "/stok/hitung",
      status: "info",
      target: { page: "/stok/hitung", tab: "jadwal", open: "gudang" },
    });
  if (c.pasarBesok)
    items.push({
      key: "pasar",
      label: `Siapkan barang ke ${c.pasarBesok}`,
      to: "/stok/pasar",
      status: "info",
    });
  return items;
}

export function sumStokPerLokasi(
  rows: Array<{ gudang?: number | null; cideng?: number | null; tegalgubug?: number | null }>,
) {
  const total = { gudang: 0, cideng: 0, tegalgubug: 0 };
  for (const r of rows) {
    total.gudang += Math.max(0, r.gudang ?? 0);
    total.cideng += Math.max(0, r.cideng ?? 0);
    total.tegalgubug += Math.max(0, r.tegalgubug ?? 0);
  }
  return total;
}

export function fmtRupiah(n: number): string {
  return `Rp ${Math.round(n).toLocaleString("id-ID")}`;
}
