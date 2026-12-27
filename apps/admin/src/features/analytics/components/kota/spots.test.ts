import { describe, expect, it } from "vitest";
import type { KotaData } from "../../utils";
import { areaOf, firstSpotKey, kotaSpots } from "./spots";

function market(key: string, label: string, revenue: number, profit: number) {
  return {
    key,
    label,
    revenue,
    profit,
    qty: 10,
    customer: 2,
    margin: profit / revenue,
    days: 4,
    perDay: revenue / 4,
    share: 0.4,
    bep: null,
  };
}

const DATA: KotaData = {
  kpi: {
    totalRevenue: 100e6,
    totalProfit: 30e6,
    totalQty: 500,
    totalTransaksi: 200,
    totalCustomer: 120,
    aov: 500e3,
  },
  markets: [market("tegalgubug", "Tegalgubug", 60e6, 15e6), market("cideng", "Cideng", 40e6, 16e6)],
  gudang: market("gudang", "Gudang", 10e6, 4e6),
  products: [
    { kode: "D-12", qty: 90 },
    { kode: "D-21", qty: 60 },
  ],
  stock: {
    value: 80e6,
    sku: 30,
    critical: 2,
    low: 3,
    overstock: 4,
    dead: 1,
    daysOfInventory: 45,
    restockKode: "D-52",
    overstockKode: "D-45",
  },
  customers: { total: 120, baru: 30, langganan: 90, avgOrder: 500e3 },
  production: { batch: 3, baju: 540, hppAvg: 118e3, sellThrough: 40, modal: 60e6 },
  days: [],
  avgDaily: 3e6,
  bestDay: { periode: "2026-12-04", revenue: 20e6 },
  lastDay: { periode: "2026-12-27", revenue: 3e6 },
  quietWeekday: "Selasa",
  pendingTransfers: 2,
  tagihan: { count: 1, total: 5e6 },
  bepPakaiBawaan: false,
  hariRugiTotal: 0,
};

describe("kotaSpots", () => {
  const spots = kotaSpots(DATA);

  it("memetakan setiap bagian Laporan ke bangunan", () => {
    const tabs = spots.flatMap((s) => s.actions.map((a) => a.tab).filter(Boolean));
    expect(new Set(tabs)).toEqual(
      new Set([
        "markets",
        "inventory",
        "products",
        "customers",
        "production",
        "trends",
        "overview",
        "executive",
        "advanced",
        "forecast",
      ]),
    );
    const pages = spots.flatMap((s) => s.actions.map((a) => a.to).filter(Boolean));
    expect(pages).toEqual(
      expect.arrayContaining([
        "/stok/transfer",
        "/laporan/bep",
        "/laporan/keuangan",
        "/laporan/katalog",
        "/laporan/riwayat",
      ]),
    );
  });

  it("membuat lapak per pasar dan gedung per produk terlaris", () => {
    expect(spots.map((s) => s.key)).toEqual(
      expect.arrayContaining([
        "pasar:tegalgubug",
        "pasar:cideng",
        "produk:0",
        "produk:1",
        "gudang",
      ]),
    );
    const cideng = spots.find((s) => s.key === "pasar:cideng")!;
    expect(cideng.say).toBe("Penyumbang laba terbesar di periode ini.");
    const tegal = spots.find((s) => s.key === "pasar:tegalgubug")!;
    expect(tegal.say).toContain("Bagian omset");
  });

  it("menyebut produk yang perlu ditambah stoknya di gudang", () => {
    expect(spots.find((s) => s.key === "gudang")!.say).toBe("D-52 paling perlu ditambah stoknya.");
  });

  it("menulis pesan kosong yang jelas kalau belum ada data", () => {
    const empty = kotaSpots({
      ...DATA,
      markets: [market("cideng", "Cideng", 0, 0)],
      pendingTransfers: 0,
      tagihan: { count: 0, total: 0 },
    });
    expect(empty.find((s) => s.key === "pasar:cideng")!.say).toBe(
      "Belum ada penjualan di periode ini.",
    );
    expect(empty.find((s) => s.key === "kiriman")!.say).toBe("Tidak ada kiriman yang menunggu.");
  });

  it("menampilkan BEP harian di lapak", () => {
    const withBep = kotaSpots({
      ...DATA,
      bepPakaiBawaan: true,
      markets: [
        {
          ...market("cideng", "Cideng", 40e6, 16e6),
          bep: {
            biayaPerHari: 200e3,
            omsetBep: 500e3,
            hariJualan: 8,
            hariRugi: 2,
            labaBersih: 14e6,
          },
        },
      ],
    });
    const cideng = withBep.find((s) => s.key === "pasar:cideng")!;
    expect(cideng.fields).toContainEqual(["Hari rugi", "2 dari 8"]);
    expect(cideng.say).toBe(
      "2 hari jualan belum menutup biaya lapak dan transport. Biaya pasar masih angka bawaan, bisa diatur di halaman BEP.",
    );
  });

  it("menggabungkan semua gedung produk dalam satu area", () => {
    expect(areaOf("produk:3")).toBe("produk");
    expect(areaOf("gudang")).toBe("gudang");
  });

  it("memilih lapak pertama sebagai titik awal", () => {
    expect(firstSpotKey(spots)).toBe("pasar:tegalgubug");
    expect(firstSpotKey([])).toBe("kantor");
  });
});
