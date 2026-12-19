import { renderHook } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  JAM_3_PAGI_WIB_1_JANUARI,
  restoreClock,
  setWibClock,
} from "../../../../../test/helpers/wibClock";

vi.mock("../gajian", () => ({
  useGajianList: vi.fn(() => ({
    gajianList: [
      { id: "g1", tanggal_sabtu: "2026-07-04", status: "draft" },
      { id: "g2", tanggal_sabtu: "2026-06-27", status: "final" },
      { id: "g3" },
      { id: "g4" },
      { id: "g5" },
      { id: "g6" },
    ],
    loading: false,
  })),
}));
vi.mock("../kasbon", () => ({
  useKasbonList: vi.fn(() => ({
    rows: [
      { id: "kb1", status: "belum", sisa: 100000 },
      { id: "kb2", status: "belum", sisa: 50000 },
      { id: "kb3", status: "lunas", sisa: 0 },
    ],
    loading: false,
  })),
}));
vi.mock("../pettycash", () => ({
  usePettycashAll: vi.fn(() => ({
    saldo: 300000,
    rows: [
      { tanggal: "2026-07-01", jenis: "isi", jumlah: 500000 },
      { tanggal: "2026-07-02", jenis: "keluar", jumlah: 200000 },
      { tanggal: "2026-05-01", jenis: "isi", jumlah: 100000 },
    ],
    loading: false,
  })),
}));

import { useKasbonList } from "../kasbon";
import { usePettycashAll } from "../pettycash";
import { useDashboardStats } from "./hooks";

describe("useDashboardStats", () => {
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-07-15T08:00:00Z"));
  });
  afterAll(() => vi.useRealTimers());

  it("returns gajianRecent limited to 5 items", () => {
    const { result } = renderHook(() => useDashboardStats());
    expect(result.current.gajianRecent).toHaveLength(5);
  });

  it("returns pettycashMasuk and pettycashKeluar for current month only", () => {
    const { result } = renderHook(() => useDashboardStats());
    expect(result.current.pettycashMasuk).toBe(500000);
    expect(result.current.pettycashKeluar).toBe(200000);
  });

  it("returns pettycashSaldo (all-time)", () => {
    const { result } = renderHook(() => useDashboardStats());
    expect(result.current.pettycashSaldo).toBe(300000);
  });

  it("counts only belum kasbon", () => {
    const { result } = renderHook(() => useDashboardStats());
    expect(result.current.kasbonCount).toBe(2);
  });

  it("sums totalSisaKasbon from belum rows only", () => {
    const { result } = renderHook(() => useDashboardStats());
    expect(result.current.totalSisaKasbon).toBe(150000);
  });

  it("loading is false when all sub-hooks are loaded", () => {
    const { result } = renderHook(() => useDashboardStats());
    expect(result.current.loading).toBe(false);
  });

  it("handles belum kasbon with undefined sisa (defaults to 0)", () => {
    useKasbonList.mockReturnValueOnce({
      rows: [{ id: "kb1", status: "belum", sisa: undefined }],
      loading: false,
    });
    const { result } = renderHook(() => useDashboardStats());
    expect(result.current.totalSisaKasbon).toBe(0);
    expect(result.current.kasbonCount).toBe(1);
  });
});

describe("useDashboardStats — bulan ini lokal (WIB)", () => {
  beforeAll(() => setWibClock(JAM_3_PAGI_WIB_1_JANUARI));
  afterAll(() => restoreClock());

  it("tanggal 1 jam 03.00 WIB menghitung bulan ini, bukan bulan lalu", () => {
    usePettycashAll.mockReturnValueOnce({
      saldo: 0,
      rows: [
        { tanggal: "2027-01-01", jenis: "isi", jumlah: 70000 },
        { tanggal: "2026-12-31", jenis: "isi", jumlah: 900000 },
      ],
      loading: false,
    });
    const { result } = renderHook(() => useDashboardStats());
    expect(result.current.pettycashMasuk).toBe(70000);
  });
});
