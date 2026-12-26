import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestQueryClient } from "../../../../../test/helpers/queryClient";
import { createQueryWrapper } from "../../../../../test/helpers/renderWithProviders";

const fetchAllStokWarnaMock = vi.fn();
const saveStokOpnameMock = vi.fn();
const fetchJahitDikerjakanMock = vi.fn();
const fetchCycleCountCheckedMock = vi.fn();
const fetchCycleCountKategoriMock = vi.fn();
const fetchStokOpnameCountedMock = vi.fn();
const markStokOpnameCountedMock = vi.fn();
const resetStokOpnameCountedMock = vi.fn();
const subscribeStokOpnameCountedMock = vi.fn();
vi.mock("./api", () => ({
  fetchAllStokWarna: (...a: any[]) => (fetchAllStokWarnaMock as any)(...a),
  saveStokOpname: (...a: any[]) => (saveStokOpnameMock as any)(...a),
  fetchJahitDikerjakan: (...a: any[]) => (fetchJahitDikerjakanMock as any)(...a),
  fetchCycleCountChecked: (...a: any[]) => (fetchCycleCountCheckedMock as any)(...a),
  fetchCycleCountKategori: (...a: any[]) => (fetchCycleCountKategoriMock as any)(...a),
  fetchStokOpnameCounted: (...a: any[]) => (fetchStokOpnameCountedMock as any)(...a),
  markStokOpnameCounted: (...a: any[]) => (markStokOpnameCountedMock as any)(...a),
  resetStokOpnameCounted: (...a: any[]) => (resetStokOpnameCountedMock as any)(...a),
  subscribeStokOpnameCounted: (...a: any[]) => (subscribeStokOpnameCountedMock as any)(...a),
}));

// produkKeys cuma object konstanta polos (query key), aman di-mock minimal
// di sini supaya tidak ikut narik api.js fitur produk (Supabase, dkk).
vi.mock("../produk/queries", () => ({
  produkKeys: { stokMap: ["produk", "stok-map"] },
}));

const {
  stokOpnameKeys,
  useStokWarnaAllQuery,
  useSaveStokOpnameMutation,
  useJahitDikerjakanQuery,
  useCycleCountCheckedQuery,
  useCycleCountKategoriQuery,
  useStokOpnameCountedQuery,
  useMarkStokOpnameCountedMutation,
  useResetStokOpnameCountedMutation,
  useStokOpnameCountedRealtime,
} = await import("./queries");

beforeEach(() => {
  fetchAllStokWarnaMock.mockReset();
  saveStokOpnameMock.mockReset();
  fetchJahitDikerjakanMock.mockReset();
  fetchCycleCountCheckedMock.mockReset();
  fetchCycleCountKategoriMock.mockReset();
  fetchStokOpnameCountedMock.mockReset();
  markStokOpnameCountedMock.mockReset();
  resetStokOpnameCountedMock.mockReset();
  subscribeStokOpnameCountedMock.mockReset().mockReturnValue(vi.fn());
});

describe("useStokWarnaAllQuery", () => {
  it("memanggil fetchAllStokWarna dan mengembalikan data", async () => {
    const rows = [{ id: "1", kode: "D-01" }];
    fetchAllStokWarnaMock.mockResolvedValue(rows);

    const { result } = renderHook(() => useStokWarnaAllQuery(), { wrapper: createQueryWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(rows);
  });
});

describe("useSaveStokOpnameMutation", () => {
  it("memanggil saveStokOpname & invalidateQueries saat sukses", async () => {
    saveStokOpnameMock.mockResolvedValue({ count: 3 });
    const qc = createTestQueryClient();
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries");

    const { result } = renderHook(() => useSaveStokOpnameMutation(), {
      wrapper: createQueryWrapper(qc),
    });

    await act(async () => {
      await result.current.mutateAsync({ changed: {}, stokRows: [], products: [] } as never);
    });

    expect(saveStokOpnameMock).toHaveBeenCalled();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: stokOpnameKeys.all });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: stokOpnameKeys.cycleCountChecked });
  });
});

