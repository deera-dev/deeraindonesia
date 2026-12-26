import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import { stokByLocation, VALID_LOCATIONS } from "./stok.ts";

describe("stokByLocation", () => {
  it("knows the ngorder location", () => {
    expect(VALID_LOCATIONS).toContain("ngorder");
  });

  it("reads rows with stock at the location, ngorder column included", async () => {
    const rows = [{ id: "1", kode: "D-07-OSK", ngorder: 2 }];
    const { db, calls } = fakeDb([{ data: rows, error: null }]);
    await expect(stokByLocation(db, { location: "ngorder" })).resolves.toEqual(rows);
    expect(calls[0]?.table).toBe("stok_warna");
    expect(opArgs(calls[0], "select")[0]?.[0]).toContain("ngorder");
    expect(opArgs(calls[0], "gt")[0]).toEqual(["ngorder", 0]);
    expect(opArgs(calls[0], "order").map((a) => a[0])).toEqual(["kode", "size"]);
  });

  it("refuses an unknown location before touching the table", async () => {
    const { db, calls } = fakeDb([]);
    await expect(stokByLocation(db, { location: "id; drop" })).rejects.toThrow("Lokasi");
    await expect(stokByLocation(db, null)).rejects.toThrow("Lokasi");
    expect(calls).toHaveLength(0);
  });

  it("returns an empty list when there is no data and passes errors on", async () => {
    const empty = fakeDb([{ data: null, error: null }]);
    await expect(stokByLocation(empty.db, { location: "gudang" })).resolves.toEqual([]);
    const failed = fakeDb([{ data: null, error: new Error("boom") }]);
    await expect(stokByLocation(failed.db, { location: "gudang" })).rejects.toThrow("boom");
  });
});
