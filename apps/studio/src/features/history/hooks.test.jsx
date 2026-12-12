import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./queries", () => ({
  useGenerationSetsQuery: vi.fn(() => ({
    data: { sets: [{ id: "s1" }], total: 11 },
    isLoading: false,
    isFetching: true,
    error: null,
  })),
}));

import { useGenerationSets } from "./hooks";
import { useGenerationSetsQuery } from "./queries";

describe("useGenerationSets", () => {
  it("passes search and page through and unwraps the page", () => {
    const { result } = renderHook(() => useGenerationSets("D-01", 1));
    expect(useGenerationSetsQuery).toHaveBeenCalledWith("D-01", 1);
    expect(result.current.sets).toHaveLength(1);
    expect(result.current.total).toBe(11);
    expect(result.current.fetching).toBe(true);
  });

  it("defaults to an empty page while loading", () => {
    useGenerationSetsQuery.mockReturnValueOnce({
      data: undefined,
      isLoading: true,
      isFetching: true,
      error: null,
    });
    const { result } = renderHook(() => useGenerationSets("", 0));
    expect(result.current.sets).toEqual([]);
    expect(result.current.total).toBe(0);
    expect(result.current.loading).toBe(true);
  });
});
