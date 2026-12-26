import { describe, expect, it, vi } from "vitest";
import { fetchAllRows } from "./fetchAllRows";

function tableOf(total: number) {
  return Array.from({ length: total }, (_, i) => ({ id: i }));
}

function fakeFetcher(rows: { id: number }[]) {
  return vi.fn(async (from: number, to: number) => ({
    data: rows.slice(from, to + 1),
    error: null,
  }));
}

describe("fetchAllRows", () => {
  it("reads every row of a table larger than one page", async () => {
    const rows = tableOf(2500);
    const fetcher = fakeFetcher(rows);
    const result = await fetchAllRows(fetcher);
    expect(result.error).toBeNull();
    expect(result.data).toHaveLength(2500);
    expect(result.data[2499]).toEqual({ id: 2499 });
    expect(fetcher.mock.calls).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it("asks one more page when the table is exactly a multiple of the page size", async () => {
    const fetcher = fakeFetcher(tableOf(2000));
    const result = await fetchAllRows(fetcher);
    expect(result.data).toHaveLength(2000);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("stops after one call for a small table", async () => {
    const fetcher = fakeFetcher(tableOf(3));
    expect((await fetchAllRows(fetcher)).data).toHaveLength(3);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("treats null data as an empty page", async () => {
    const result = await fetchAllRows(async () => ({ data: null, error: null }));
    expect(result).toEqual({ data: [], error: null });
  });

  it("returns the error and the rows read so far", async () => {
    const err = { code: "42P01" };
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ data: tableOf(10), error: null })
      .mockResolvedValueOnce({ data: null, error: err });
    const result = await fetchAllRows(fetcher, 10);
    expect(result.error).toBe(err);
    expect(result.data).toHaveLength(10);
  });

  it("uses a custom page size", async () => {
    const fetcher = fakeFetcher(tableOf(25));
    await fetchAllRows(fetcher, 10);
    expect(fetcher.mock.calls).toEqual([
      [0, 9],
      [10, 19],
      [20, 29],
    ]);
  });
});
