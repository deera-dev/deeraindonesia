import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import { analytics, tagihanJatuhTempo } from "./analytics.ts";

describe("analytics", () => {
  it("passes only the known args to the view rpc", async () => {
    const { db, raw } = fakeDb([{ data: { markets: [1] } }]);
    const result = await analytics(db, {
      view: "markets",
      args: { p_from: "2026-12-01", p_to: "2026-12-26", p_location: "gudang", evil: 1 },
    });
    expect(result).toEqual({ markets: [1] });
    expect(raw.rpc).toHaveBeenCalledWith("analytics_markets", {
      p_from: "2026-12-01",
      p_to: "2026-12-26",
      p_kode: null,
    });
  });

  it("asks the daily market BEP view with the period only", async () => {
    const { db, raw } = fakeDb([{ data: { days: [], biaya: [] } }]);
    await analytics(db, {
      view: "bep_harian",
      args: { p_from: "2026-12-01", p_to: "2026-12-26", p_kode: "x" },
    });
    expect(raw.rpc).toHaveBeenCalledWith("analytics_bep_harian", {
      p_from: "2026-12-01",
      p_to: "2026-12-26",
    });
  });

  it("returns null when the rpc fails so the page keeps its defaults", async () => {
    const { db } = fakeDb([{ data: null, error: { message: "boom" } }]);
    expect(await analytics(db, { view: "overview", args: {} })).toBeNull();
  });

  it("rejects an unknown view", async () => {
    const { db, raw } = fakeDb([]);
    await expect(analytics(db, { view: "drop_table" })).rejects.toThrow("tidak dikenal");
    expect(raw.rpc).not.toHaveBeenCalled();
  });

  it("lists unpaid bahan bills due in the period", async () => {
    const { db, calls } = fakeDb([{ data: [{ id: "b1" }] }, { data: [{ id: "p1" }] }]);
    expect(await tagihanJatuhTempo(db, { fromDate: "2026-12-01", toDate: "2026-12-31" })).toEqual({
      beli: [{ id: "b1" }],
      pinjam: [{ id: "p1" }],
    });
    expect(calls.map((c) => c.table)).toEqual(["bahan_pembelian", "bahan_pinjam"]);
    expect(opArgs(calls[0], "eq")).toEqual([["status_bayar", "belum"]]);
    expect(opArgs(calls[0], "lte")).toEqual([["jatuh_tempo", "2026-12-31"]]);
  });
});
