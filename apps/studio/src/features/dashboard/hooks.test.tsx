import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./queries", () => ({
  useDashboardQuery: vi.fn(() => ({
    data: {
      sets: [],
      posts: [],
      costLogs: [{ feature: "text_gen_caption", cost_usd: 1, created_at: "2026-12-05T00:00:00Z" }],
      generations: [],
      activeModels: 2,
    },
    dataUpdatedAt: new Date(2026, 11, 12).getTime(),
    isLoading: false,
    error: null,
  })),
  useFalAccountQuery: vi.fn(() => ({ data: undefined, isLoading: true, error: null })),
}));

import { useDashboard, useFalAccount } from "./hooks";
import { useDashboardQuery } from "./queries";

describe("useDashboard", () => {
  it("computes stats from the loaded data", () => {
    const { result } = renderHook(() => useDashboard());
    expect(result.current.stats!.costThisMonth).toBe(17900);
    expect(result.current.stats!.activeModels).toBe(2);
  });

  it("returns null stats while loading", () => {
    vi.mocked(useDashboardQuery).mockReturnValueOnce({
      data: undefined,
      dataUpdatedAt: 0,
      isLoading: true,
      error: null,
    } as never);
    const { result } = renderHook(() => useDashboard());
    expect(result.current.stats).toBeNull();
    expect(result.current.loading).toBe(true);
  });

  it("exposes the fal.ai account", () => {
    const { result } = renderHook(() => useFalAccount());
    expect(result.current).toEqual({ account: null, loading: true, error: null });
  });
});
