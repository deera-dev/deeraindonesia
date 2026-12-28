import { Search } from "lucide-react";
import { describe, expect, it } from "vitest";
import { codeKey, filterByText, findPlaces, findProducts } from "./match";
import type { SearchPlace } from "./schema";

function place(title: string, words = ""): SearchPlace {
  return { id: title, title, detail: "Halaman", words, Icon: Search, target: { page: "/" } };
}

const PLACES = [
  place("Transfer Stok", "pindah barang surat jalan"),
  place("Transfer baru", "buat bikin tambah baru pindah"),
  place("Keuangan", "untung laba rugi"),
  place("Hitung Stok", "stok opname so cek fisik"),
];
const titles = (query: string) => findPlaces(PLACES, query).places.map((p) => p.title);

describe("findPlaces", () => {
  it("finds a page by its title before its everyday words", () => {
    expect(titles("stok")).toEqual(["Transfer Stok", "Hitung Stok"]);
  });

  it("finds a page by an everyday word", () => {
    expect(titles("untung rugi")).toEqual(["Keuangan"]);
    expect(titles("opname")).toEqual(["Hitung Stok"]);
  });

  it("finds an action", () => {
    expect(titles("bikin transfer")).toEqual(["Transfer baru"]);
  });

  it("skips filler words", () => {
    expect(titles("mau lihat keuangan dong")).toEqual(["Keuangan"]);
  });

  it("forgives a typo and says it is not exact", () => {
    expect(findPlaces(PLACES, "keuagan")).toMatchObject({ exact: false });
    expect(titles("keuagan")).toEqual(["Keuangan"]);
  });

  it("falls back to the places with the most matching words", () => {
    expect(findPlaces(PLACES, "transfer cideng").exact).toBe(false);
    expect(titles("transfer cideng")).toEqual(["Transfer Stok", "Transfer baru"]);
  });

  it("returns nothing for an empty or unknown query", () => {
    expect(titles("  ")).toEqual([]);
    expect(titles("zzqqxx")).toEqual([]);
  });
});

const PRODUCTS = [
  { kode: "D-007-PRS", bahan: "Paris", warna: ["HITAM", "NAVY"] },
  { kode: "D-070-OSK", bahan: "Oskar", warna: ["MAROON"] },
  { kode: "D-107-OSK", bahan: "Oskar", warna: ["HITAM"] },
];
const kodesOf = (query: string) => findProducts(PRODUCTS, query).products.map((p) => p.kode);

describe("codeKey", () => {
  it("drops separators and leading zeros", () => {
    expect(codeKey("D-007-PRS")).toBe("d7prs");
    expect(codeKey("d7 prs")).toBe("d7prs");
  });
});

describe("findProducts", () => {
  it("finds a code however it is typed", () => {
    for (const query of ["D-007-PRS", "d7prs", "d 007 prs", "d-07"]) {
      expect(kodesOf(query)[0]).toBe("D-007-PRS");
    }
  });

  it("puts the exact number before longer numbers", () => {
    expect(kodesOf("7")).toEqual(["D-007-PRS", "D-070-OSK"]);
  });

  it("finds by fabric and colour together", () => {
    expect(kodesOf("oskar maroon")).toEqual(["D-070-OSK"]);
    expect(kodesOf("hitam")).toEqual(["D-007-PRS", "D-107-OSK"]);
  });

  it("forgives a typo in the fabric", () => {
    expect(kodesOf("oksar")).toEqual(["D-070-OSK", "D-107-OSK"]);
  });

  it("hands over codes only when the query is a code", () => {
    expect(findProducts(PRODUCTS, "d-007").kodes).toEqual(["D-007-PRS"]);
    expect(findProducts(PRODUCTS, "hitam").kodes).toEqual([]);
  });

  it("returns nothing when nothing fits", () => {
    expect(findProducts(PRODUCTS, "sifon")).toEqual({ products: [], kodes: [] });
    expect(findProducts(PRODUCTS, "")).toEqual({ products: [], kodes: [] });
  });
});

describe("filterByText", () => {
  const rows = [
    { nama: "Siti Lestari", hp: "081234567890" },
    { nama: "Budi", hp: null },
  ];
  const find = (query: string) => filterByText(rows, query, (r) => [r.nama, r.hp]);

  it("needs every word", () => {
    expect(find("lestari siti")).toEqual([rows[0]]);
    expect(find("siti budi")).toEqual([]);
  });

  it("finds a phone number written in another way", () => {
    expect(find("+62 812-3456")).toEqual([rows[0]]);
  });

  it("does not take a day for part of a year", () => {
    const days = ["26 Desember 2026", "27 Desember 2026"];
    expect(filterByText(days, "26 desember", (d) => [d])).toEqual(["26 Desember 2026"]);
  });

  it("uses typos only when nothing matches exactly", () => {
    expect(find("lestri")).toEqual([rows[0]]);
  });

  it("returns nothing for an empty query", () => {
    expect(find(" ")).toEqual([]);
  });
});
