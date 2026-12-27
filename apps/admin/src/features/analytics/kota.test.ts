import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useKota3dStore } from "./store";
import { buildKotaData, buildKotaInsights, fmtHariTanggal, hariDari } from "./utils";

const BASE = {
  kpi: {
    totalRevenue: 110e6,
    totalProfit: 35e6,
    totalQty: 600,
    totalTransaksi: 250,
    totalCustomer: 120,
    aov: 440e3,
  },
  marketSummary: [
    { location: "gudang", revenue: 10e6, profit: 4e6, qty: 50, customer: 20 },
    { location: "cideng", revenue: 40e6, profit: 16e6, qty: 250, customer: 50 },
    { location: "tegalgubug", revenue: 60e6, profit: 15e6, qty: 300, customer: 50 },
  ],
  buckets: Array.from({ length: 14 }, (_, i) => ({
    periode: `2026-12-${String(i + 1).padStart(2, "0")}`,
    revenue: i % 7 === 1 ? 1e6 : 5e6 + i,
  })),
  marketTrend: [
    {
      location: "cideng",
      points: [
        { periode: "2026-12-03", revenue: 5e6 },
        { periode: "2026-12-07", revenue: 0 },
      ],
    },
    { location: "tegalgubug", periode: "2026-12-04", revenue: 9e6 },
  ],
  terlaris: [
    { kode: "D-12", value: 90 },
    { kode: "D-21", value: "60" },
  ],
  inventory: {
    summary: { totalInventoryValue: 80e6, totalSkuWithStock: 30, daysOfInventory: 45 },
    stockHealth: { critical: 2, low: 3, overstock: 4, dead: 1 },
    restockPriority: [{ kode: "D-52" }],
    overstock: [{ kode: "D-45" }],
  },
  customers: { customerBaru: 30, repeatCustomer: 90, avgOrder: 0 },
  production: {
    totalBatch: 3,
    totalBaju: 540,
    hppAvg: 118e3,
    avgSellThroughPct: 40,
    totalModal: 60e6,
  },
  pendingTransfers: 2,
  tagihan: [{ total_harga: 2e6 }, { total_harga: 3e6 }, {}],
  labelOf: (loc: string) =>
    ({ gudang: "Gudang", cideng: "Cideng", tegalgubug: "Tegalgubug" })[loc] ?? loc,
};

describe("buildKotaData", () => {
  const d = buildKotaData(BASE);

  it("memisahkan Gudang dari lapak dan mengurutkan lapak dari omset terbesar", () => {
    expect(d.gudang?.label).toBe("Gudang");
    expect(d.markets.map((m) => m.key)).toEqual(["tegalgubug", "cideng"]);
    expect(d.markets[1]!.margin).toBeCloseTo(0.4);
    expect(d.markets[0]!.share).toBeCloseTo(60 / 110);
  });

  it("menghitung hari jualan dan omset per hari dari tren per lokasi", () => {
    const cideng = d.markets.find((m) => m.key === "cideng")!;
    expect(cideng.days).toBe(1);
    expect(cideng.perDay).toBe(40e6);
    expect(d.gudang?.perDay).toBe(0);
  });

  it("mengambil lima produk terlaris dan angka stok", () => {
    expect(d.products).toEqual([
      { kode: "D-12", qty: 90 },
      { kode: "D-21", qty: 60 },
    ]);
    expect(d.stock.restockKode).toBe("D-52");
    expect(d.stock.overstockKode).toBe("D-45");
  });

  it("memakai rata-rata belanja ringkasan kalau data pelanggan kosong", () => {
    expect(d.customers.avgOrder).toBe(440e3);
    expect(d.customers.langganan).toBe(90);
  });

  it("merangkum omset harian, hari terbaik, dan hari paling sepi", () => {
    expect(d.days).toHaveLength(14);
    expect(d.bestDay?.periode).toBe("2026-12-14");
    expect(d.lastDay?.periode).toBe("2026-12-14");
    expect(d.quietWeekday).toBe("Rabu");
    expect(d.avgDaily).toBeGreaterThan(0);
  });

  it("menjumlah tagihan jatuh tempo", () => {
    expect(d.tagihan).toEqual({ count: 3, total: 5e6 });
  });

  it("tidak menebak hari sepi kalau data kurang dari dua minggu", () => {
    const short = buildKotaData({ ...BASE, buckets: BASE.buckets.slice(0, 5) });
    expect(short.quietWeekday).toBeNull();
  });

  it("aman saat belum ada data sama sekali", () => {
    const empty = buildKotaData({
      ...BASE,
      marketSummary: [],
      buckets: [],
      marketTrend: [],
      terlaris: [],
    });
    expect(empty.markets).toEqual([]);
    expect(empty.gudang).toBeNull();
    expect(empty.bestDay).toBeNull();
    expect(empty.avgDaily).toBe(0);
  });
});

