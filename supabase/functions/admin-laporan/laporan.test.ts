import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  bepSaveBiaya,
  bepSources,
  historyByKode,
  historyDelete,
  historyList,
  keuanganSales,
  notifList,
  notifRead,
  visitStats,
} from "./laporan.ts";

describe("riwayat perubahan", () => {
  it("filters by category and date range", async () => {
    const { db, calls } = fakeDb([{ data: [{ id: "h1" }] }]);
    expect(
      await historyList(db, { category: "stok", dateFrom: "2026-12-01", dateTo: "2026-12-26" }),
    ).toEqual([{ id: "h1" }]);
    expect(opArgs(calls[0], "eq")).toEqual([["category", "stok"]]);
    expect(opArgs(calls[0], "gte")).toEqual([["changed_at", "2026-12-01T00:00:00"]]);
    expect(opArgs(calls[0], "limit")).toEqual([[500]]);
  });

  it("skips the category filter for all", async () => {
    const { db, calls } = fakeDb([{ data: [] }]);
    await historyList(db, { category: "all" });
    expect(opArgs(calls[0], "eq")).toEqual([]);
  });

  it("returns nothing without a kode", async () => {
    const { db, calls } = fakeDb([]);
    expect(await historyByKode(db, {})).toEqual([]);
    expect(calls).toEqual([]);
  });

  it("deletes one entry", async () => {
    const { db, calls } = fakeDb([{}]);
    await historyDelete(db, { id: "h1" });
    expect(opArgs(calls[0], "eq")).toEqual([["id", "h1"]]);
    await expect(historyDelete(db, {})).rejects.toThrow("Riwayat tidak ditemukan");
  });
});

describe("notifikasi dan pengunjung", () => {
  it("lists my notifications with a default limit", async () => {
    const { db, raw } = fakeDb([{ data: [{ id: "n1" }] }]);
    expect(await notifList(db, {})).toEqual([{ id: "n1" }]);
    expect(raw.rpc).toHaveBeenCalledWith("get_my_notifications", { p_limit: 100 });
  });

  it("throws the rpc error on mark read", async () => {
    const { db } = fakeDb([{ error: { message: "ditolak" } }]);
    await expect(notifRead(db, { id: "n1" })).rejects.toEqual({ message: "ditolak" });
  });

  it("reads visit stats for the period", async () => {
    const { db, raw } = fakeDb([{ data: { total: 3 } }]);
    expect(await visitStats(db, { start: "a", end: "b" })).toEqual({ total: 3 });
    expect(raw.rpc).toHaveBeenCalledWith("get_visit_stats", { p_start: "a", p_end: "b" });
  });
});

describe("laporan BEP dan keuangan", () => {
  it("collects BEP sources and keeps going when utang fails", async () => {
    const { db, calls } = fakeDb([
      { data: [{ lokasi: "cideng" }] },
      { data: [{ date: "2026-12-01" }] },
      { data: [{ total_hpp: 50000 }, { total_hpp: null }] },
      { data: [{ total_harga: 10 }] },
      { error: { message: "x" } },
    ]);
    expect(await bepSources(db)).toEqual({
      biayaRows: [{ lokasi: "cideng" }],
      salesRows: [{ date: "2026-12-01" }],
      hppTotals: [50000, 0],
      utangRows: [{ total_harga: 10 }],
    });
    expect(opArgs(calls[1], "select")).toEqual([["date, location, type, discount, items"]]);
    expect(opArgs(calls[1], "range")).toEqual([[0, 999]]);
  });

  it("reads every sales page for BEP", async () => {
    const page1 = Array.from({ length: 1000 }, () => ({ date: "2026-12-01" }));
    const { db } = fakeDb([
      { data: [] },
      { data: page1 },
      { data: [] },
      { data: [] },
      { data: [] },
      { data: [{ date: "2026-12-02" }] },
    ]);
    const out = await bepSources(db);
    expect(out.salesRows).toHaveLength(1001);
  });

  it("upserts biaya pasar per lokasi", async () => {
    const { db, calls } = fakeDb([{}, {}]);
    await bepSaveBiaya(db, {
      payloads: [
        { lokasi: "cideng", transport_per_trip: 50000, sewa_lapak_per_tahun: 0, updated_at: "t" },
        { lokasi: "tegalgubug", transport_per_trip: 0, sewa_lapak_per_tahun: 1, updated_at: "t" },
      ],
    });
    expect(opArgs(calls[0], "upsert")[0]).toEqual([
      { lokasi: "cideng", transport_per_trip: 50000, sewa_lapak_per_tahun: 0, updated_at: "t" },
      { onConflict: "lokasi" },
    ]);
    expect(calls).toHaveLength(2);
  });

  it("reads sales for the period page by page", async () => {
    const { db, calls } = fakeDb([{ data: [{ id: "s1" }] }]);
    expect(await keuanganSales(db, { from: "2026-12-01", to: "2026-12-31" })).toEqual([
      { id: "s1" },
    ]);
    expect(opArgs(calls[0], "range")).toEqual([[0, 999]]);
    await expect(keuanganSales(db, { from: "2026-12-01" })).rejects.toThrow("Periode");
  });
});
