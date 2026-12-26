import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { fetchDashboardData, fetchFalAccount } from "./api";

let payload;

beforeEach(() => {
  vi.clearAllMocks();
  payload = {};
  payload.sets = [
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
  ];
  payload.posts = [
    { id: "p1", product_kode: "D-01", status: "draft", created_at: "2026-12-01T00:00:00Z" },
  ];
  payload.costLogs = [
    { feature: "text_gen_caption", cost_usd: "0.01", created_at: "2026-12-01T00:00:00Z" },
  ];
  payload.generations = [{ cost: 2700, video_cost: null, created_at: "2026-12-02T00:00:00Z" }];
  payload.activeModels = 3;
});

function respond() {
  vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
    data: { data: payload },
    error: null,
  });
}

const NOW = new Date(2026, 11, 12, 10);
const MONTH_START = new Date(2026, 11, 1).toISOString();

describe("fetchDashboardData", () => {
  it("asks the server for this month and parses the result", async () => {
    respond();
    const res = await fetchDashboardData(NOW);
    expect(res.sets).toHaveLength(1);
    expect(res.posts).toHaveLength(1);
    expect(res.costLogs[0].cost_usd).toBe(0.01);
    expect(res.generations).toEqual([
      { cost: 2700, video_cost: null, created_at: "2026-12-02T00:00:00Z" },
    ]);
    expect(res.activeModels).toBe(3);
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-data", {
      body: { action: "dashboard", input: { since: MONTH_START, limit: 500 } },
    });
  });

  it("rejects a malformed result", async () => {
    payload.activeModels = null;
    respond();
    await expect(fetchDashboardData(NOW)).rejects.toThrow("Ringkasan dashboard gagal dimuat");
  });

  it("shows the server's message on error", async () => {
    const context = new Response(JSON.stringify({ error: "rls" }), { status: 400 });
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({ data: null, error: { context } });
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
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { data: account },
      error: null,
    });
    await expect(fetchFalAccount()).resolves.toEqual(account);
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-fal-account", {
      body: { action: "summary", input: {} },
    });
  });

  it("shows the server's message or a plain fallback", async () => {
    const context = new Response(JSON.stringify({ error: "Kunci billing fal.ai belum dipasang." }));
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({ data: null, error: { context } });
    await expect(fetchFalAccount()).rejects.toThrow("Kunci billing fal.ai belum dipasang.");
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: null,
      error: new Error("net"),
    });
    await expect(fetchFalAccount()).rejects.toThrow("Sisa kredit fal.ai belum bisa dibaca.");
  });
});
