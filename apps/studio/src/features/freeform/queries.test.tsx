import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({
  fetchFreeformHistory: vi.fn(async () => [{ id: "f1" }]),
  startFreeform: vi.fn(async () => "f2"),
  startMarketingPhoto: vi.fn(async () => "m1"),
  startComboPhoto: vi.fn(async () => "c1"),
  pollFreeform: vi.fn(async () => ({ id: "f2", status: "completed" })),
}));

import { pollFreeform, startComboPhoto, startFreeform, startMarketingPhoto } from "./api";
import {
  freeformKeys,
  useFreeformHistoryQuery,
  useFreeformPollQuery,
  useStartComboPhotoMutation,
  useStartFreeformMutation,
  useStartMarketingPhotoMutation,
} from "./queries";

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const spy = vi.spyOn(qc, "invalidateQueries");
  const wrapper = ({ children }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { spy, wrapper };
}

describe("freeform queries", () => {
  it("starts a combo photo and refreshes the history", async () => {
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => useStartComboPhotoMutation(), { wrapper });
    const req = {
      sourceImageUrls: ["https://img/a.jpg", "https://img/b.jpg"],
      sceneDescription: "tea",
    };
    await act(() => result.current.mutateAsync(req));
    expect(vi.mocked(startComboPhoto).mock.calls[0][0]).toEqual(req);
    expect(spy).toHaveBeenCalledWith({ queryKey: freeformKeys.history });
  });

  it("starts a marketing photo and refreshes the history", async () => {
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => useStartMarketingPhotoMutation(), { wrapper });
    const req = { sourceImageUrl: "https://img/a.jpg", sceneDescription: "garden" };
    await act(() => result.current.mutateAsync(req));
    expect(vi.mocked(startMarketingPhoto).mock.calls[0][0]).toEqual(req);
    expect(spy).toHaveBeenCalledWith({ queryKey: freeformKeys.history });
  });

  it("loads the history", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useFreeformHistoryQuery(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([{ id: "f1" }]));
  });

  it("starts a generation and refreshes the history", async () => {
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => useStartFreeformMutation(), { wrapper });
    const req = { prompt: "x", referenceImageUrls: [], aspectRatio: "1:1" };
    await act(() => result.current.mutateAsync(req));
    expect(vi.mocked(startFreeform).mock.calls[0][0]).toEqual(req);
    expect(spy).toHaveBeenCalledWith({ queryKey: freeformKeys.history });
  });

  it("polls until finished and refreshes the history", async () => {
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => useFreeformPollQuery("f2"), { wrapper });
    await waitFor(() => expect(result.current.data?.status).toBe("completed"));
    expect(pollFreeform).toHaveBeenCalledWith("f2");
    expect(spy).toHaveBeenCalledWith({ queryKey: freeformKeys.history });
  });

  it("does not poll without an id", () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useFreeformPollQuery(null), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
  });
});
