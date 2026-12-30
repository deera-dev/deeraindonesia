import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mockStartVideo = vi.fn();
const mockCheckVideo = vi.fn();
const mockPublish = vi.fn();
const mockCheckPublish = vi.fn();
const mockIgStatus = vi.fn(() => ({ data: { configured: true, accountMasked: "...1234" } }));
const mockProducts = vi.hoisted(() => vi.fn());
vi.mock("@deera/shared/features/products/hooks", () => ({ useProducts: () => mockProducts() }));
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
  useInstagramStatusQuery: () => mockIgStatus(),
  usePublishToInstagramMutation: () => ({ isPending: false, mutateAsync: mockPublish }),
  useCheckInstagramPublishMutation: () => ({ isPending: false, mutateAsync: mockCheckPublish }),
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
  useInstagramPublish,
  useInstagramStatus,
  usePosterColors,
  useProductSearch,
  useScheduleContentPost,
  useUpdateContentPost,
  useVideoGeneration,
} from "./hooks";
import { useContentPostsQuery } from "./queries";

describe("usePosterColors", () => {
  const product = { kode: "D-01", image: null, detail: [], warna_images: { HITAM: null } };

  it("lists every colour of the product, and the photographed ones until they load", () => {
    mockProducts.mockReturnValue({ products: null });
    const { result, rerender } = renderHook(() => usePosterColors(product as never));
    expect(result.current).toEqual(["HITAM"]);
    mockProducts.mockReturnValue({ products: [{ kode: "D-01", warna: ["HITAM", "NAVY", " "] }] });
    rerender();
    expect(result.current).toEqual(["HITAM", "NAVY"]);
  });
});

describe("content hooks", () => {
  it("unwraps the posts", () => {
    const { result } = renderHook(() => useContentPosts("D", 2));
    expect(useContentPostsQuery).toHaveBeenCalledWith("D", 2);
    expect(result.current.posts).toHaveLength(1);
    expect(result.current.total).toBe(1);
  });

  it("defaults to empty while loading", () => {
    vi.mocked(useContentPostsQuery).mockReturnValueOnce({
      data: undefined,
      isLoading: true,
      error: null,
    } as never);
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
    expect((result.current.state as { videoUrl?: string }).videoUrl).toBe("https://v.mp4");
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
    expect((result.current.state as { error?: string }).error).toBe("Klip ditolak.");
  });
});

describe("useInstagramStatus", () => {
  it("is connected only when the server says so", () => {
    expect(renderHook(() => useInstagramStatus()).result.current.connected).toBe(true);
    mockIgStatus.mockReturnValueOnce({ data: undefined } as never);
    expect(renderHook(() => useInstagramStatus()).result.current.connected).toBe(false);
  });
});

describe("useInstagramPublish", () => {
  it("is done at once for a photo post", async () => {
    mockPublish.mockResolvedValueOnce({ status: "published", mediaId: "m1" });
    const { result } = renderHook(() => useInstagramPublish("p1", 5));
    await act(async () => {
      await result.current.publish();
    });
    expect(mockPublish).toHaveBeenCalledWith("p1");
    expect(result.current.state).toEqual({ status: "published" });
  });

  it("keeps checking a reel until Instagram finishes", async () => {
    mockPublish.mockResolvedValueOnce({ status: "processing", containerId: "c1" });
    mockCheckPublish
      .mockResolvedValueOnce({ status: "processing" })
      .mockResolvedValueOnce({ status: "published", mediaId: "m1" });
    const { result } = renderHook(() => useInstagramPublish("p1", 5));
    await act(async () => {
      await result.current.publish();
    });
    expect(result.current.state).toEqual({ status: "processing", containerId: "c1" });
    await waitFor(() => expect(result.current.state).toEqual({ status: "published" }));
    expect(mockCheckPublish).toHaveBeenCalledWith({ postId: "p1", containerId: "c1" });
  });

  it("shows why publishing failed", async () => {
    mockPublish.mockRejectedValueOnce(new Error("Instagram belum terhubung."));
    const { result } = renderHook(() => useInstagramPublish("p1", 5));
    await act(async () => {
      await result.current.publish();
    });
    expect(result.current.state).toEqual({ status: "failed", error: "Instagram belum terhubung." });
  });

  it("stops when a reel check fails", async () => {
    mockPublish.mockResolvedValueOnce({ status: "processing", containerId: "c2" });
    mockCheckPublish.mockRejectedValueOnce(new Error("Instagram gagal memproses video Reel ini."));
    const { result } = renderHook(() => useInstagramPublish("p1", 5));
    await act(async () => {
      await result.current.publish();
    });
    await waitFor(() => expect(result.current.state.status).toBe("failed"));
  });
});
