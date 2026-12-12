import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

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
}));

import {
  useContentPosts,
  useCreateContentPost,
  useDeleteContentPost,
  useGenerateCaption,
  useProductSearch,
  useScheduleContentPost,
  useUpdateContentPost,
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
