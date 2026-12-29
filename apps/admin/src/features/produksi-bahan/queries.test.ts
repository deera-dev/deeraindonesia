import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../test/utils";

vi.mock("./api", () => ({
  fetchBahanItems: vi.fn().mockResolvedValue([{ id: 1, nama_bahan: "Wolfis" }]),
  fetchStokBahan: vi.fn().mockResolvedValue([{ nama_bahan: "Wolfis", stok_sisa: 5 }]),
  saveBahanItem: vi.fn().mockResolvedValue(undefined),
  toggleLunas: vi.fn().mockResolvedValue("lunas"),
  deleteBahanItem: vi.fn().mockResolvedValue(undefined),
  mergeDupeGroups: vi.fn().mockResolvedValue(0),
}));

import {
  deleteBahanItem,
  fetchBahanItems,
  fetchStokBahan,
  mergeDupeGroups,
  saveBahanItem,
  toggleLunas,
} from "./api";
import {
  produksiBahanKeys,
  useBahanItemsQuery,
  useDeleteBahanMutation,
  useInvalidateStokBahan,
  useMergeDupesMutation,
  useSaveBahanMutation,
  useStokBahanQuery,
  useToggleLunasMutation,
} from "./queries";

const wrapper = createWrapper();

describe("produksiBahanKeys", () => {
  it("items key includes table", () => {
    expect(produksiBahanKeys.items("bahan_pembelian")).toEqual([
      "produksi-bahan",
      "items",
      "bahan_pembelian",
    ]);
  });
  it("stok key is array", () => {
    expect(Array.isArray(produksiBahanKeys.stok)).toBe(true);
  });
});

describe("useBahanItemsQuery", () => {
  it("fetches items for given table", async () => {
    const { result } = renderHook(() => useBahanItemsQuery("bahan_pembelian"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchBahanItems).toHaveBeenCalledWith("bahan_pembelian");
    expect(result.current.data).toEqual([{ id: 1, nama_bahan: "Wolfis" }]);
  });
});

describe("useStokBahanQuery", () => {
  it("fetches stok bahan", async () => {
    const { result } = renderHook(() => useStokBahanQuery(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchStokBahan).toHaveBeenCalled();
    expect(result.current.data).toHaveLength(1);
  });
});

describe("useSaveBahanMutation", () => {
  it("calls saveBahanItem with correct args", async () => {
    const { result } = renderHook(() => useSaveBahanMutation("bahan_pembelian"), { wrapper });
    await result.current.mutateAsync({
      payload: { nama_bahan: "Wolfis" },
      editing: null,
      meta: {},
      activeTab: "pembelian",
    });
    expect(saveBahanItem).toHaveBeenCalledWith(
      expect.objectContaining({ table: "bahan_pembelian", activeTab: "pembelian" }),
    );
  });
});

describe("useToggleLunasMutation", () => {
  it("calls toggleLunas with item", async () => {
    const { result } = renderHook(() => useToggleLunasMutation("bahan_pembelian"), { wrapper });
    const item = { id: "x", status_bayar: "belum" };
    await result.current.mutateAsync(item as never);
    expect(toggleLunas).toHaveBeenCalledWith("bahan_pembelian", item);
  });
});

describe("useDeleteBahanMutation", () => {
  it("calls deleteBahanItem with args", async () => {
    const { result } = renderHook(() => useDeleteBahanMutation("bahan_pembelian"), { wrapper });
    const item = { id: "y", nama_bahan: "Wolfis" };
    await result.current.mutateAsync({ item: item as never, activeTab: "pembelian" });
    expect(deleteBahanItem).toHaveBeenCalledWith({
      table: "bahan_pembelian",
      item,
      activeTab: "pembelian",
    });
  });
});

describe("useMergeDupesMutation", () => {
  it("calls mergeDupeGroups with groups", async () => {
    const { result } = renderHook(() => useMergeDupesMutation("bahan_pembelian"), { wrapper });
    const groups = [[{ id: "a" }, { id: "b" }]];
    const errors = await result.current.mutateAsync(groups as never);
    expect(mergeDupeGroups).toHaveBeenCalledWith("bahan_pembelian", groups);
  });
});

describe("useInvalidateStokBahan", () => {
  it("invalidates the stok bahan query, triggering a refetch", async () => {
    const localWrapper = createWrapper();
    const { result } = renderHook(
      () => ({
        query: useStokBahanQuery(),
        invalidate: useInvalidateStokBahan(),
      }),
      { wrapper: localWrapper },
    );
    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    const callsBeforeInvalidate = vi.mocked(fetchStokBahan).mock.calls.length;

    await act(async () => {
      result.current.invalidate();
    });

    await waitFor(() =>
      expect(vi.mocked(fetchStokBahan).mock.calls.length).toBeGreaterThan(callsBeforeInvalidate),
    );
  });
});