describe("BEP harian per pasar", () => {
  const bepHarian = {
    days: [
      { tanggal: "2026-12-03", location: "cideng", revenue: 9e6, profit: 3e6 },
      { tanggal: "2026-12-07", location: "cideng", revenue: 1e6, profit: 100e3 },
      { tanggal: "2026-12-04", location: "tegalgubug", revenue: 20e6, profit: 5e6 },
      { tanggal: "2026-12-11", location: "tegalgubug", revenue: 0, profit: 0 },
    ],
    biaya: [
      { lokasi: "cideng", transport_per_trip: 200e3, sewa_lapak_per_tahun: 0 },
      { lokasi: "tegalgubug", transport_per_trip: 0, sewa_lapak_per_tahun: 0 },
    ],
  };
  const d = buildKotaData({ ...BASE, bepHarian });

  it("memakai biaya pasar tersimpan dan menghitung hari rugi", () => {
    const cideng = d.markets.find((m) => m.key === "cideng")!;
    expect(cideng.bep).toEqual({
      biayaPerHari: 200e3,
      omsetBep: 200e3 / 0.4,
      hariJualan: 2,
      hariRugi: 1,
      labaBersih: 3.1e6 - 400e3,
    });
  });

  it("memakai biaya bawaan kalau biaya pasar belum diatur", () => {
    const tegal = d.markets.find((m) => m.key === "tegalgubug")!;
    expect(tegal.bep!.hariJualan).toBe(1);
    expect(tegal.bep!.biayaPerHari).toBeGreaterThan(1.25e6);
    expect(d.bepPakaiBawaan).toBe(true);
    expect(d.hariRugiTotal).toBe(1);
  });

  it("Gudang tidak punya BEP pasar, dan tanpa data BEP tidak ada BEP", () => {
    expect(d.gudang?.bep).toBeNull();
    expect(buildKotaData(BASE).markets[0]!.bep).toBeNull();
  });

  it("menyebut pasar yang punya hari rugi di wawasan", () => {
    expect(buildKotaInsights(d)).toContain(
      "Cideng: 1 dari 2 hari jualan belum menutup biaya lapak dan transport.",
    );
  });
});

describe("buildKotaInsights", () => {
  it("membandingkan lapak paling ramai dan paling untung, lalu stok", () => {
    const out = buildKotaInsights(buildKotaData(BASE));
    expect(out).toHaveLength(3);
    expect(out[0]).toBe(
      "Tegalgubug paling ramai, Rp 60,0 jt, tapi Cideng paling untung dengan margin 40%.",
    );
    expect(out[1]).toContain("D-52");
  });

  it("menyebut satu lapak kalau paling ramai sekaligus paling untung", () => {
    const one = buildKotaData({ ...BASE, marketSummary: [BASE.marketSummary[1]!] });
    expect(buildKotaInsights(one)[0]).toContain("paling ramai sekaligus paling untung");
  });

  it("menyebut hari sepi dan kiriman kalau stok aman", () => {
    const d = buildKotaData({
      ...BASE,
      marketSummary: [],
      inventory: { ...BASE.inventory, restockPriority: [], overstock: [] },
    });
    expect(buildKotaInsights(d)).toEqual([
      "Hari paling sepi rata-rata Rabu.",
      "2 surat jalan masih menunggu disetujui.",
    ]);
  });
});

describe("tanggal kota", () => {
  it("membaca nama hari dari tanggal lokal", () => {
    expect(hariDari("2026-12-04")).toBe("Jumat");
    expect(hariDari("bukan")).toBe("");
  });

  it("menulis hari dan tanggal singkat", () => {
    expect(fmtHariTanggal("2026-12-04")).toMatch(/^Jum 4 Des/);
    expect(fmtHariTanggal(null)).toBe("-");
    expect(fmtHariTanggal("x")).toBe("x");
  });
});

describe("useKota3dStore", () => {
  it("3D menyala dan tidak dijeda di awal, lalu bisa diubah", () => {
    const { result } = renderHook(() => useKota3dStore((s) => s));
    expect(result.current.enabled).toBe(true);
    expect(result.current.paused).toBe(false);
    act(() => result.current.setEnabled(false));
    act(() => result.current.setPaused(true));
    expect(result.current.enabled).toBe(false);
    expect(result.current.paused).toBe(true);
    expect(localStorage.getItem("deera-laporan-3d")).toContain('"enabled":false');
  });
});
