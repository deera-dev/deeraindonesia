import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../lib/db";
import { EMPTY_FOUND, searchLocal } from "./api";

const sale = (id: number, over = {}) =>
  ({
    id,
    date: "2026-12-08",
    type: "sale",
    location: "cideng",
    buyer_name: "Budi",
    buyer_hp: null,
    items: [{ kode: "D-007-PRS", size: "Midi", warna: [], harga: 1 }],
    total: 1,
    status: "synced",
    ...over,
  }) as never;

beforeEach(async () => {
  await Promise.all([
    db.products.clear(),
    db.stok_warna.clear(),
    db.pelanggan.clear(),
    db.sales.clear(),
  ]);
  await db.products.bulkPut([
    { kode: "D-007-PRS", bahan: "Paris", warna: ["HITAM"], discontinued: false },
    { kode: "D-008-PRS", bahan: "Paris", warna: ["HITAM"], discontinued: true },
  ] as never);
  await db.stok_warna.bulkPut([
    { kode: "D-007-PRS", size: "Midi", warna: "HITAM", gudang: 3, cideng: 1, tegalgubug: 0 },
    { kode: "D-007-PRS", size: "Gamis", warna: "HITAM", gudang: 2, cideng: 0, tegalgubug: 0 },
  ] as never);
  await db.pelanggan.bulkPut([
    { id: "p1", nama: "Siti Lestari", no_hp: "081234567890", alamat: "Tegal" },
  ] as never);
});

describe("searchLocal", () => {
  it("adds up the stock per place and hides sold out products", async () => {
    const { products, kodes } = await searchLocal("paris");
    expect(products).toEqual([
      expect.objectContaining({ stock: { gudang: 5, cideng: 1, tegalgubug: 0 } }),
    ]);
    expect(kodes).toEqual([]);
  });

  it("finds a customer by phone number", async () => {
    expect((await searchLocal("0812 3456")).customers.map((c) => c.id)).toEqual(["p1"]);
  });

  it("finds sales by buyer and by product code, without returns", async () => {
    await db.sales.bulkAdd([
      sale(1),
      sale(2, { buyer_name: "Rahma", items: [] }),
      sale(3, { type: "retur" }),
    ]);
    expect((await searchLocal("rahma")).sales.map((s) => s.id)).toEqual([2]);
    expect((await searchLocal("d-007")).sales.map((s) => s.id)).toEqual([1]);
  });

  it("reads nothing for an empty query", async () => {
    expect(await searchLocal("")).toBe(EMPTY_FOUND);
  });
});
