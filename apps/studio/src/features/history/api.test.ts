import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { fetchGenerationSet, fetchGenerationSets } from "./api";

const invoke = supabase.functions.invoke;

const row = {
  id: "s1",
  product_kode: "D-01-OSK",
  sampel_nomor: null,
  status: "completed",
  total_cost: 12000,
  video_cost: null,
  published_at: null,
  created_at: "2026-01-01T00:00:00Z",
  lineup_color_refs: [{ warna: "HITAM", image: "https://img/h.jpg" }],
  lineup_color_order: ["HITAM"],
  ai_generations: [],
};

function respond(data) {
  vi.mocked(invoke).mockResolvedValueOnce({ data: { data }, error: null });
}

beforeEach(() => vi.clearAllMocks());

describe("fetchGenerationSet", () => {
  it("reads one set by id", async () => {
    respond({ set: row });
    expect(await fetchGenerationSet("s1")).toEqual(row);
    expect(invoke).toHaveBeenCalledWith("studio-data", {
      body: { action: "generationSet", input: { id: "s1" } },
    });
  });

  it("returns null when the set is gone", async () => {
    respond({ set: null });
    expect(await fetchGenerationSet("x")).toBeNull();
  });
});

describe("fetchGenerationSets", () => {
  it("asks the server for one page with a cleaned search", async () => {
    respond({ sets: [row], total: 23 });
    const res = await fetchGenerationSets({ search: " d-01, ", page: 2 });
    expect(invoke).toHaveBeenCalledWith("studio-data", {
      body: { action: "generationSets", input: { search: "d-01", page: 2, pageSize: 10 } },
    });
    expect(res).toEqual({ sets: [row], total: 23 });
  });

  it("shows the server's message on error", async () => {
    const context = new Response(JSON.stringify({ error: "fail" }), { status: 400 });
    vi.mocked(invoke).mockResolvedValueOnce({ data: null, error: { context } });
    await expect(fetchGenerationSets({ search: "", page: 0 })).rejects.toThrow("fail");
  });

  it("rejects rows with an unknown status", async () => {
    respond({ sets: [{ ...row, status: "aneh" }], total: 1 });
    await expect(fetchGenerationSets({ search: "", page: 0 })).rejects.toThrow(
      "Riwayat generate gagal dimuat",
    );
  });
});
