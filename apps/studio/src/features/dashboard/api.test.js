import { beforeEach, describe, expect, it, vi } from "vitest";

const results = {};
vi.mock("@deera/shared/lib/supabase", () => {
  const from = vi.fn((table) => {
    const chain = {};
    for (const m of ["select", "order", "limit", "eq", "gte"]) {
      chain[m] = vi.fn().mockReturnValue(chain);
    }
    chain.then = (resolve) => resolve(results[table]);
    from.chains[table] = chain;
    return chain;
  });
  from.chains = {};
  return { supabase: { from, functions: { invoke: vi.fn() } } };
});

import { supabase } from "@deera/shared/lib/supabase";
import { fetchDashboardData, fetchFalAccount } from "./api";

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
  results.ai_generations = ok([
    { cost: 2700, video_cost: null, created_at: "2026-12-02T00:00:00Z" },
  ]);
  results.ai_models = ok(null, 3);
});

const NOW = new Date(2026, 11, 12, 10);
const MONTH_START = new Date(2026, 11, 1).toISOString();

describe("fetchDashboardData", () => {
  it("reads every source and parses them", async () => {
    const res = await fetchDashboardData(NOW);
    expect(res.sets).toHaveLength(1);
    expect(res.posts).toHaveLength(1);
    expect(res.costLogs[0].cost_usd).toBe(0.01);
    expect(res.generations).toEqual([
      { cost: 2700, video_cost: null, created_at: "2026-12-02T00:00:00Z" },
    ]);
    expect(res.activeModels).toBe(3);
    expect(supabase.from.chains.ai_generations.gte).toHaveBeenCalledWith("created_at", MONTH_START);
    expect(supabase.from.chains.ai_cost_log.gte).toHaveBeenCalledWith("created_at", MONTH_START);
    expect(supabase.from.chains.ai_models.eq).toHaveBeenCalledWith("is_active", true);
    expect(supabase.from.chains.ai_generation_sets.limit).toHaveBeenCalledWith(500);
  });

  it("treats missing data as empty", async () => {
    results.content_posts = ok(null);
    results.ai_models = ok(null, null);
    const res = await fetchDashboardData(NOW);
    expect(res.posts).toEqual([]);
    expect(res.activeModels).toBe(0);
  });

  it("throws when any source fails", async () => {
    results.ai_cost_log = { data: null, error: new Error("rls"), count: null };
    await expect(fetchDashboardData(NOW)).rejects.toThrow("rls");
  });
});

describe("fetchFalAccount", () => {
  it("reads the summary from the edge function", async () => {
    const account = {
      balanceUsd: 12.4,
      currency: "USD",
      monthCostUsd: 3.2,
      checkedAt: "2026-12-12T03:00:00Z",
    };
    supabase.functions.invoke.mockResolvedValueOnce({ data: { data: account }, error: null });
    await expect(fetchFalAccount()).resolves.toEqual(account);
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-fal-account", {
      body: { action: "summary", input: {} },
    });
  });

  it("shows the server's message or a plain fallback", async () => {
    const context = new Response(JSON.stringify({ error: "Kunci billing fal.ai belum dipasang." }));
    supabase.functions.invoke.mockResolvedValueOnce({ data: null, error: { context } });
    await expect(fetchFalAccount()).rejects.toThrow("Kunci billing fal.ai belum dipasang.");
    supabase.functions.invoke.mockResolvedValueOnce({ data: null, error: new Error("net") });
    await expect(fetchFalAccount()).rejects.toThrow("Sisa kredit fal.ai belum bisa dibaca.");
  });
});
