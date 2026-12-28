import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeEdgeFunction = vi.fn();
vi.mock("../../lib/edgeFunction", () => ({ invokeEdgeFunction }));

const { useSearchRecordsQuery } = await import("./queries");

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
const ANSWER = { records: [], failed: [], isGuess: false };

beforeEach(() => {
  client = new QueryClient();
  invokeEdgeFunction.mockReset();
});

describe("useSearchRecordsQuery", () => {
  it("asks the server from two letters", async () => {
    invokeEdgeFunction.mockResolvedValue(ANSWER);
    renderHook(() => useSearchRecordsQuery("admin", "a", []), { wrapper });
    expect(invokeEdgeFunction).not.toHaveBeenCalled();
    const { result } = renderHook(() => useSearchRecordsQuery("admin", "ab", ["D-1"]), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual(ANSWER));
  });

  it("fails at once instead of trying again and again", async () => {
    invokeEdgeFunction.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useSearchRecordsQuery("pos", "siti", []), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(invokeEdgeFunction).toHaveBeenCalledTimes(1);
  });
});
