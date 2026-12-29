import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({
  fetchContentPostPages: vi.fn(async () => ({ posts: [], total: 0 })),
  updateContentPost: vi.fn(async () => {}),
  scheduleContentPost: vi.fn(async () => {}),
  deleteContentPost: vi.fn(async () => {}),
  generateCaption: vi.fn(async () => ({ caption: "Halo", hashtags: [] })),
  createContentPost: vi.fn(async () => {}),
  createPoster: vi.fn(async () => ({ url: "https://img/p.png" })),
  generateCalendar: vi.fn(async (_input, onProgress) => {
    onProgress({ done: 1, total: 1 });
    return { created: 1, failed: [] };
  }),
  searchProducts: vi.fn(async () => []),
  suggestHeadline: vi.fn(async () => ({ headline: [{ text: "x", script: false }] })),
  suggestBottomCaption: vi.fn(async () => ({ bottomCaption: "x" })),
  fetchInstagramStatus: vi.fn(async () => ({ configured: true, accountMasked: "...1" })),
  publishToInstagram: vi.fn(async () => ({ status: "published", mediaId: "m1" })),
  checkInstagramPublish: vi.fn(async () => ({ status: "processing" })),
  suggestStoryboard: vi.fn(async () => ({ scenes: [] })),
  suggestGroupStoryboard: vi.fn(async () => ({ scenes: [] })),
  startVideo: vi.fn(async () => []),
  checkVideo: vi.fn(async () => ({ videoStatus: "processing" })),
}));

import {
  checkInstagramPublish,
  checkVideo,
  createContentPost,
  createPoster,
  deleteContentPost,
  fetchContentPostPages,
  generateCalendar,
  generateCaption,
  publishToInstagram,
  searchProducts,
  startVideo,
  suggestBottomCaption,
  suggestGroupStoryboard,
  suggestHeadline,
  suggestStoryboard,
} from "./api";
import {
  contentKeys,
  useCheckInstagramPublishMutation,
  useCheckVideoMutation,
  useContentPostsQuery,
  useCreateContentPostMutation,
  useCreatePosterMutation,
  useDeleteContentPostMutation,
  useGenerateCalendarMutation,
  useGenerateCaptionMutation,
  useInstagramStatusQuery,
  useProductSearchQuery,
  usePublishToInstagramMutation,
  useStartVideoMutation,
  useSuggestBottomCaptionMutation,
  useSuggestGroupStoryboardMutation,
  useSuggestHeadlineMutation,
  useSuggestStoryboardMutation,
} from "./queries";

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { qc, wrapper };
}

describe("content queries", () => {
  it("fetches up to the requested number of pages", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useContentPostsQuery("D", 1), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchContentPostPages).toHaveBeenCalledWith({ search: "D", maxPages: 1 });
    expect(contentKeys.list("D", 1)).toEqual(["content-posts", "list", "D", 1]);
  });

  it("invalidates the list after a mutation", async () => {
    const { qc, wrapper } = setup();
    const spy = vi.spyOn(qc, "invalidateQueries");
    const { result } = renderHook(() => useDeleteContentPostMutation(), { wrapper });
    await act(() => result.current.mutateAsync("p1"));
    expect(deleteContentPost).toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith({ queryKey: contentKeys.all });
  });

  it("generates a caption without touching the list", async () => {
    const { qc, wrapper } = setup();
    const spy = vi.spyOn(qc, "invalidateQueries");
    const { result } = renderHook(() => useGenerateCaptionMutation(), { wrapper });
    const req = { productKode: "D-01-OSK", theme: null, contentType: "reel" };
    await act(() => result.current.mutateAsync(req as never));
    expect(generateCaption).toHaveBeenCalledWith(req, expect.anything());
    expect(spy).not.toHaveBeenCalled();
  });

  it("searches products and refreshes the list after creating a post", async () => {
    const { qc, wrapper } = setup();
    const search = renderHook(() => useProductSearchQuery("gamis"), { wrapper });
    await waitFor(() => expect(search.result.current.isSuccess).toBe(true));
    expect(searchProducts).toHaveBeenCalledWith("gamis");
    const spy = vi.spyOn(qc, "invalidateQueries");
    const create = renderHook(() => useCreateContentPostMutation(), { wrapper });
    await act(() => create.result.current.mutateAsync({ productKode: "D-01" } as never));
    expect(createContentPost).toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith({ queryKey: contentKeys.all });
  });
});

