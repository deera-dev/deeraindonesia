import type { StokWarnaRow } from "@deera/shared/features/stok/schema";
import type { Transfer, TransferItem } from "@deera/shared/features/transfers/schema";
import type { PackProduct, PackSources, SoldRow } from "./schema";

export const NOW = new Date("2026-12-30T12:00:00");

export const stock = (
  kode: string,
  colors: Record<string, number>,
  over: Partial<StokWarnaRow> = {},
): StokWarnaRow[] =>
  Object.entries(colors).map(([warna, gudang]) => {
    const size = over.size ?? "Midi";
    return {
      id: `${kode}-${size}-${warna}`,
      kode,
      warna,
      gudang,
      cideng: 0,
      tegalgubug: 0,
      ngorder: 0,
      ...over,
      size,
    };
  });

export const product = (
  kode: string,
  warna: string[],
  created_at = "2026-05-01T00:00:00Z",
): PackProduct => ({ kode, warna, created_at, image: null });

export const sale = (kode: string, qty: number, date = "2026-10-20", type = "sale"): SoldRow => ({
  date,
  type,
  items: [{ kode, size: "Midi", warna: [{ nama: "HITAM", qty }] }],
});

export const transfer = (items: TransferItem[], over: Partial<Transfer> = {}): Transfer => ({
  id: "t1",
  created_at: "2026-12-30T01:00:00Z",
  transfer_no: "SJ-1",
  from_location: "gudang",
  to_location: "ngorder",
  items,
  notes: null,
  status: "pending",
  created_by: null,
  created_by_name: null,
  approved_by: null,
  approved_at: null,
  rejected_by: null,
  rejected_at: null,
  ...over,
});

export const sources = (over: Partial<PackSources> = {}): PackSources => ({
  sales: [],
  everSold: {},
  allStock: (over.gudang ?? []).map((r) => ({ ...r, warna: r.warna ?? "" })),
  gudang: [],
  carried: [],
  kept: [],
  pending: [],
  ...over,
});
