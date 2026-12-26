import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useStokOpnameSessionStore } from "./store";

const useStokWarnaAllQueryMock = vi.fn();
const useSaveStokOpnameMutationMock = vi.fn();
const useJahitDikerjakanQueryMock = vi.fn();
const useBukuQueryMock = vi.fn();
const useCycleCountCheckedQueryMock = vi.fn();
const useCycleCountKategoriQueryMock = vi.fn();
const useStokOpnameCountedQueryMock = vi.fn();
const useMarkStokOpnameCountedMutationMock = vi.fn();
const useResetStokOpnameCountedMutationMock = vi.fn();
const useStokOpnameCountedRealtimeMock = vi.fn();
vi.mock("./queries", () => ({
  useBukuPotonganQuery: (...a: any[]) => (useBukuQueryMock as any)(...a),
  useStokWarnaAllQuery: (...a: any[]) => (useStokWarnaAllQueryMock as any)(...a),
  useSaveStokOpnameMutation: (...a: any[]) => (useSaveStokOpnameMutationMock as any)(...a),
  useJahitDikerjakanQuery: (...a: any[]) => (useJahitDikerjakanQueryMock as any)(...a),
  useCycleCountCheckedQuery: (...a: any[]) => (useCycleCountCheckedQueryMock as any)(...a),
  useCycleCountKategoriQuery: (...a: any[]) => (useCycleCountKategoriQueryMock as any)(...a),
  useStokOpnameCountedQuery: (...a: any[]) => (useStokOpnameCountedQueryMock as any)(...a),
  useMarkStokOpnameCountedMutation: (...a: any[]) =>
    (useMarkStokOpnameCountedMutationMock as any)(...a),
  useResetStokOpnameCountedMutation: (...a: any[]) =>
    (useResetStokOpnameCountedMutationMock as any)(...a),
  useStokOpnameCountedRealtime: (...a: any[]) => (useStokOpnameCountedRealtimeMock as any)(...a),
}));

const useAuthMock = vi.fn();
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: (...a: any[]) => (useAuthMock as any)(...a),
  displayName: (user) => (user ? "DENNY" : "-"),
}));

const {
  useBukuPotonganInfo,
  useStokWarnaAll,
  useSaveStokOpname,
  useJahitDikerjakan,
  useStokOpnameSession,
  useCycleCountDueList,
} = await import("./hooks");

const markMutateAsync = vi.fn();
const resetMutateAsync = vi.fn();

beforeEach(() => {
  useStokWarnaAllQueryMock.mockReset();
  useSaveStokOpnameMutationMock.mockReset();
  useJahitDikerjakanQueryMock.mockReset();
  useStokOpnameSessionStore.setState({ loc: null, guideDismissed: false });

  useAuthMock.mockReturnValue({ user: { email: "admin@deera.id" } });
  useStokOpnameCountedQueryMock.mockReturnValue({ data: [] });
  markMutateAsync.mockReset().mockResolvedValue({});
  resetMutateAsync.mockReset().mockResolvedValue({});
  useMarkStokOpnameCountedMutationMock.mockReturnValue({ mutateAsync: markMutateAsync });
  useResetStokOpnameCountedMutationMock.mockReturnValue({ mutateAsync: resetMutateAsync });
  useStokOpnameCountedRealtimeMock.mockReset();
});

describe("useStokWarnaAll", () => {
  it("mengembalikan stokRows & loading dari query", () => {
    const rows = [{ id: "1" }];
    useStokWarnaAllQueryMock.mockReturnValue({ data: rows, isLoading: false });

    const { result } = renderHook(() => useStokWarnaAll());

    expect(result.current.stokRows).toBe(rows);
    expect(result.current.loading).toBe(false);
  });

  it("fallback stokRows ke [] saat data undefined", () => {
    useStokWarnaAllQueryMock.mockReturnValue({ data: undefined, isLoading: true });
    const { result } = renderHook(() => useStokWarnaAll());
    expect(result.current.stokRows).toEqual([]);
    expect(result.current.loading).toBe(true);
  });
});

describe("useSaveStokOpname", () => {
  it("mengembalikan fungsi yang memanggil mutateAsync", async () => {
    const mutateAsync = vi.fn().mockResolvedValue({ count: 2 });
    useSaveStokOpnameMutationMock.mockReturnValue({ mutateAsync });

    const { result } = renderHook(() => useSaveStokOpname());
    const res = await result.current({ changed: {}, stokRows: [], products: [] } as never);

    expect(mutateAsync).toHaveBeenCalled();
    expect(res).toEqual({ count: 2 });
  });
});

