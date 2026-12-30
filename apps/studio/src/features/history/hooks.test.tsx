import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mockStartLineup = vi.hoisted(() => vi.fn());
const mockFinishLineup = vi.hoisted(() => vi.fn());
const mockProgress = vi.hoisted(() => vi.fn());
const mockSetQuery = vi.hoisted(() => vi.fn());
const mockPreviousQuery = vi.hoisted(() => vi.fn(() => ({ data: undefined })));

vi.mock("../generate/hooks", () => ({ useGenerateProgress: mockProgress }));

const mockProducts = vi.hoisted(() => vi.fn());

vi.mock("@deera/shared/features/products/hooks", () => ({ useProducts: () => mockProducts() }));
vi.mock("./queries", () => ({
  useGenerationSetQuery: mockSetQuery,
  usePreviousPhotosQuery: mockPreviousQuery,
  useStartLineupMutation: () => ({ mutateAsync: mockStartLineup, isPending: false }),
  useFinishLineupMutation: () => ({ mutateAsync: mockFinishLineup, isPending: false }),
  useGenerationSetsQuery: vi.fn(() => ({
    data: { sets: [{ id: "s1" }], total: 11 },
    isLoading: false,
    isFetching: true,
    error: null,
  })),
}));

import {
  useGenerationSet,
  useGenerationSets,
  useLineupColors,
  useLineupGeneration,
  useProductSizes,
} from "./hooks";
import { useGenerationSetsQuery } from "./queries";

describe("useProductSizes", () => {
  const products = [
    { kode: "D-07", variants: [{ size: "Gamis" }, { size: "Gamis Jumbo" }, { size: "Gamis" }] },
    { kode: "D-08", variants: [] },
  ];

  it("joins the sizes of the product, each one once", () => {
    mockProducts.mockReturnValue({ products, loading: false, error: null });
    const { result, rerender } = renderHook(({ kode }) => useProductSizes(kode), {
      initialProps: { kode: " d-07 " },
    });
    expect(result.current.sizes).toBe("Gamis / Gamis Jumbo");
    rerender({ kode: "D-08" });
    expect(result.current).toEqual({ sizes: "", loading: false, failed: false });
  });

  it("tells loading and a failed load apart from a product without sizes", () => {
    mockProducts.mockReturnValue({ products: null, loading: true, error: null });
    expect(renderHook(() => useProductSizes("D-07")).result.current.loading).toBe(true);
    mockProducts.mockReturnValue({ products: null, loading: false, error: new Error("x") });
    expect(renderHook(() => useProductSizes("D-07")).result.current.failed).toBe(true);
  });
});

describe("useLineupColors", () => {
  const set = {
    product_kode: "D-07",
    lineup_color_refs: [],
    lineup_color_order: [],
    ai_generations: [],
  };

  it("starts from the catalog photos of the product and knows the photo of a colour", () => {
    mockProducts.mockReturnValue({
      products: [
        { kode: "D-07", warna: ["NAVY", "SAGE"], warna_images: { NAVY: { image: "n.jpg" } } },
      ],
      loading: false,
    });
    const { result } = renderHook(() => useLineupColors(set as never));
    expect(result.current.saved).toEqual([{ warna: "NAVY", image: "n.jpg" }]);
    expect(result.current.photoOf("navy")).toBe("n.jpg");
    expect(result.current.photoOf("SAGE")).toBeNull();
    expect(result.current.productColors).toEqual(["NAVY", "SAGE"]);
  });
});

describe("useGenerationSets", () => {
  it("passes search and page through and unwraps the page", () => {
    const { result } = renderHook(() => useGenerationSets("D-01", 1));
    expect(useGenerationSetsQuery).toHaveBeenCalledWith("D-01", 1);
    expect(result.current.sets).toHaveLength(1);
    expect(result.current.total).toBe(11);
    expect(result.current.fetching).toBe(true);
  });

  it("defaults to an empty page while loading", () => {
    vi.mocked(useGenerationSetsQuery).mockReturnValueOnce({
      data: undefined,
      isLoading: true,
      isFetching: true,
      error: null,
    } as never);
    const { result } = renderHook(() => useGenerationSets("", 0));
    expect(result.current.sets).toEqual([]);
    expect(result.current.total).toBe(0);
    expect(result.current.loading).toBe(true);
  });
});

describe("useGenerationSet", () => {
  it.each([
    ["processing", "s1"],
    ["queued", "s1"],
    ["completed", null],
    ["partial", null],
  ])("moves a %s set on only while it runs", (status, polled) => {
    mockSetQuery.mockReturnValueOnce({ data: { id: "s1", status }, isLoading: false, error: null });
    const { result } = renderHook(() => useGenerationSet("s1"));
    expect(mockProgress).toHaveBeenLastCalledWith(polled);
    expect(mockPreviousQuery).toHaveBeenLastCalledWith("s1", polled === null);
    expect(result.current.set).toEqual({ id: "s1", status });
  });
});

describe("useLineupGeneration", () => {
  it("starts, keeps checking while processing, then shows the result", async () => {
    mockStartLineup.mockResolvedValueOnce("r1");
    mockFinishLineup
      .mockResolvedValueOnce({ status: "processing" })
      .mockResolvedValueOnce({ status: "completed", imageUrl: "https://img/l.png" });
    const { result } = renderHook(() => useLineupGeneration("s1", 5));
    await act(async () => {
      await result.current.start({ colors: [], style: "vertical" });
    });
    expect(mockStartLineup).toHaveBeenCalledWith({ colors: [], style: "vertical", setId: "s1" });
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: "completed", imageUrl: "https://img/l.png" }),
    );
    expect(mockFinishLineup).toHaveBeenCalledWith({
      setId: "s1",
      requestId: "r1",
      style: "vertical",
    });
    expect(mockFinishLineup).toHaveBeenCalledTimes(2);
  });

  it("reports a failed lineup", async () => {
    mockStartLineup.mockResolvedValueOnce("r2");
    mockFinishLineup.mockResolvedValueOnce({ status: "failed", error: "Saldo habis." });
    const { result } = renderHook(() => useLineupGeneration("s1", 5));
    await act(async () => {
      await result.current.start({ colors: [], style: "hanger" });
    });
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: "failed", error: "Saldo habis." }),
    );
  });

  it("stops when checking fails", async () => {
    mockStartLineup.mockResolvedValueOnce("r3");
    mockFinishLineup.mockRejectedValueOnce(new Error("Status lineup warna gagal dicek."));
    const { result } = renderHook(() => useLineupGeneration("s1", 5));
    await act(async () => {
      await result.current.start({ colors: [], style: "hanger" });
    });
    await waitFor(() => expect(result.current.state.status).toBe("failed"));
  });
});
