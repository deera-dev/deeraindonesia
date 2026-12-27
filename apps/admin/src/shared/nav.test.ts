import { describe, expect, it } from "vitest";
import {
  formatBadgeCount,
  groupBadgeCount,
  groupHome,
  isGroupActive,
  NAV_GROUPS,
  OLD_PATHS,
} from "./nav";

const group = (key: string) => {
  const g = NAV_GROUPS.find((x) => x.key === key);
  if (!g) throw new Error(key);
  return g;
};

describe("nav", () => {
  it("punya 5 kelompok sesuai rencana UX", () => {
    expect(NAV_GROUPS.map((g) => g.label)).toEqual([
      "Beranda",
      "Produk & Stok",
      "Produksi",
      "Penjualan",
      "Laporan",
    ]);
  });

  it("semua sub-halaman berada di bawah path kelompoknya", () => {
    for (const g of NAV_GROUPS) {
      for (const p of g.pages) {
        expect(p.to.startsWith(`${g.to}/`)).toBe(true);
      }
    }
  });

  it("groupHome menuju halaman pertama kelompok, Beranda tetap /", () => {
    expect(groupHome(group("beranda"))).toBe("/");
    expect(groupHome(group("stok"))).toBe("/stok/produk");
    expect(groupHome(group("produksi"))).toBe("/produksi/rencana");
  });

  it("Beranda hanya aktif tepat di /", () => {
    expect(isGroupActive(group("beranda"), "/")).toBe(true);
    expect(isGroupActive(group("beranda"), "/stok")).toBe(false);
  });

  it("kelompok aktif di hub dan sub-halamannya, tidak di path yang mirip", () => {
    expect(isGroupActive(group("stok"), "/stok")).toBe(true);
    expect(isGroupActive(group("stok"), "/stok/cocokkan/massal")).toBe(true);
    expect(isGroupActive(group("stok"), "/stokku")).toBe(false);
  });

  it("menjumlah angka menunggu per kelompok", () => {
    expect(groupBadgeCount(group("stok"), { transfer: 5 })).toBe(5);
    expect(groupBadgeCount(group("produksi"), { transfer: 5 })).toBe(0);
  });

  it("angka di atas 9 ditulis 9+", () => {
    expect(formatBadgeCount(3)).toBe("3");
    expect(formatBadgeCount(10)).toBe("9+");
  });

  it("semua path lama diarahkan ke path baru yang ada di menu", () => {
    const known = new Set(NAV_GROUPS.flatMap((g) => g.pages.map((p) => p.to)));
    known.add("/stok/cocokkan/massal");
    for (const [from, to] of Object.entries(OLD_PATHS)) {
      expect(known.has(to.split("?")[0] ?? "")).toBe(true);
      expect(from).not.toBe(to);
    }
  });
});
