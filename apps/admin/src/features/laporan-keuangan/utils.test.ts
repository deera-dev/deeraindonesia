import { describe, expect, it } from "vitest";
import {
  buildDailyData,
  buildShareText,
  buildWeeklyData,
  fmtSigned,
  isoWeekKey,
  summarize,
} from "./utils";

const sale = (over = {}) => ({
  id: "x",
  date: "2026-07-06",
  created_at: null,
  type: "sale",
  total: 100000,
  discount: 0,
  items: [{ harga: 100000, hpp: 60000, qty: 1 }],
  ...over,
});

describe("summarize", () => {
  it("retur tidak dihitung di omset, tapi dicatat terpisah", () => {
    const s = summarize([
      sale({ total: 95000, discount: 5000 }),
      sale({ type: "retur", total: 40000, items: [{ harga: 40000, hpp: 30000, qty: 1 }] }),
    ]);
    expect(s).toEqual({
      omset: 95000,
      modal: 60000,
      keuntungan: 35000,
      totalDiskon: 5000,
      totalRetur: 40000,
      marginPct: 37,
      transaksi: 1,
      returCount: 1,
    });
  });

  it("margin 0 kalau belum ada omset", () => {
    expect(summarize([]).marginPct).toBe(0);
  });
});

describe("buildDailyData / buildWeeklyData", () => {
  const rows = [
    sale({ date: "2026-07-06" }),
    sale({ date: "2026-07-07", type: "retur", total: 40000, items: [] }),
    sale({ date: "2026-07-14" }),
  ];

  it("per hari: retur mengurangi omset di harinya, urut terbaru dulu", () => {
    const days = buildDailyData(rows);
    expect(days.map(([d]) => d)).toEqual(["2026-07-14", "2026-07-07", "2026-07-06"]);
    expect(days[1][1].omset).toBe(-40000);
  });

  it("per minggu: dikelompokkan mulai Senin", () => {
    const weeks = buildWeeklyData(rows);
    expect(weeks.map((w) => w.key)).toEqual(["2026-07-13", "2026-07-06"]);
    expect(weeks[1].omset).toBe(60000);
    expect(weeks[1].count).toBe(2);
  });

  it("pakai created_at kalau date kosong", () => {
    const days = buildDailyData([sale({ date: null, created_at: "2026-07-08T10:00:00Z" })]);
    expect(days[0][0]).toBe("2026-07-08");
  });
});

describe("untungnya sama dengan Dasbor", () => {
  // The profits per day are what sales_flat() in Postgres gives for the same four notas.
  const notas = [
    sale({
      date: "2026-12-07",
      total: 950000,
      discount: 50000,
      items: [
        { harga: 200000, hpp: 150000, qty: null, warna: [{ qty: 2 }, { qty: 1 }] },
        { harga: 100000, hpp: 80000, qty: 4 },
      ],
    }),
    sale({
      date: "2026-12-10",
      total: 0,
      discount: 900000,
      items: [{ harga: 200000, hpp: 150000, qty: 1 }],
    }),
    sale({
      date: "2026-12-11",
      type: "retur",
      total: 190000,
      discount: 50000,
      items: [{ harga: 190000, hpp: 150000, qty: 1 }],
    }),
    sale({
      date: "2026-12-14",
      total: 350000,
      discount: 10000,
      items: [{ harga: 180000, hpp: null, qty: 2 }],
    }),
  ];

  it("per hari dan per minggu", () => {
    expect(
      Object.fromEntries(buildDailyData(notas).map(([d, row]) => [d, row.keuntungan])),
    ).toEqual({
      "2026-12-07": 180000,
      "2026-12-10": -150000,
      "2026-12-11": -40000,
      "2026-12-14": 350000,
    });
    expect(buildWeeklyData(notas).map((w) => w.keuntungan)).toEqual([350000, -10000]);
  });

  it("di ringkasan diskonnya kepotong sekali: omset dikurangi modal", () => {
    const s = summarize(notas);
    expect(s.keuntungan).toBe(380000);
    expect(s.keuntungan).toBe(s.omset - s.modal);
    expect(buildShareText(s, [])).toContain(`Rp 380.000 (${s.marginPct}%)`);
  });
});

describe("isoWeekKey", () => {
  it("Minggu masuk ke minggu yang dimulai Senin sebelumnya", () => {
    expect(isoWeekKey("2026-07-12").key).toBe("2026-07-06");
  });
});

describe("fmtSigned / buildShareText", () => {
  it("angka negatif diberi tanda minus", () => {
    expect(fmtSigned(-1500)).toMatch(/^-/);
    expect(fmtSigned(1500)).not.toMatch(/^-/);
  });

  it("rata-rata mingguan hanya muncul kalau ada 2 minggu atau lebih", () => {
    const s = summarize([sale()]);
    expect(buildShareText(s, [])).not.toMatch(/Rata-rata/);
    const weeks = [
      { key: "a", label: "", omset: 100, keuntungan: 0, count: 1 },
      { key: "b", label: "", omset: 300, keuntungan: 0, count: 1 },
    ];
    expect(buildShareText(s, weeks)).toMatch(/Rata-rata\/minggu/);
  });
});