describe("useCreatePosterMutation", () => {
  it("renders a poster", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useCreatePosterMutation(), { wrapper });
    const req = { photoUrl: "https://a", headline: [{ text: "x", script: false }], colors: [] };
    let out;
    await act(async () => {
      out = await result.current.mutateAsync(req);
    });
    expect(vi.mocked(createPoster).mock.calls[0][0]).toEqual(req);
    expect(out.url).toBe("https://img/p.png");
  });
});

describe("useSuggestHeadlineMutation", () => {
  it("asks for a headline", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useSuggestHeadlineMutation(), { wrapper });
    const req = { productKode: "D-01", theme: "promo" };
    await act(async () => {
      await result.current.mutateAsync(req);
    });
    expect(vi.mocked(suggestHeadline).mock.calls[0][0]).toEqual(req);
  });
});

describe("useSuggestBottomCaptionMutation", () => {
  it("asks for a bottom caption", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useSuggestBottomCaptionMutation(), { wrapper });
    const req = { productKode: "D-01", theme: "promo", headlineText: "Anggun" };
    await act(async () => {
      await result.current.mutateAsync(req);
    });
    expect(vi.mocked(suggestBottomCaption).mock.calls[0][0]).toEqual(req);
  });
});

describe("useSuggestGroupStoryboardMutation", () => {
  it("asks for a group storyboard", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useSuggestGroupStoryboardMutation(), { wrapper });
    const req = { productKodes: ["D-01", "D-02"], theme: "promo", sceneCount: 3 };
    await act(async () => {
      await result.current.mutateAsync(req);
    });
    expect(vi.mocked(suggestGroupStoryboard).mock.calls[0][0]).toEqual(req);
  });
});

describe("useSuggestStoryboardMutation", () => {
  it("asks for a storyboard", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useSuggestStoryboardMutation(), { wrapper });
    const req = { productKode: "D-01", theme: "promo", sceneCount: 2 };
    await act(async () => {
      await result.current.mutateAsync(req);
    });
    expect(vi.mocked(suggestStoryboard).mock.calls[0][0]).toEqual(req);
  });
});

describe("useGenerateCalendarMutation", () => {
  it("builds the calendar and refreshes the post list", async () => {
    const { qc, wrapper } = setup();
    const spy = vi.spyOn(qc, "invalidateQueries");
    const { result } = renderHook(() => useGenerateCalendarMutation(), { wrapper });
    const onProgress = vi.fn();
    await act(async () => {
      await result.current.mutateAsync({ month: "2027-02", postsPerWeek: 1, onProgress });
    });
    expect(vi.mocked(generateCalendar).mock.calls[0][0]).toMatchObject({
      month: "2027-02",
      postsPerWeek: 1,
    });
    expect(onProgress).toHaveBeenCalledWith({ done: 1, total: 1 });
    expect(spy).toHaveBeenCalledWith({ queryKey: contentKeys.all });
  });
});

describe("video mutations", () => {
  it("start and check call the api", async () => {
    const { wrapper } = setup();
    const startHook = renderHook(() => useStartVideoMutation(), { wrapper });
    const checkHook = renderHook(() => useCheckVideoMutation(), { wrapper });
    await act(async () => {
      await startHook.result.current.mutateAsync({ sourceImageUrls: ["a"], prompt: "p" } as never);
      await checkHook.result.current.mutateAsync({ clipJobs: [], mergeRequestId: null });
    });
    expect(startVideo).toHaveBeenCalled();
    expect(checkVideo).toHaveBeenCalled();
  });
});

describe("Instagram queries", () => {
  it("reads the status", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useInstagramStatusQuery(), { wrapper });
    await waitFor(() => expect(result.current.data?.configured).toBe(true));
  });

  it("refreshes the posts after a publish, but not while a reel is still processing", async () => {
    const { qc, wrapper } = setup();
    const spy = vi.spyOn(qc, "invalidateQueries");
    const pub = renderHook(() => usePublishToInstagramMutation(), { wrapper });
    await act(async () => {
      await pub.result.current.mutateAsync("p1");
    });
    expect(vi.mocked(publishToInstagram).mock.calls[0][0]).toBe("p1");
    expect(spy).toHaveBeenCalledTimes(1);
    const chk = renderHook(() => useCheckInstagramPublishMutation(), { wrapper });
    await act(async () => {
      await chk.result.current.mutateAsync({ postId: "p1", containerId: "c1" });
    });
    expect(checkInstagramPublish).toHaveBeenCalled();
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
