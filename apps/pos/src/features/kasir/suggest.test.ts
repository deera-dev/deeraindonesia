import { describe, expect, it } from "vitest";
import type { LocalSale } from "../../lib/db";
import type { PosProduct } from "../../shared/types";
import { diskonQuick, hargaQuick, productWords, regularBuyers, saleWords } from "./suggest";

const line = (kode: string, harga = 100000, size = "M") => ({ kode, size, harga });
const sale = (over: Partial<LocalSale>): LocalSale => ({
  date: "2026-12-28",
  created_at: "2026-12-28T08:00:00",
  location: "cideng",
  ...over,
});

describe("productWords", () => {
  const products: PosProduct[] = [
    { kode: "D-3", bahan: "ZURICH", warna: ["HITAM", "NAVY"] },
    { kode: "D-2", bahan: "OSKA", warna: ["NAVY"] },
    { kode: "D-1", bahan: "OSKA" },
  ];
  it("starts with what sells at this location, then the rest, colors and fabrics", () => {
    const sales = [
      sale({ items: [line("D-1")] }),
      sale({ items: [line("D-1"), line("D-1", 1, "L"), line("LAMA")] }),
      sale({ items: [line("D-2")], location: "gudang" }),
    ];
    const words = productWords(products, sales, "cideng");
    expect(words).toEqual(["D-1", "D-3", "D-2", "D-1", "NAVY", "HITAM", "OSKA", "ZURICH"]);
  });
});

describe("saleWords and regularBuyers", () => {
  const sales = [
    sale({ buyer_name: "Budi", items: [line("D-2")] }),
    sale({ buyer_name: "SARI", pelanggan_id: "p7", items: [line("D-2")] }),
    sale({ buyer_name: "sari", items: [] }),
    sale({ buyer_name: null }),
  ];
  it("gives buyers and codes to search for", () => {
    expect(saleWords(sales)).toEqual(["Budi", "SARI", "sari", "D-2"]);
  });
  it("counts a buyer once, however the name was typed", () => {
    expect(regularBuyers(sales)).toEqual(["SARI", "BUDI"]);
  });
});

describe("hargaQuick", () => {
  const sales = [
    sale({ buyer_name: "SARI", items: [line("D-1", 95000)] }),
    sale({ buyer_name: "BUDI", items: [line("D-1", 98000), line("D-2", 50000)] }),
    sale({ buyer_name: "BUDI", items: [line("D-1", 98000), line("D-1", 120000, "XL")] }),
  ];
  it("gives the list price, this buyer's last price and other prices of the same size", () => {
    expect(
      hargaQuick({ kode: "D-1", size: "M" }, { sales, buyerName: "sari", hargaDaftar: 100000 }),
    ).toEqual([
      { label: "Harga daftar 100.000", value: 100000 },
      { label: "Terakhir 95.000", value: 95000 },
      { label: "98.000", value: 98000 },
    ]);
  });
  it("keeps the last price of two customers with one name apart", () => {
    const twins = [
      sale({ buyer_name: "YANTI", pelanggan_id: "p1", items: [line("D-1", 90000)] }),
      sale({ buyer_name: "YANTI", pelanggan_id: "p2", items: [line("D-1", 80000)] }),
    ];
    const last = (pelangganId?: string) =>
      hargaQuick({ kode: "D-1", size: "M" }, { sales: twins, buyerName: "YANTI", pelangganId })
        .map((q) => q.label)
        .filter((label) => label.startsWith("Terakhir"));
    expect(last("p2")).toEqual(["Terakhir 80.000"]);
    expect(last()).toEqual([]);
  });
  it("offers a price once and nothing without data", () => {
    expect(hargaQuick({ kode: "D-1", size: "XL" }, { sales, hargaDaftar: 120000 })).toHaveLength(1);
    expect(hargaQuick({ kode: "D-9", size: "M" }, { sales: [] })).toEqual([]);
  });
});

describe("diskonQuick", () => {
  it("brings the total down to round amounts", () => {
    expect(diskonQuick(1_287_500)).toEqual([
      { label: "Jadi 1.285.000", value: 2500 },
      { label: "Jadi 1.280.000", value: 7500 },
      { label: "Jadi 1.250.000", value: 37500 },
      { label: "Jadi 1.200.000", value: 87500 },
    ]);
  });
  it("never offers more than a tenth, nor anything on an empty cart or a refund", () => {
    expect(diskonQuick(120_000).map((q) => q.value)).toEqual([5000, 10000]);
    expect(diskonQuick(0)).toEqual([]);
    expect(diskonQuick(-50_000)).toEqual([]);
  });
});
