import { act, renderHook } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const mockCreate = vi.hoisted(() => vi.fn());
vi.mock("../gajian", () => ({
  useCreateGajianPeriode: vi.fn(() => mockCreate),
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
import { useBuatGajian, useDashboardStats } from "./hooks";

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
    vi.mocked(useKasbonList).mockReturnValueOnce({
      rows: [{ id: "kb1", status: "belum", sisa: undefined } as never],
      loading: false,
    } as never);
    const { result } = renderHook(() => useDashboardStats());
    expect(result.current.totalSisaKasbon).toBe(0);
    expect(result.current.kasbonCount).toBe(1);
  });
});

describe("useDashboardStats — minggu ini dan perlu tindakan", () => {
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 6, 2, 10));
  });
  afterAll(() => vi.useRealTimers());

  it("finds this week's gajian and the one before it", () => {
    const { result } = renderHook(() => useDashboardStats());
    expect(result.current.sabtuIni).toBe("2026-07-04");
    expect(result.current.gajianMingguIni!.id).toBe("g1");
    expect(result.current.gajianLalu!.id).toBe("g2");
  });

  it("lists the unlocked gajian as an action", () => {
    const { result } = renderHook(() => useDashboardStats());
    expect(result.current.perluTindakan.map((t) => t.key)).toContain("draft-g1");
  });
});

describe("useBuatGajian", () => {
  it("creates the period and returns its id", async () => {
    mockCreate.mockResolvedValueOnce("gnew");
    const { result } = renderHook(() => useBuatGajian());
    let id: string | undefined;
    await act(async () => {
      id = await result.current.buatGajian("2026-07-11");
    });
    expect(mockCreate).toHaveBeenCalledWith("2026-07-11");
    expect(id).toBe("gnew");
    expect(result.current.creating).toBe(false);
  });

  it("passes the error on and stops the busy state", async () => {
    mockCreate.mockRejectedValueOnce(new Error("gagal"));
    const { result } = renderHook(() => useBuatGajian());
    await act(async () => {
      await expect(result.current.buatGajian("2026-07-11")).rejects.toThrow("gagal");
    });
    expect(result.current.creating).toBe(false);
  });
});
