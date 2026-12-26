import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { fetchPasarHistorySales } from "./api";

const invoke = supabase.functions.invoke;
const ok = (data) => vi.mocked(invoke).mockResolvedValue({ data: { data }, error: null });
const fail = (message) =>
  vi.mocked(invoke).mockResolvedValue({ data: null, error: new Error(message) });

beforeEach(() => vi.clearAllMocks());

describe("fetchPasarHistorySales", () => {
  it("reads the market history for the range", async () => {
    ok([{ id: "s1" }]);
    expect(await fetchPasarHistorySales("2026-09-27", "2026-12-26")).toEqual([{ id: "s1" }]);
    expect(invoke).toHaveBeenCalledWith("pos-laporan", {
      body: { action: "pasar-history", input: { since: "2026-09-27", today: "2026-12-26" } },
    });
  });

  it("shows no history instead of crashing when the call fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fail("offline");
    expect(await fetchPasarHistorySales("2026-09-27", "2026-12-26")).toBeNull();
  });
});
