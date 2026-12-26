import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { fetchProductHistory } from "./api";

const invoke = supabase.functions.invoke;

beforeEach(() => vi.clearAllMocks());

describe("fetchProductHistory", () => {
  it("asks pos-riwayat with the dates and kind", async () => {
    vi.mocked(invoke).mockResolvedValue({ data: { data: [{ id: "h1" }] }, error: null });
    const filter = { dateFrom: "2026-12-01", dateTo: null, category: "produk" };
    expect(await fetchProductHistory(filter as never)).toEqual([{ id: "h1" }]);
    expect(invoke).toHaveBeenCalledWith("pos-riwayat", { body: { action: "list", input: filter } });
  });

  it("passes the server error on", async () => {
    vi.mocked(invoke).mockResolvedValue({ data: { error: "db error" }, error: null });
    await expect(
      fetchProductHistory({ dateFrom: null, dateTo: null, category: "semua" }),
    ).rejects.toThrow("db error");
  });
});
