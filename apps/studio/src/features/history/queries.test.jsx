import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({
  fetchGenerationSets: vi.fn(async () => ({ sets: [{ id: "s1" }], total: 1 })),
}));

import { fetchGenerationSets } from "./api";
import { historyKeys, useGenerationSetsQuery } from "./queries";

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
