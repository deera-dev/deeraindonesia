import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../lib/sync", () => ({
  syncPelanggan: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../../lib/db", () => ({
  db: {
    pelanggan: {
      orderBy: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue([]),
      filter: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
    },
  },
}));
vi.mock("./api", () => ({
  addPelanggan: vi.fn().mockResolvedValue({ id: "p1", nama: "BUDI" }),
  updatePelanggan: vi.fn().mockResolvedValue(undefined),
  deletePelanggan: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("./queries", () => ({
  useSalesByPelangganQuery: vi.fn(() => ({
    data: [{ id: "s1" }],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  })),
  useSalesByBuyerNameQuery: vi.fn(() => ({
    data: [{ id: "s2" }],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  })),
}));

import { db } from "../../lib/db";
import { syncPelanggan } from "../../lib/sync";
import { searchPelanggan, usePelanggan, useSalesByBuyerName, useSalesByPelanggan } from "./hooks";
import { useSalesByBuyerNameQuery, useSalesByPelangganQuery } from "./queries";

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(navigator, "onLine", { value: true, writable: true, configurable: true });
  vi.mocked(db.pelanggan.toArray).mockResolvedValue([]);
});

describe("usePelanggan", () => {
  it("initializes loading=true", () => {
    vi.mocked(db.pelanggan.toArray).mockReturnValue(new Promise(() => {}) as never);
    const { result } = renderHook(() => usePelanggan());
    expect(result.current.loading).toBe(true);
  });

  it("sets loading=false after load", async () => {
    const { result } = renderHook(() => usePelanggan());
    await waitFor(() => expect(result.current.loading).toBe(false));
  });

  it("returns pelanggan from db", async () => {
    vi.mocked(db.pelanggan.toArray).mockResolvedValue([{ id: "p1", nama: "BUDI" }]);
    const { result } = renderHook(() => usePelanggan());
    await waitFor(() => expect(result.current.pelanggan.length).toBe(1));
    expect(result.current.pelanggan[0].nama).toBe("BUDI");
  });

  it("calls syncPelanggan when online", async () => {
    const { result } = renderHook(() => usePelanggan());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(syncPelanggan).toHaveBeenCalled();
  });

  it("skips syncPelanggan when offline", async () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
    const { result } = renderHook(() => usePelanggan());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(syncPelanggan).not.toHaveBeenCalled();
  });

  it("reload reads from db again", async () => {
    const { result } = renderHook(() => usePelanggan());
    await waitFor(() => expect(result.current.loading).toBe(false));
    const before = vi.mocked(db.pelanggan.toArray).mock.calls.length;
    await act(async () => {
      await result.current.reload();
    });
    expect(vi.mocked(db.pelanggan.toArray).mock.calls.length).toBeGreaterThan(before);
  });
});

describe("searchPelanggan", () => {
  it("returns empty array for empty query", async () => {
    const res = await searchPelanggan("");
    expect(res).toEqual([]);
    expect(db.pelanggan.filter).not.toHaveBeenCalled();
  });

  it("calls db.pelanggan.filter for non-empty query", async () => {
    vi.mocked(db.pelanggan.toArray).mockResolvedValue([{ id: "p1", nama: "BUDI" }]);
    await searchPelanggan("BU");
    expect(db.pelanggan.filter).toHaveBeenCalled();
  });
});

describe("useSalesByPelanggan", () => {
  it("maps query result to { sales, loading, error, reload }", () => {
    const { result } = renderHook(() => useSalesByPelanggan("p1"));
    expect(useSalesByPelangganQuery).toHaveBeenCalledWith("p1", undefined);
    expect(result.current.sales).toEqual([{ id: "s1" }]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe(null);
    expect(typeof result.current.reload).toBe("function");
  });

  it("defaults sales to [] when data is undefined", () => {
    vi.mocked(useSalesByPelangganQuery).mockReturnValueOnce({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    } as never);
    const { result } = renderHook(() => useSalesByPelanggan("p1"));
    expect(result.current.sales).toEqual([]);
    expect(result.current.loading).toBe(true);
  });

  it("reload calls refetch", async () => {
    const refetch = vi.fn();
    vi.mocked(useSalesByPelangganQuery).mockReturnValueOnce({
      data: [],
      isLoading: false,
      error: null,
      refetch,
    } as never);
    const { result } = renderHook(() => useSalesByPelanggan("p1"));
    await act(async () => {
      await result.current.reload();
    });
    expect(refetch).toHaveBeenCalled();
  });
});

describe("useSalesByBuyerName", () => {
  it("maps query result to { sales, loading, error, reload }", () => {
    const { result } = renderHook(() => useSalesByBuyerName("HJ MIMI TEGAL"));
    expect(useSalesByBuyerNameQuery).toHaveBeenCalledWith("HJ MIMI TEGAL");
    expect(result.current.sales).toEqual([{ id: "s2" }]);
    expect(result.current.loading).toBe(false);
    expect(typeof result.current.reload).toBe("function");
  });

  it("defaults sales to [] when data is undefined", () => {
    vi.mocked(useSalesByBuyerNameQuery).mockReturnValueOnce({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    } as never);
    const { result } = renderHook(() => useSalesByBuyerName("HJ MIMI TEGAL"));
    expect(result.current.sales).toEqual([]);
    expect(result.current.loading).toBe(true);
  });
});
