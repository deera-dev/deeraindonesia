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
    expect(opArgs(calls[0], "order").map((a) => a[0])).toEqual(["kode", "size", "id"]);
  });

  it("reads past the 1000-row limit page by page", async () => {
    const page1 = Array.from({ length: 1000 }, (_, i) => ({ id: String(i), kode: "D-01-OSK" }));
    const page2 = [{ id: "1000", kode: "D-99-OSK" }];
    const { db, calls } = fakeDb([
      { data: page1, error: null },
      { data: page2, error: null },
    ]);
    const rows = await stokByLocation(db, { location: "gudang" });
    expect(rows).toHaveLength(1001);
    expect(rows.at(-1)?.kode).toBe("D-99-OSK");
    expect(opArgs(calls[0], "range")[0]).toEqual([0, 999]);
    expect(opArgs(calls[1], "range")[0]).toEqual([1000, 1999]);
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
