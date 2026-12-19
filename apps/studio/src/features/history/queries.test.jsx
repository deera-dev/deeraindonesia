import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({
  fetchGenerationSets: vi.fn(async () => ({ sets: [{ id: "s1" }], total: 1 })),
  addSeriToSet: vi.fn(async () => ({ generationSetId: "s1" })),
  regenerateGeneration: vi.fn(async () => ({ generationSetId: "s1" })),
  createCollage: vi.fn(async () => ({ generationId: "k1", imageUrl: "https://img/k1.png" })),
  startLineup: vi.fn(async () => "r1"),
  finishLineup: vi.fn(async () => ({ status: "completed", imageUrl: "https://img/l.png" })),
}));

import {
  addSeriToSet,
  createCollage,
  fetchGenerationSets,
  finishLineup,
  regenerateGeneration,
  startLineup,
} from "./api";
import {
  historyKeys,
  useAddSeriMutation,
  useCreateCollageMutation,
  useFinishLineupMutation,
  useGenerationSetsQuery,
  useRegenerateMutation,
  useStartLineupMutation,
} from "./queries";

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe("useGenerationSetsQuery", () => {
  it("keys the query by search and page", () => {
    expect(historyKeys.list("D-01", 2)).toEqual(["generation-sets", "list", "D-01", 2]);
  });

  it("fetches the requested page", async () => {
    const { result } = renderHook(() => useGenerationSetsQuery("D-01", 2), {
      wrapper: wrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchGenerationSets).toHaveBeenCalledWith({ search: "D-01", page: 2 });
    expect(result.current.data.total).toBe(1);
  });
});

describe("useAddSeriMutation", () => {
  it("adds seri and refreshes the history list", async () => {
    const qc = new QueryClient();
    const spy = vi.spyOn(qc, "invalidateQueries");
    const w = ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useAddSeriMutation(), { wrapper: w });
    const input = { setId: "s1", seriEntries: [{ warna: "Navy", image: "https://a.jpg" }] };
    await act(() => result.current.mutateAsync(input));
    expect(addSeriToSet.mock.calls[0][0]).toEqual(input);
    expect(spy).toHaveBeenCalledWith({ queryKey: historyKeys.all });
  });
});

describe("useRegenerateMutation", () => {
  it("regenerates and refreshes the history list", async () => {
    const qc = new QueryClient();
    const spy = vi.spyOn(qc, "invalidateQueries");
    const w = ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useRegenerateMutation(), { wrapper: w });
    const input = { generationId: "g1", referenceImageUrls: [] };
    await act(() => result.current.mutateAsync(input));
    expect(regenerateGeneration.mock.calls[0][0]).toEqual(input);
    expect(spy).toHaveBeenCalledWith({ queryKey: historyKeys.all });
  });
});

describe("useCreateCollageMutation", () => {
  it("creates the collage and refreshes the history list", async () => {
    const qc = new QueryClient();
    const spy = vi.spyOn(qc, "invalidateQueries");
    const w = ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useCreateCollageMutation(), { wrapper: w });
    const input = { setId: "s1", leftGenerationId: "g1", rightGenerationId: "g2", showInfo: true };
    await act(() => result.current.mutateAsync(input));
    expect(createCollage.mock.calls[0][0]).toEqual(input);
    expect(spy).toHaveBeenCalledWith({ queryKey: historyKeys.all });
  });
});

describe("lineup mutations", () => {
  function setup() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const spy = vi.spyOn(qc, "invalidateQueries");
    const w = ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    return { spy, w };
  }

  it("starts a lineup", async () => {
    const { w } = setup();
    const { result } = renderHook(() => useStartLineupMutation(), { wrapper: w });
    await act(async () => {
      await result.current.mutateAsync({ setId: "s1", colors: [], style: "hanger" });
    });
    expect(startLineup.mock.calls[0][0]).toEqual({ setId: "s1", colors: [], style: "hanger" });
  });

  it("refreshes the history only when the lineup is finished", async () => {
    const { spy, w } = setup();
    const { result } = renderHook(() => useFinishLineupMutation(), { wrapper: w });
    finishLineup.mockResolvedValueOnce({ status: "processing" });
    await act(async () => {
      await result.current.mutateAsync({ setId: "s1", requestId: "r1", style: "hanger" });
    });
    expect(spy).not.toHaveBeenCalled();
    await act(async () => {
      await result.current.mutateAsync({ setId: "s1", requestId: "r1", style: "hanger" });
    });
    expect(spy).toHaveBeenCalledWith({ queryKey: historyKeys.all });
  });
});
