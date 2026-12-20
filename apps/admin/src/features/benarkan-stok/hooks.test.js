import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

const queryState = { data: undefined, isLoading: false, isFetching: false, error: null, refetch: vi.fn() };
const mutateAsync = vi.fn();
vi.mock("./queries", () => ({
  useBenarkanStokDataQuery: () => queryState,
  useApplyBenarkanStokMassalMutation: () => ({ mutateAsync, isPending: false }),
}));

const { useBenarkanStokList, useApplyBenarkanStokMassal } = await import("./hooks");

beforeEach(() => {
  Object.assign(queryState, { data: undefined, isLoading: false, isFetching: false, error: null });
  mutateAsync.mockReset();
});

describe("useBenarkanStokList", () => {
  it("data belum ada -> daftar kosong + loading", () => {
    queryState.isLoading = true;
    const { result } = renderHook(() => useBenarkanStokList());
    expect(result.current).toMatchObject({ perluDibenarkan: [], perluDicek: [], loading: true, refreshing: false });
  });

  it("data ada -> dihitung jadi daftar perlu dibenarkan", () => {
    queryState.data = {
      products: [{ kode: "A", variants: [{ size: "Midi" }] }],
      stokRows: [{ kode: "A", size: "Midi", warna: "HITAM", gudang: 10 }],
      producedByKode: { A: { Midi: 10 } },
      salesByKode: { A: { Midi: { total: 4 } } },
      dikirimByKode: {},
    };
    queryState.isFetching = true;
    const { result } = renderHook(() => useBenarkanStokList());
    expect(result.current.perluDibenarkan).toHaveLength(1);
    expect(result.current.perluDibenarkan[0]).toMatchObject({ target: 6, deficit: 4 });
    expect(result.current.refreshing).toBe(true);
  });
});

describe("useApplyBenarkanStokMassal", () => {
  it("apply(items, onProgress) diteruskan ke mutation", async () => {
    mutateAsync.mockResolvedValue([]);
    const { result } = renderHook(() => useApplyBenarkanStokMassal());
    const onProgress = vi.fn();
    await result.current.apply([{ id: "A|Midi" }], onProgress);
    expect(mutateAsync).toHaveBeenCalledWith({ items: [{ id: "A|Midi" }], onProgress });
    expect(result.current.applying).toBe(false);
  });
});
