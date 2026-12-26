import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({
  startGenerateSet: vi.fn().mockResolvedValue({ generationSetId: "s1" }),
  pollGenerateSet: vi.fn(),
  searchProducts: vi.fn().mockResolvedValue([{ kode: "A", nama: "B", warna: null, image: null }]),
}));

import { pollGenerateSet, searchProducts } from "./api";
import {
  generateKeys,
  useGeneratePollQuery,
  useProductSearchQuery,
  useStartGenerateMutation,
} from "./queries";

let qc;
function wrapper() {
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

beforeEach(() => vi.clearAllMocks());

describe("generateKeys", () => {
  it("builds keys", () => {
    expect(generateKeys.poll("s1")).toEqual(["generate-set", "s1"]);
    expect(generateKeys.history).toEqual(["generation-sets"]);
  });
});

describe("useStartGenerateMutation", () => {
  it("starts and invalidates history", async () => {
    const { result } = renderHook(() => useStartGenerateMutation(), { wrapper: wrapper() });
    const spy = vi.spyOn(qc, "invalidateQueries");
    let res;
    await act(async () => {
      res = await result.current.mutateAsync({ modelId: "m1" } as never);
    });
    expect(res.generationSetId).toBe("s1");
    expect(spy).toHaveBeenCalledWith({ queryKey: ["generation-sets"] });
  });
});

describe("useGeneratePollQuery", () => {
  it("does not poll without a set id", () => {
    renderHook(() => useGeneratePollQuery(null), { wrapper: wrapper() });
    expect(pollGenerateSet).not.toHaveBeenCalled();
  });

  it("invalidates history once the set is finished", async () => {
    vi.mocked(pollGenerateSet).mockResolvedValue({
      status: "completed",
      totalCost: 2685,
      generations: [],
    });
    const { result } = renderHook(() => useGeneratePollQuery("s1"), { wrapper: wrapper() });
    const spy = vi.spyOn(qc, "invalidateQueries");
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(pollGenerateSet).toHaveBeenCalledWith("s1");
    expect(spy).toHaveBeenCalledWith({ queryKey: ["generation-sets"] });
  });
});

describe("useProductSearchQuery", () => {
  it("searches when enabled", async () => {
    const { result } = renderHook(() => useProductSearchQuery("gamis", true), {
      wrapper: wrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(searchProducts).toHaveBeenCalledWith("gamis");
  });

  it("skips when disabled", () => {
    renderHook(() => useProductSearchQuery("gamis", false), { wrapper: wrapper() });
    expect(searchProducts).not.toHaveBeenCalled();
  });
});