describe("useJahitDikerjakan", () => {
  it("mengembalikan rows & loading dari query", () => {
    const rows = [{ kode: "D-01-OSK", size: "Midi", total_dikerjakan: 12 }];
    useJahitDikerjakanQueryMock.mockReturnValue({ data: rows, isLoading: false });

    const { result } = renderHook(() => useJahitDikerjakan());

    expect(result.current.rows).toBe(rows);
    expect(result.current.loading).toBe(false);
  });

  it("fallback rows ke [] saat data undefined", () => {
    useJahitDikerjakanQueryMock.mockReturnValue({ data: undefined, isLoading: true });
    const { result } = renderHook(() => useJahitDikerjakan());
    expect(result.current.rows).toEqual([]);
    expect(result.current.loading).toBe(true);
  });
});

describe("useBukuPotonganInfo", () => {
  it("memberi data buku potongan dari backend apa adanya", () => {
    const data = { rows: {}, sizes: {}, kodes: { K: { expected: 10, sold: 4, seharusnya: 6 } } };
    useBukuQueryMock.mockReturnValue({ data });
    const { result } = renderHook(() => useBukuPotonganInfo());
    expect(result.current).toBe(data);
  });
  it("kosong (bukan undefined) saat belum ada data", () => {
    useBukuQueryMock.mockReturnValue({ data: undefined });
    const { result } = renderHook(() => useBukuPotonganInfo());
    expect(result.current).toEqual({ rows: {}, sizes: {}, kodes: {} });
  });
});

describe("useCycleCountDueList", () => {
  it("menggabungkan checked rows + kategori jadi daftar jatuh tempo per lokasi", () => {
    useCycleCountCheckedQueryMock.mockReturnValue({
      data: [{ kode: "D-01", location: "gudang", checked_at: "2000-01-01T00:00:00.000Z" }],
      isLoading: false,
    });
    useCycleCountKategoriQueryMock.mockReturnValue({ data: { "D-01": "A" }, isLoading: false });

    const products = [{ kode: "D-01", nama: "Gamis A" }];
    const { result } = renderHook(() => useCycleCountDueList({ products, loc: "gudang" }));

    expect(result.current.loading).toBe(false);
    expect(result.current.dueList).toHaveLength(1);
    expect(result.current.dueList[0]).toMatchObject({ kode: "D-01", kategori: "A" });
  });

  it("loading true selama salah satu query masih jalan", () => {
    useCycleCountCheckedQueryMock.mockReturnValue({ data: [], isLoading: true });
    useCycleCountKategoriQueryMock.mockReturnValue({ data: {}, isLoading: false });

    const { result } = renderHook(() => useCycleCountDueList({ products: [], loc: "gudang" }));
    expect(result.current.loading).toBe(true);
  });
});

// "counted" (progress hitung) sekarang shared lintas akun lewat tabel
// stok_opname_counted (lihat queries.js) -- cuma loc & guideDismissed yg
// tetap preferensi lokal per device (store.js).
describe("useStokOpnameSession", () => {
  it("lokasi & panduan tetap lokal (store), lepas dari progress hitung", () => {
    const { result } = renderHook(() => useStokOpnameSession());
    expect(result.current.loc).toBeNull();
    act(() => result.current.setLoc("cideng"));
    expect(result.current.loc).toBe("cideng");

    act(() => result.current.dismissGuide());
    expect(result.current.guideDismissed).toBe(true);
  });

  it("counted dibentuk dari baris shared (bukan Zustand lokal lagi)", () => {
    useStokOpnameCountedQueryMock.mockReturnValue({
      data: [
        { location: "cideng", kode: "D-01", selisih: -2, checked_at: "2026-11-29T00:00:00.000Z" },
      ],
    });
    const { result } = renderHook(() => useStokOpnameSession());
    expect(result.current.counted.cideng["D-01"].selisih).toBe(-2);
    expect(result.current.counted.gudang).toBeUndefined();
  });

  it("markCounted memanggil mutateAsync dgn location/kode/selisih + email & nama user yg sedang login", async () => {
    const { result } = renderHook(() => useStokOpnameSession());
    await act(async () => {
      await result.current.markCounted("cideng", "D-01", -2);
    });
    expect(markMutateAsync).toHaveBeenCalledWith({
      location: "cideng",
      kode: "D-01",
      selisih: -2,
      email: "admin@deera.id",
      name: "DENNY",
    });
  });

  it("resetCounted memanggil mutateAsync dgn location", async () => {
    const { result } = renderHook(() => useStokOpnameSession());
    await act(async () => {
      await result.current.resetCounted("cideng");
    });
    expect(resetMutateAsync).toHaveBeenCalledWith("cideng");
  });

  it("subscribe ke realtime supaya progress tersinkron antar akun", () => {
    renderHook(() => useStokOpnameSession());
    expect(useStokOpnameCountedRealtimeMock).toHaveBeenCalled();
  });
});
