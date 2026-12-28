import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const lists = {
  employees: { karyawan: [] as unknown[], loading: false },
  advances: { rows: [] as unknown[], loading: false, loadError: null as unknown },
  payrolls: { gajianList: [] as unknown[], loading: false },
  petty: { rows: [] as unknown[], loading: false, loadError: null as unknown },
};
vi.mock("../karyawan/hooks", () => ({ useKaryawanList: () => lists.employees }));
vi.mock("../kasbon/hooks", () => ({ useKasbonList: () => lists.advances }));
vi.mock("../gajian/hooks", () => ({ useGajianList: () => lists.payrolls }));
vi.mock("../pettycash/hooks", () => ({ usePettycashAll: () => lists.petty }));

const { useFinanceSearchResults } = await import("./hooks");

const search = (query: string) => renderHook(() => useFinanceSearchResults(query)).result.current;
const found = (query: string) =>
  search(query)
    .groups.filter((g) => g.items.length > 0)
    .map((g) => [g.key, g.items.map((i) => i.title)]);

beforeEach(() => {
  lists.employees = {
    loading: false,
    karyawan: [
      { id: "k1", nama: "Siti Lestari", tim: "jahit", nama_bank: "BCA", aktif: true },
      { id: "k2", nama: "Budi", tim: "potong", nama_bank: null, aktif: false },
    ],
  };
  lists.advances = {
    loading: false,
    loadError: null,
    rows: [
      {
        id: "a1",
        karyawan: { nama: "Siti Lestari" },
        keterangan: "Sekolah",
        jumlah: 500000,
        sisa: 200000,
        status: "belum",
        tanggal: "2026-12-08",
      },
    ],
  };
  lists.payrolls = {
    loading: false,
    gajianList: [{ id: "g1", tanggal_sabtu: "2026-12-26", status: "final", total_gaji: 8000000 }],
  };
  lists.petty = {
    loading: false,
    loadError: null,
    rows: [
      {
        id: "r1",
        jenis: "keluar",
        kategori: "Transport",
        keterangan: "Bensin",
        jumlah: 50000,
        tanggal: "2026-12-27",
      },
    ],
  };
});

describe("useFinanceSearchResults", () => {
  it("finds a person and their advances together", () => {
    expect(found("siti")).toEqual([
      ["employees", ["Siti Lestari"]],
      ["advances", ["Siti Lestari"]],
    ]);
  });

  it("finds an inactive person on the right tab", () => {
    expect(search("budi").groups[0]!.items[0]).toMatchObject({
      badge: "Non-aktif",
      target: { page: "/karyawan", tab: "nonaktif", open: "k2" },
    });
  });

  it("finds a payroll by its date and petty cash by its note", () => {
    expect(found("26 desember")).toEqual([["payrolls", ["Sabtu, 26 Des 2026"]]]);
    expect(found("bensin")).toEqual([["petty-cash", ["Bensin"]]]);
  });

  it("says so when a list could not be read", () => {
    lists.advances.loadError = new Error("boom");
    expect(search("siti").failed).toBe(true);
  });
});
