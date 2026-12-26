import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const queryState = {
  data: undefined,
  isLoading: false,
  isFetching: false,
  error: null,
  refetch: vi.fn(),
};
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
    expect(result.current).toMatchObject({
      perluDibenarkan: [],
      perluDicek: [],
      loading: true,
      refreshing: false,
    });
  });

  it("data ada -> dihitung jadi daftar perlu dibenarkan", () => {
    (queryState.data as any) = {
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

  it("hanyaGudang diteruskan ke perhitungan", () => {
    (queryState.data as any) = {
      products: [{ kode: "A", variants: [{ size: "Midi" }] }],
      stokRows: [{ kode: "A", size: "Midi", warna: "HITAM", gudang: 1, cideng: 9 }],
      producedByKode: { A: { Midi: 10 } },
      salesByKode: { A: { Midi: { total: 4 } } },
      dikirimByKode: {},
    };
    const { result } = renderHook(() => useBenarkanStokList({ hanyaGudang: true }));
    expect(result.current.perluDibenarkan[0]).toMatchObject({
      deficit: 4,
      sisaKurang: 3,
      hanyaGudang: true,
    });
  });
});

describe("useApplyBenarkanStokMassal", () => {
  it("apply(items, onProgress) diteruskan ke mutation", async () => {
    mutateAsync.mockResolvedValue([]);
    const { result } = renderHook(() => useApplyBenarkanStokMassal());
    const onProgress = vi.fn();
    await result.current.apply([{ id: "A|Midi" } as never], onProgress, { hanyaGudang: true });
    expect(mutateAsync).toHaveBeenCalledWith({
      items: [{ id: "A|Midi" }],
      onProgress,
      hanyaGudang: true,
    });
    await result.current.apply([{ id: "A|Midi" } as never], onProgress);
    expect(mutateAsync).toHaveBeenLastCalledWith({
      items: [{ id: "A|Midi" }],
      onProgress,
      hanyaGudang: false,
    });
    expect(result.current.applying).toBe(false);
  });
});
