import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const useSearchRecordsQuery = vi.fn();
const searchLocal = vi.fn();
const shell = { sync: { isOnline: true } };
vi.mock("@deera/shared/features/search/queries", () => ({ useSearchRecordsQuery }));
vi.mock("../../shared/posShell", () => ({ usePosShell: () => shell }));
vi.mock("../keep", () => ({
  useKeepOrdersQuery: () => ({
    data: [
      {
        id: "k1",
        buyer_name: "Siti",
        buyer_hp: null,
        date: "2026-12-20",
        items: [{ kode: "D-007" }],
        status: "aktif",
      },
    ],
  }),
}));
vi.mock("./api", () => ({
  EMPTY_FOUND: { products: [], kodes: [], customers: [], sales: [] },
  searchLocal,
}));

const { usePosSearchResults } = await import("./hooks");

const localSale = {
  id: 1,
  supabase_id: "s1",
  buyer_name: "Siti",
  date: "2026-12-08",
  location: "cideng",
  items: [],
};
const FOUND = { products: [], kodes: ["D-007"], customers: [], sales: [localSale] };
const older = {
  kind: "sale",
  id: "s0",
  title: "Siti",
  detail: null,
  status: null,
  date: "2025-01-01",
};
const again = { ...older, id: "s1", date: "2026-12-08" };

beforeEach(() => {
  shell.sync.isOnline = true;
  searchLocal.mockResolvedValue(FOUND);
  useSearchRecordsQuery.mockReset().mockReturnValue({
    data: { records: [again, older], failed: [], isGuess: false },
    isFetching: false,
    isError: false,
  });
});

const keysOf = (results: ReturnType<typeof usePosSearchResults>, key: string) =>
  results.groups.find((g) => g.key === key)!.items.map((i) => i.key);

describe("usePosSearchResults", () => {
  it("joins the sales on this phone with older ones, each once", async () => {
    const { result } = renderHook(() => usePosSearchResults("siti", "siti"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(keysOf(result.current, "sales")).toEqual(["sale-s1", "sale-s0"]);
    expect(keysOf(result.current, "keeps")).toEqual(["keep-k1"]);
    expect(useSearchRecordsQuery).toHaveBeenLastCalledWith("pos", "siti", ["D-007"]);
  });

  it("asks the server only once the typing has settled", async () => {
    const { result } = renderHook(() => usePosSearchResults("siti", "sit"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(useSearchRecordsQuery.mock.calls.every(([, query]) => query === "")).toBe(true);
  });

  it("works without internet and says what it covers", async () => {
    shell.sync.isOnline = false;
    const { result } = renderHook(() => usePosSearchResults("siti", "siti"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(keysOf(result.current, "sales")).toEqual(["sale-s1"]);
    expect(result.current.note).toMatch(/Tidak ada internet/);
    expect(result.current.failed).toBe(false);
    expect(useSearchRecordsQuery.mock.calls.every(([, query]) => query === "")).toBe(true);
  });

  it("shows nothing instead of breaking when the phone's data cannot be read", async () => {
    searchLocal.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => usePosSearchResults("d-1", "d-1"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(keysOf(result.current, "products")).toEqual([]);
  });
});
