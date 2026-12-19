import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mockStartVideo = vi.fn();
const mockCheckVideo = vi.fn();
const mutation = (over = {}) => ({ mutateAsync: vi.fn(), isPending: false, ...over });
vi.mock("./queries", () => ({
  useContentPostsQuery: vi.fn(() => ({
    data: { posts: [{ id: "p1" }], total: 1 },
    isLoading: false,
    error: null,
  })),
  useUpdateContentPostMutation: vi.fn(() => mutation({ isPending: true })),
  useScheduleContentPostMutation: vi.fn(() => mutation()),
  useDeleteContentPostMutation: vi.fn(() => mutation()),
  useGenerateCaptionMutation: vi.fn(() => mutation({ isPending: true })),
  useCreateContentPostMutation: vi.fn(() => mutation({ isPending: true })),
  useProductSearchQuery: vi.fn(() => ({ data: undefined, isLoading: true, error: null })),
  useCreatePosterMutation: vi.fn(() => mutation()),
  useSuggestHeadlineMutation: vi.fn(() => mutation()),
  useStartVideoMutation: vi.fn(() => ({ isPending: false, mutateAsync: mockStartVideo })),
  useCheckVideoMutation: vi.fn(() => ({ isPending: false, mutateAsync: mockCheckVideo })),
  useGenerateCalendarMutation: vi.fn(() => ({
    isPending: false,
    mutateAsync: vi.fn(async ({ onProgress }) => {
      onProgress({ done: 1, total: 2 });
      return { created: 2, failed: [] };
    }),
  })),
}));

import {
  useContentCalendar,
  useContentPosts,
  useCreateContentPost,
  useDeleteContentPost,
  useGenerateCaption,
  useProductSearch,
  useScheduleContentPost,
  useUpdateContentPost,
  useVideoGeneration,
} from "./hooks";
import { useContentPostsQuery } from "./queries";

describe("content hooks", () => {
  it("unwraps the page", () => {
    const { result } = renderHook(() => useContentPosts("D", 2));
    expect(useContentPostsQuery).toHaveBeenCalledWith("D", 2);
    expect(result.current.posts).toHaveLength(1);
    expect(result.current.total).toBe(1);
  });

  it("defaults to empty while loading", () => {
    useContentPostsQuery.mockReturnValueOnce({ data: undefined, isLoading: true, error: null });
    const { result } = renderHook(() => useContentPosts("", 0));
    expect(result.current.posts).toEqual([]);
    expect(result.current.loading).toBe(true);
  });

  it("exposes the mutations", () => {
    expect(renderHook(() => useUpdateContentPost()).result.current.saving).toBe(true);
    expect(typeof renderHook(() => useScheduleContentPost()).result.current).toBe("function");
    expect(typeof renderHook(() => useDeleteContentPost()).result.current).toBe("function");
    expect(renderHook(() => useGenerateCaption()).result.current.generating).toBe(true);
    expect(renderHook(() => useCreateContentPost()).result.current.creating).toBe(true);
  });

  it("defaults product search to an empty list", () => {
    const { result } = renderHook(() => useProductSearch("D"));
    expect(result.current).toEqual({ products: [], loading: true, error: null });
  });
});

describe("useContentCalendar", () => {
  it("runs the calendar and keeps the latest progress", async () => {
    const { result } = renderHook(() => useContentCalendar());
    let out;
    await act(async () => {
      out = await result.current.run("2027-02", 2);
    });
    expect(out).toEqual({ created: 2, failed: [] });
    expect(result.current.progress).toEqual({ done: 1, total: 2 });
  });
});

describe("useVideoGeneration", () => {
  const job = (over = {}) => ({
    requestId: "r1",
    sourceUrl: "https://a.jpg",
    status: "queued",
    clipUrl: null,
    ...over,
  });

  it("polls until the video is done", async () => {
    mockStartVideo.mockResolvedValueOnce([job()]);
    mockCheckVideo
      .mockResolvedValueOnce({
        videoStatus: "processing",
        videoUrl: null,
        errorMessage: null,
        clipJobs: [job({ status: "completed", clipUrl: "https://c.mp4" })],
        mergeRequestId: "m1",
      })
      .mockResolvedValueOnce({
        videoStatus: "completed",
        videoUrl: "https://v.mp4",
        errorMessage: null,
        clipJobs: [job({ status: "completed", clipUrl: "https://c.mp4" })],
        mergeRequestId: "m1",
      });
    const { result } = renderHook(() => useVideoGeneration(1));
    await act(async () => {
      await result.current.start({
        sourceImageUrls: ["https://a.jpg"],
        prompt: "p",
        durationPerClipSeconds: 5,
      });
    });
    await waitFor(() => expect(result.current.state.status).toBe("completed"));
    expect(result.current.state.videoUrl).toBe("https://v.mp4");
    expect(mockCheckVideo.mock.calls[1][0]).toEqual({
      clipJobs: [job({ status: "completed", clipUrl: "https://c.mp4" })],
      mergeRequestId: "m1",
    });
    act(() => result.current.reset());
    expect(result.current.state.status).toBe("idle");
  });

  it("reports a failed video and keeps polling after a network error", async () => {
    mockStartVideo.mockResolvedValueOnce([job()]);
    mockCheckVideo.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({
      videoStatus: "failed",
      videoUrl: null,
      errorMessage: "Klip ditolak.",
      clipJobs: [job({ status: "failed" })],
      mergeRequestId: null,
    });
    const { result } = renderHook(() => useVideoGeneration(1));
    await act(async () => {
      await result.current.start({
        sourceImageUrls: ["https://a.jpg"],
        prompt: "p",
        durationPerClipSeconds: 5,
      });
    });
    await waitFor(() => expect(result.current.state.status).toBe("failed"));
    expect(result.current.state.error).toBe("Klip ditolak.");
  });
});
