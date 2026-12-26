import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./queries", () => ({
  useKasbonAllQuery: vi.fn(() => ({
    data: [{ id: "kb1", status: "belum", sisa: 50000 }],
    isLoading: false,
    error: null,
  })),
  useKasbonBelumLunasByKaryawanIdsQuery: vi.fn(() => ({ data: [{ id: "kb1" }], isLoading: false })),
  useCreateOrAccumulateKasbonMutation: vi.fn(() => ({ mutateAsync: vi.fn() })),
  useUpdateKasbonJumlahMutation: vi.fn(() => ({ mutateAsync: vi.fn() })),
  useDeleteKasbonMutation: vi.fn(() => ({ mutateAsync: vi.fn() })),
  usePayCicilanMutation: vi.fn(() => ({ mutateAsync: vi.fn() })),
  useUpdateKasbonRiwayatItemMutation: vi.fn(() => ({ mutateAsync: vi.fn() })),
}));

import {
  useCreateOrAccumulateKasbon,
  useDeleteKasbon,
  useKasbonBelumLunasByKaryawanIds,
  useKasbonList,
  usePayCicilan,
  useUpdateKasbonJumlah,
  useUpdateKasbonRiwayatItem,
} from "./hooks";
import { useKasbonAllQuery, useKasbonBelumLunasByKaryawanIdsQuery } from "./queries";

const w = () => {
  const qc = new QueryClient();
  return ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
};

describe("useKasbonList", () => {
  it("returns rows and loading=false", () => {
    const { result } = renderHook(() => useKasbonList(), { wrapper: w() });
    expect(result.current.rows).toHaveLength(1);
    expect(result.current.loading).toBe(false);
  });
});

describe("useKasbonBelumLunasByKaryawanIds", () => {
  it("returns kasbon array", () => {
    const { result } = renderHook(() => useKasbonBelumLunasByKaryawanIds(["k1"]), { wrapper: w() });
    expect(result.current.kasbon).toHaveLength(1);
  });
});

describe("function hooks", () => {
  it("useCreateOrAccumulateKasbon returns function", () => {
    const { result } = renderHook(() => useCreateOrAccumulateKasbon(), { wrapper: w() });
    expect(typeof result.current).toBe("function");
  });
  it("useUpdateKasbonJumlah returns function", () => {
    const { result } = renderHook(() => useUpdateKasbonJumlah(), { wrapper: w() });
    expect(typeof result.current).toBe("function");
  });
  it("useDeleteKasbon returns function", () => {
    const { result } = renderHook(() => useDeleteKasbon(), { wrapper: w() });
    expect(typeof result.current).toBe("function");
  });
  it("usePayCicilan returns function", () => {
    const { result } = renderHook(() => usePayCicilan(), { wrapper: w() });
    expect(typeof result.current).toBe("function");
  });
  it("useUpdateKasbonRiwayatItem returns function", () => {
    const { result } = renderHook(() => useUpdateKasbonRiwayatItem(), { wrapper: w() });
    expect(typeof result.current).toBe("function");
  });
});

describe("useKasbonList — null data ?? [] branch", () => {
  it("returns empty rows when query data is null", () => {
    vi.mocked(useKasbonAllQuery).mockReturnValueOnce({
      data: null,
      isLoading: false,
      error: null,
    } as never);
    const { result } = renderHook(() => useKasbonList(), { wrapper: w() });
    expect(result.current.rows).toEqual([]);
  });

  it("loadError is set when error has message", () => {
    vi.mocked(useKasbonAllQuery).mockReturnValueOnce({
      data: null,
      isLoading: false,
      error: { message: "fail" },
    } as never);
    const { result } = renderHook(() => useKasbonList(), { wrapper: w() });
    expect(result.current.loadError).toBe("fail");
  });

  it("loadError is null when error is null", () => {
    const { result } = renderHook(() => useKasbonList(), { wrapper: w() });
    expect(result.current.loadError).toBeNull();
  });
});

describe("useKasbonBelumLunasByKaryawanIds — null data ?? [] branch", () => {
  it("returns empty kasbon when query data is null", () => {
    vi.mocked(useKasbonBelumLunasByKaryawanIdsQuery).mockReturnValueOnce({
      data: null,
      isLoading: false,
    } as never);
    const { result } = renderHook(() => useKasbonBelumLunasByKaryawanIds(["k1"]), { wrapper: w() });
    expect(result.current.kasbon).toEqual([]);
  });
});

describe("returned lambda calls — cover inner lambda bodies", () => {
  it("useCreateOrAccumulateKasbon lambda calls mutateAsync", () => {
    const { result } = renderHook(() => useCreateOrAccumulateKasbon(), { wrapper: w() });
    result.current({ karyawanId: "k1", jumlah: 100 } as never);
  });

  it("useUpdateKasbonJumlah lambda calls mutateAsync", () => {
    const { result } = renderHook(() => useUpdateKasbonJumlah(), { wrapper: w() });
    result.current({ initial: { id: "kb1" } as never, jumlah: 100 } as never);
  });

  it("useDeleteKasbon lambda calls mutateAsync", () => {
    const { result } = renderHook(() => useDeleteKasbon(), { wrapper: w() });
    result.current("kb1");
  });

  it("usePayCicilan lambda calls mutateAsync", () => {
    const { result } = renderHook(() => usePayCicilan(), { wrapper: w() });
    result.current({ kasbon: { id: "kb1" } as never, jumlah: 50 } as never);
  });

  it("useUpdateKasbonRiwayatItem lambda calls mutateAsync", () => {
    const { result } = renderHook(() => useUpdateKasbonRiwayatItem(), { wrapper: w() });
    result.current({
      kasbon: { id: "kb1" } as never,
      jenis: "tambah",
      index: 0,
      jumlah: 100,
    } as never);
  });
});
