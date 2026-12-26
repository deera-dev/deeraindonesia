import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = [];
let pages = [];

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: {
    from: vi.fn(() => {
      const c = {
        select: () => c,
        gte: (...a) => (calls.push(["gte", ...a] as never), c),
        lte: (...a) => (calls.push(["lte", ...a] as never), c),
        order: () => c,
        range: (...a) => (calls.push(["range", ...a] as never), Promise.resolve(pages.shift())),
      };
      return c;
    }),
  },
}));

import { fetchSalesRange } from "./api";

beforeEach(() => {
  calls.length = 0;
  pages = [];
});

describe("fetchSalesRange", () => {
  it("filter tanggal dan ambil halaman berikutnya kalau halaman penuh", async () => {
    pages = [
      { data: Array.from({ length: 1000 }, (_, i) => ({ id: String(i) })), error: null } as never,
      { data: [{ id: "last" }], error: null } as never,
    ];
    const rows = await fetchSalesRange("2026-07-01", "2026-07-31");
    expect(rows).toHaveLength(1001);
    expect(calls).toContainEqual(["gte", "date", "2026-07-01"]);
    expect(calls).toContainEqual(["lte", "date", "2026-07-31"]);
    expect(calls).toContainEqual(["range", 1000, 1999]);
  });

  it("lempar error dari Supabase", async () => {
    pages = [{ data: null, error: new Error("boom") } as never];
    await expect(fetchSalesRange("a", "b")).rejects.toThrow("boom");
  });
});
