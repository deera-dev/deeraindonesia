import { describe, expect, it } from "vitest";
import {
  buyerTotals,
  groupPasarDays,
  locationTotals,
  pasarShareText,
  pasarSummary,
  piecesByCode,
  sizesLabel,
} from "./utils";

const rows = [
  {
    id: 1,
    type: "sale",
    date: "2026-12-28",
    location: "cideng",
    total: 300000,
    buyer_name: "BUDI",
    items: [
      { kode: "D-01", size: "Midi", harga: 100000, qty: 1 },
      { kode: "D-01", size: "Gamis", harga: 100000, warna: [{ nama: "HITAM", qty: 2 }] },
    ],
  },
  {
    id: 2,
    type: "sale",
    date: "2026-12-28",
    location: "gudang",
    total: 50000,
    buyer_name: "budi ",
    pelanggan_id: "p1",
    items: [{ kode: "D-02", size: "Midi", harga: 50000, qty: 1 }],
  },
  {
    id: 3,
    type: "retur",
    date: "2026-12-28",
    location: "cideng",
    total: 100000,
    items: [{ kode: "D-01", size: "Midi", harga: 100000, qty: 1 }],
  },
  { id: 4, type: "retur", date: "2026-12-25", location: "tegalgubug", total: 1, items: [] },
] as never[];

describe("piecesByCode", () => {
  it("adds sizes of one code together, colors included", () => {
    const [first] = piecesByCode(rows.slice(0, 2));
    expect(first).toMatchObject({ kode: "D-01", qty: 3 });
    expect(sizesLabel(first!)).toBe("Gamis 2, Midi 1");
  });
});

describe("pasarSummary", () => {
  it("counts one location, returns apart", () => {
    expect(pasarSummary(rows, "cideng")).toMatchObject({
      transaksi: 1,
      returCount: 1,
      omset: 300000,
      totalRetur: 100000,
      pcs: 3,
    });
  });

  it("writes the text that is shared", () => {
    expect(pasarShareText("Cideng", "Senin", pasarSummary(rows, "cideng"))).toBe(
      [
        "Laporan Pasar Cideng",
        "Senin",
        "",
        "Omset     : Rp 300.000",
        "Barang    : 3 pcs",
        "Transaksi : 1",
        "Retur     : Rp 100.000",
        "",
        "Top produk:",
        "  1. D-01 - 3 pcs",
      ].join("\n"),
    );
  });
});

describe("groupPasarDays", () => {
  it("groups by day and place, without days that only have returns", () => {
    expect(groupPasarDays(rows).map((d) => [d.key, d.rows.length])).toEqual([
      ["2026-12-28|cideng", 2],
      ["2026-12-28|gudang", 1],
    ]);
  });
});

describe("buyerTotals and locationTotals", () => {
  const sold = rows.slice(0, 2);

  it("joins one buyer written in different ways", () => {
    expect(buyerTotals(sold)).toEqual([
      expect.objectContaining({ nama: "BUDI", total: 350000, count: 2, pelangganId: "p1" }),
    ]);
  });

  it("adds up per location", () => {
    expect(locationTotals(sold)).toEqual([
      { loc: "cideng", total: 300000, count: 1 },
      { loc: "gudang", total: 50000, count: 1 },
    ]);
  });
});
