import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { fetchBepSources, fetchPasarHistorySales, upsertBiayaPasar } from "./api";

const invoke = supabase.functions.invoke;
const ok = (data) => vi.mocked(invoke).mockResolvedValue({ data: { data }, error: null });
const fail = (message) =>
  vi.mocked(invoke).mockResolvedValue({ data: null, error: new Error(message) });

beforeEach(() => vi.clearAllMocks());

describe("fetchBepSources", () => {
  it("asks pos-laporan and returns the five sources in the old order", async () => {
    ok({
      biaya: { data: [1], error: null },
      sales: { data: [2], error: null },
      hpp: { data: [3], error: null },
      pembelian: { data: null, error: "rls" },
      pinjam: { data: [5], error: null },
    });
    const res = await fetchBepSources();
    expect(invoke).toHaveBeenCalledWith("pos-laporan", { body: { action: "bep-sources" } });
    expect(res.map((r) => r.data)).toEqual([[1], [2], [3], null, [5]]);
    expect(res[3].error).toBe("rls");
  });

  it("passes a failed call on", async () => {
    fail("Failed to fetch");
    await expect(fetchBepSources()).rejects.toThrow("Failed to fetch");
  });
});

describe("upsertBiayaPasar", () => {
  const payload = { lokasi: "cideng", transport_per_trip: 1, sewa_lapak_per_tahun: 2 };

  it("saves through pos-laporan", async () => {
    ok({ ok: true });
    await upsertBiayaPasar(payload);
    expect(invoke).toHaveBeenCalledWith("pos-laporan", {
      body: { action: "save-biaya-pasar", input: payload },
    });
  });

  it("passes the server error on", async () => {
    fail("gagal");
    await expect(upsertBiayaPasar(payload)).rejects.toThrow("gagal");
  });
});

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
