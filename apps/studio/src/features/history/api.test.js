import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => {
  const chain = {};
  for (const m of ["select", "order", "or", "range"]) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  chain.then = (resolve) => resolve({ data: null, error: null, count: null });
  return { supabase: { from: vi.fn().mockReturnValue(chain), _chain: chain } };
});

import { supabase } from "@deera/shared/lib/supabase";
import { fetchGenerationSets } from "./api";

const chain = supabase._chain;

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

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchGenerationSets", () => {
  it("reads one page newest first with the total count", async () => {
    chain.then = (resolve) => resolve({ data: [row], error: null, count: 23 });
    const res = await fetchGenerationSets({ search: "", page: 2 });
    expect(supabase.from).toHaveBeenCalledWith("ai_generation_sets");
    expect(chain.select).toHaveBeenCalledWith(expect.stringContaining("ai_generations("), {
      count: "exact",
    });
    expect(chain.select.mock.calls[0][0]).toContain("lineup_color_refs, lineup_color_order");
    expect(chain.order).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(chain.range).toHaveBeenCalledWith(20, 29);
    expect(chain.or).not.toHaveBeenCalled();
    expect(res).toEqual({ sets: [row], total: 23 });
  });

  it("searches both product kode and sampel nomor", async () => {
    chain.then = (resolve) => resolve({ data: [], error: null, count: 0 });
    await fetchGenerationSets({ search: " d-01, ", page: 0 });
    expect(chain.or).toHaveBeenCalledWith("product_kode.ilike.%d-01%,sampel_nomor.ilike.%d-01%");
  });

  it("returns an empty page when data is null", async () => {
    chain.then = (resolve) => resolve({ data: null, error: null, count: null });
    expect(await fetchGenerationSets({ search: "", page: 0 })).toEqual({ sets: [], total: 0 });
  });

  it("throws on error", async () => {
    chain.then = (resolve) => resolve({ data: null, error: new Error("fail"), count: null });
    await expect(fetchGenerationSets({ search: "", page: 0 })).rejects.toThrow("fail");
  });

  it("rejects rows with an unknown status", async () => {
    chain.then = (resolve) =>
      resolve({ data: [{ ...row, status: "aneh" }], error: null, count: 1 });
    await expect(fetchGenerationSets({ search: "", page: 0 })).rejects.toThrow();
  });
});
