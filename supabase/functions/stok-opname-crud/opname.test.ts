import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  allStokWarna,
  bukuPotongan,
  checkSemua,
  countedList,
  countedMark,
  countedReset,
  cycleKategori,
  jahitDikerjakan,
  markCycleChecked,
  planOverflow,
} from "./opname.ts";

describe("reads", () => {
  it("reads all stok_warna page by page and stays empty on error", async () => {
    const ok = fakeDb([{ data: [{ id: 1 }] }]);
    expect(await allStokWarna(ok.db)).toEqual([{ id: 1 }]);
    expect(opArgs(ok.calls[0], "range")).toEqual([[0, 999]]);
    const bad = fakeDb([{ error: { message: "x" } }]);
    expect(await allStokWarna(bad.db)).toEqual([]);
  });

  it("returns rows or throws for simple table reads", async () => {
    const { db } = fakeDb([{ data: null }, { error: { message: "x" } }]);
    expect(await jahitDikerjakan(db)).toEqual([]);
    await expect(countedList(db)).rejects.toEqual({ message: "x" });
  });

  it("calls the RPCs with defaults", async () => {
    const { db, raw } = fakeDb([{ data: null }, { data: null }]);
    expect(await cycleKategori(db, {})).toEqual({});
    expect(raw.rpc).toHaveBeenCalledWith("get_cycle_count_kategori", { p_days: 90 });
    expect(await bukuPotongan(db)).toEqual({ rows: {}, sizes: {}, kodes: {} });
  });
});

describe("markCycleChecked", () => {
  it("upserts kode + location pairs", async () => {
    const { db, calls } = fakeDb([{}]);
    expect(await markCycleChecked(db, { pairs: [{ kode: "A", location: "gudang" }] })).toEqual({
      ok: true,
    });
    const [rows, opts] = opArgs(calls[0], "upsert")[0]!;
    expect(rows).toEqual([expect.objectContaining({ kode: "A", location: "gudang" })]);
    expect(opts).toEqual({ onConflict: "kode,location" });
  });

  it("skips empty input and does not fail on a write error", async () => {
    const empty = fakeDb([]);
    expect(await markCycleChecked(empty.db, { pairs: [] })).toEqual({ ok: true });
    expect(empty.calls).toEqual([]);
    const bad = fakeDb([{ error: { message: "x" } }]);
    expect(await markCycleChecked(bad.db, { pairs: [{ kode: "A", location: "x" }] })).toEqual({
      ok: false,
    });
  });
});

describe("plan and check", () => {
  it("skips the RPC without changes", async () => {
    const { db, raw } = fakeDb([]);
    expect(await planOverflow(db, { kode: "A", loc: "gudang", changes: [] })).toEqual({
      overflow: false,
      sizes: [],
    });
    expect(await checkSemua(db, { kode: "A", rows: [] })).toEqual({ over: [] });
    expect(raw.rpc).not.toHaveBeenCalled();
  });

  it("passes the arguments on", async () => {
    const { db, raw } = fakeDb([{ data: { overflow: true, sizes: ["Midi"] } }, { data: null }]);
    const changes = [{ size: "Midi", warna: "_", qty: 3 }];
    expect(await planOverflow(db, { kode: "A", loc: "gudang", changes })).toEqual({
      overflow: true,
      sizes: ["Midi"],
    });
    expect(raw.rpc).toHaveBeenCalledWith("plan_opname_overflow", {
      p_kode: "A",
      p_loc: "gudang",
      p_changes: changes,
    });
    expect(await checkSemua(db, { kode: "A", rows: [1] })).toEqual({ over: [] });
    expect(raw.rpc).toHaveBeenCalledWith("check_stok_semua", { p_kode: "A", p_rows: [1] });
  });
});

describe("counted", () => {
  it("marks a product with the caller's identity, not the client's", async () => {
    const { db, calls } = fakeDb([{}], {
      email: "budi@deera.id",
      user_metadata: {},
    });
    await countedMark(db, {
      location: "gudang",
      kode: "A",
      selisih: -2,
      email: "palsu@x.com",
      name: "PALSU",
    });
    const [row, opts] = opArgs(calls[0], "upsert")[0]!;
    expect(row).toMatchObject({
      location: "gudang",
      kode: "A",
      selisih: -2,
      checked_by_email: "budi@deera.id",
      checked_by_name: "BUDI",
    });
    expect(opts).toEqual({ onConflict: "location,kode" });
  });

  it("rejects an unknown location", async () => {
    const { db } = fakeDb([]);
    await expect(countedMark(db, { location: "mars", kode: "A" })).rejects.toThrow(
      "Lokasi tidak valid.",
    );
    await expect(countedReset(db, { location: "mars" })).rejects.toThrow("Lokasi tidak valid.");
  });

  it("resets one location", async () => {
    const { db, calls } = fakeDb([{}]);
    expect(await countedReset(db, { location: "semua" })).toEqual({ ok: true });
    expect(opArgs(calls[0], "eq")).toEqual([["location", "semua"]]);
  });
});
