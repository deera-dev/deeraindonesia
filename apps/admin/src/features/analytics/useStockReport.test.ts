import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./queries", () => ({ useStockSourcesQuery: vi.fn() }));
vi.mock("@deera/shared/features/products/hooks", () => ({ useProducts: vi.fn() }));

import { useProducts } from "@deera/shared/features/products/hooks";
import { sources as packSources, stock } from "../ngorder-pack/testData";
import { useStockSourcesQuery } from "./queries";
import { useStockReport } from "./useStockReport";

const products = ["D-1", "D-2"].map((kode) => ({
  kode,
  warna: ["HITAM"],
  created_at: "2025-01-01T00:00:00Z",
}));
const data = {
  pack: packSources({
    gudang: ["D-1", "D-2"].flatMap((k) => stock(k, { HITAM: 0 }, { cideng: 10 })),
  }),
  sales: [],
  notYetAt: { "D-1": ["tegalgubug"] },
  arrived: [],
  plans: [],
};
const refetch = vi.fn();
const answer = (over: object = {}) =>
  vi
    .mocked(useStockSourcesQuery)
    .mockReturnValue({ data, isLoading: false, error: null, refetch, ...over } as never);

beforeEach(() => {
  vi.clearAllMocks();
  answer();
  vi.mocked(useProducts).mockReturnValue({ products, loading: false, error: null } as never);
});

describe("useStockReport", () => {
  it("menyusun daftar dan tindakan dari stok sekarang", () => {
    const { result } = renderHook(() => useStockReport());
    expect(result.current.states.idle).toBe(2);
    expect(result.current.actions.tinggi.map((a) => a.action)).toEqual([
      "Bikin transfer",
      "Lihat daftar",
    ]);
    expect(result.current.lists.neverSold.map((r) => r.kode)).toEqual(["D-1", "D-2"]);
  });

  it("saringan produk nyisain kode itu saja", () => {
    const { result } = renderHook(() => useStockReport({ kode: "D-2" }));
    expect(result.current.facts.map((f) => f.kode)).toEqual(["D-2"]);
    expect(result.current.lists.neverSold.map((r) => r.kode)).toEqual(["D-2"]);
  });

  it("gagal muat diteruskan, dan nggak ada tindakan yang dikarang", () => {
    const error = new Error("gagal");
    answer({ data: undefined, error });
    const { result } = renderHook(() => useStockReport());
    expect(result.current.error).toBe(error);
    expect(result.current.actions).toEqual({ tinggi: [], sedang: [], rendah: [] });
  });

  it("gagal nyegarin data lama nggak dianggap gagal", () => {
    answer({ error: new Error("gagal") });
    expect(renderHook(() => useStockReport()).result.current.error).toBeNull();
  });
});
