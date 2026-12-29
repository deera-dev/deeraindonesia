import { describe, expect, it } from "vitest";
import {
  catatanSering,
  geserBulan,
  groupPerHari,
  labelHari,
  PETTYCASH_KATEGORI_OPTIONS,
} from "./utils";

describe("PETTYCASH_KATEGORI_OPTIONS", () => {
  it("is an array", () => {
    expect(Array.isArray(PETTYCASH_KATEGORI_OPTIONS)).toBe(true);
  });
  it("has at least 3 items", () => {
    expect(PETTYCASH_KATEGORI_OPTIONS.length).toBeGreaterThanOrEqual(3);
  });
  it("includes Konsumsi", () => {
    expect(PETTYCASH_KATEGORI_OPTIONS).toContain("Konsumsi");
  });
});

describe("per hari", () => {
  const rows = [
    {
      id: "a",
      tanggal: "2026-12-28",
      jenis: "keluar",
      kategori: "ATK",
      keterangan: "Lakban",
      jumlah: 5000,
    },
    {
      id: "b",
      tanggal: "2026-12-29",
      jenis: "isi",
      kategori: "Operasional",
      keterangan: null,
      jumlah: 100000,
    },
    {
      id: "c",
      tanggal: "2026-12-29",
      jenis: "keluar",
      kategori: "ATK",
      keterangan: "Plastik",
      jumlah: 20000,
    },
    {
      id: "d",
      tanggal: "2026-12-01",
      jenis: "keluar",
      kategori: "ATK",
      keterangan: "Plastik ",
      jumlah: 1,
    },
  ];

  it("groups by day, newest first, with money in minus money out", () => {
    const days = groupPerHari(rows);
    expect(days.map((d) => [d.tanggal, d.rows.map((r) => r.id), d.net])).toEqual([
      ["2026-12-29", ["b", "c"], 80000],
      ["2026-12-28", ["a"], -5000],
      ["2026-12-01", ["d"], -1],
    ]);
  });

  it("names today and yesterday, and shows the year only when it differs", () => {
    expect(labelHari("2026-12-29", "2026-12-29")).toBe("Hari ini");
    expect(labelHari("2026-12-31", "2027-01-01")).toBe("Kemarin");
    expect(labelHari("2026-12-22", "2026-12-29")).toBe("Sel, 22 Des");
    expect(labelHari("2025-12-22", "2026-12-29")).toMatch(/2025/);
    expect(labelHari("", "2026-12-29")).toBe("Tanpa tanggal");
  });

  it("steps over the end of a year", () => {
    expect(geserBulan("2026-12", 1)).toBe("2027-01");
    expect(geserBulan("2026-01", -1)).toBe("2025-12");
  });

  it("lists notes by how often they are used, within one category", () => {
    expect(catatanSering(rows, "ATK")).toEqual(["Plastik", "Lakban"]);
    expect(catatanSering(rows, "ATK", "keluar", 1)).toEqual(["Plastik"]);
    expect(catatanSering(rows, "Konsumsi")).toEqual([]);
  });
});
