import { beforeEach, describe, expect, it, vi } from "vitest";

const results = {};
vi.mock("@deera/shared/lib/supabase", () => {
  const from = vi.fn((table) => {
    const chain = {};
    for (const m of ["select", "order", "limit", "eq"]) chain[m] = vi.fn().mockReturnValue(chain);
    chain.then = (resolve) => resolve(results[table]);
    from.chains[table] = chain;
    return chain;
  });
  from.chains = {};
  return { supabase: { from } };
});

import { supabase } from "@deera/shared/lib/supabase";
import { fetchDashboardData } from "./api";

const ok = (data, count = null) => ({ data, error: null, count });

beforeEach(() => {
  results.ai_generation_sets = ok([
    {
      id: "s1",
      product_kode: "D-01",
      sampel_nomor: null,
      status: "completed",
      total_cost: 1000,
      video_cost: null,
      video_status: null,
      created_at: "2026-12-01T00:00:00Z",
    },
  ]);
  results.content_posts = ok([
    { id: "p1", product_kode: "D-01", status: "draft", created_at: "2026-12-01T00:00:00Z" },
  ]);
  results.ai_cost_log = ok([
    { feature: "text_gen_caption", cost_usd: "0.01", created_at: "2026-12-01T00:00:00Z" },
  ]);
  results.ai_models = ok(null, 3);
});

describe("fetchDashboardData", () => {
  it("reads the four sources and parses them", async () => {
    const res = await fetchDashboardData();
    expect(res.sets).toHaveLength(1);
    expect(res.posts).toHaveLength(1);
    expect(res.costLogs[0].cost_usd).toBe(0.01);
    expect(res.activeModels).toBe(3);
    expect(supabase.from.chains.ai_models.eq).toHaveBeenCalledWith("is_active", true);
    expect(supabase.from.chains.ai_generation_sets.limit).toHaveBeenCalledWith(500);
  });

  it("treats missing data as empty", async () => {
    results.content_posts = ok(null);
    results.ai_models = ok(null, null);
    const res = await fetchDashboardData();
    expect(res.posts).toEqual([]);
    expect(res.activeModels).toBe(0);
  });

  it("throws when any source fails", async () => {
    results.ai_cost_log = { data: null, error: new Error("rls"), count: null };
    await expect(fetchDashboardData()).rejects.toThrow("rls");
  });
});
