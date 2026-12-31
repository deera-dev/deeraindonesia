import { describe, expect, it } from "vitest";
import { marketReport } from "./report.ts";

const warna = (...qty: number[]) => qty.map((q) => ({ nama: "Hitam", qty: q }));

describe("laporan pasar harian", () => {
  it("untungnya dipotong diskon nota, dan pcs dihitung dari warnanya", () => {
    const report = marketReport([
      {
        type: "sale",
        total: 950000,
        discount: 50000,
        items: [
          { kode: "D-01-AAA", harga: 200000, hpp: 150000, qty: null, warna: warna(2, 1) },
          { kode: "D-02-BBB", harga: 100000, hpp: 80000, qty: 4 },
        ],
      },
      {
        type: "retur",
        total: 190000,
        discount: 50000,
        items: [{ kode: "D-01-AAA", harga: 190000, hpp: 150000, qty: 1 }],
      },
    ]);
    expect(report).toEqual({
      omset: 950000,
      keuntungan: 180000,
      marginPct: 19,
      totalRetur: 190000,
      transaksi: 1,
      topProds: [
        { kode: "D-02-BBB", qty: 4 },
        { kode: "D-01-AAA", qty: 3 },
      ],
    });
  });

  it("diskon lebih besar dari notanya: ruginya sebesar modal", () => {
    const report = marketReport([
      {
        type: "sale",
        total: 0,
        discount: 900000,
        items: [{ kode: "D-01-AAA", harga: 200000, hpp: 150000, qty: 1 }],
      },
    ]);
    expect(report.keuntungan).toBe(-150000);
    expect(report.marginPct).toBe(0);
  });

  it("belum ada penjualan", () => {
    expect(marketReport([])).toMatchObject({ omset: 0, keuntungan: 0, transaksi: 0, topProds: [] });
  });
});