describe("useCycleCountCheckedQuery", () => {
  it("memanggil fetchCycleCountChecked dan mengembalikan data", async () => {
    const rows = [{ kode: "D-01", location: "gudang", checked_at: "2026-01-01T00:00:00Z" }];
    fetchCycleCountCheckedMock.mockResolvedValue(rows);

    const { result } = renderHook(() => useCycleCountCheckedQuery(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(rows);
  });
});

describe("useCycleCountKategoriQuery", () => {
  it("memanggil fetchCycleCountKategori dengan default 90 hari", async () => {
    fetchCycleCountKategoriMock.mockResolvedValue({ "D-01": "A" });

    const { result } = renderHook(() => useCycleCountKategoriQuery(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchCycleCountKategoriMock).toHaveBeenCalledWith(90);
    expect(result.current.data).toEqual({ "D-01": "A" });
  });

  it("query key berbeda per jumlah hari", () => {
    expect(stokOpnameKeys.cycleCountKategori(90)).not.toEqual(
      stokOpnameKeys.cycleCountKategori(30),
    );
  });

  // BUG FIX (November 2026) — laporan admin: angka ringkasan "Stok &
  // Penjualan" di ProductDetailModal (dari cache fitur produk) masih
  // nampilin angka LAMA setelah Stok Opname disimpan, walau "Stok per
  // Warna" (query lain, selalu fresh) sudah benar. stok_warna adalah
  // tabel yang sama — simpan opname wajib ikut invalidate cache fitur
  // produk juga, bukan cuma cache fitur stok-opname sendiri.
  it("juga invalidate cache fitur produk (stokMap & stok-warna per kode) — bukan cuma cache stok-opname sendiri", async () => {
    saveStokOpnameMock.mockResolvedValue({ count: 3 });
    const qc = createTestQueryClient();
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries");

    const { result } = renderHook(() => useSaveStokOpnameMutation(), {
      wrapper: createQueryWrapper(qc),
    });

    await act(async () => {
      await result.current.mutateAsync({ changed: {}, stokRows: [], products: [] } as never);
    });

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["produk", "stok-map"] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["produk", "stok-warna"] });
  });
});

describe("useJahitDikerjakanQuery", () => {
  it("memanggil fetchJahitDikerjakan dan mengembalikan data", async () => {
    const rows = [{ kode: "D-01-OSK", size: "Midi", total_dikerjakan: 12 }];
    fetchJahitDikerjakanMock.mockResolvedValue(rows);

    const { result } = renderHook(() => useJahitDikerjakanQuery(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(rows);
  });

  it("menggunakan query key stokOpnameKeys.jahitDikerjakan", () => {
    expect(stokOpnameKeys.jahitDikerjakan).toEqual(["stok-opname", "jahit-dikerjakan"]);
  });
});

// Progress stok opname shared lintas akun (bukan Zustand persist lokal
// lagi) -- admin: "saya mau semua akun sync, jadi progressnya sama".
describe("useStokOpnameCountedQuery", () => {
  it("memanggil fetchStokOpnameCounted dan mengembalikan data", async () => {
    const rows = [
      { location: "gudang", kode: "D-01", selisih: 0, checked_at: "2026-11-29T00:00:00Z" },
    ];
    fetchStokOpnameCountedMock.mockResolvedValue(rows);

    const { result } = renderHook(() => useStokOpnameCountedQuery(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(rows);
  });
});

describe("useMarkStokOpnameCountedMutation", () => {
  it("memanggil markStokOpnameCounted & invalidate stokOpnameKeys.counted saat sukses", async () => {
    markStokOpnameCountedMock.mockResolvedValue(undefined);
    const qc = createTestQueryClient();
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries");

    const { result } = renderHook(() => useMarkStokOpnameCountedMutation(), {
      wrapper: createQueryWrapper(qc),
    });
    await act(async () => {
      await result.current.mutateAsync({ location: "gudang", kode: "D-01", selisih: 0 });
    });

    expect(markStokOpnameCountedMock.mock.calls[0][0]).toEqual({
      location: "gudang",
      kode: "D-01",
      selisih: 0,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: stokOpnameKeys.counted });
  });
});

describe("useResetStokOpnameCountedMutation", () => {
  it("memanggil resetStokOpnameCounted & invalidate stokOpnameKeys.counted saat sukses", async () => {
    resetStokOpnameCountedMock.mockResolvedValue(undefined);
    const qc = createTestQueryClient();
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries");

    const { result } = renderHook(() => useResetStokOpnameCountedMutation(), {
      wrapper: createQueryWrapper(qc),
    });
    await act(async () => {
      await result.current.mutateAsync("gudang");
    });

    expect(resetStokOpnameCountedMock.mock.calls[0][0]).toBe("gudang");
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: stokOpnameKeys.counted });
  });
});

describe("useStokOpnameCountedRealtime", () => {
  it("subscribe sekali saat mount, unsubscribe saat unmount", () => {
    const unsubscribe = vi.fn();
    subscribeStokOpnameCountedMock.mockReturnValue(unsubscribe);

    const { unmount } = renderHook(() => useStokOpnameCountedRealtime(), {
      wrapper: createQueryWrapper(),
    });
    expect(subscribeStokOpnameCountedMock).toHaveBeenCalledTimes(1);

    unmount();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it("invalidate stokOpnameKeys.counted (debounced) saat ada perubahan dari device/akun lain", async () => {
    vi.useFakeTimers();
    let onChange;
    subscribeStokOpnameCountedMock.mockImplementation((cb) => {
      onChange = cb;
      return vi.fn();
    });
    const qc = createTestQueryClient();
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries");

    renderHook(() => useStokOpnameCountedRealtime(), { wrapper: createQueryWrapper(qc) });
    onChange();
    expect(invalidateSpy).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(400);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: stokOpnameKeys.counted });
    vi.useRealTimers();
  });
});
