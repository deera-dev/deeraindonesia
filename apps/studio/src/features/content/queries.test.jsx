import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({
  fetchContentPosts: vi.fn(async () => ({ posts: [], total: 0 })),
  updateContentPost: vi.fn(async () => {}),
  scheduleContentPost: vi.fn(async () => {}),
  deleteContentPost: vi.fn(async () => {}),
  generateCaption: vi.fn(async () => ({ caption: "Halo", hashtags: [] })),
}));

import { deleteContentPost, fetchContentPosts, generateCaption } from "./api";
import {
  contentKeys,
  useContentPostsQuery,
  useDeleteContentPostMutation,
  useGenerateCaptionMutation,
} from "./queries";

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { qc, wrapper };
}

describe("content queries", () => {
  it("fetches the requested page", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useContentPostsQuery("D", 1), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchContentPosts).toHaveBeenCalledWith({ search: "D", page: 1 });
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
    await act(() => result.current.mutateAsync(req));
    expect(generateCaption).toHaveBeenCalledWith(req, expect.anything());
    expect(spy).not.toHaveBeenCalled();
  });
});
