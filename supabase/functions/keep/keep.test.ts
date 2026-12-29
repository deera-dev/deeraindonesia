import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import { activeKeepItems } from "./keep.ts";

describe("activeKeepItems", () => {
  it("flattens the items of active keep orders", async () => {
    const { db, calls } = fakeDb([
      { data: [{ items: [{ kode: "A", qty: 1 }] }, { items: null }, { items: [{ kode: "B" }] }] },
    ]);
    await expect(activeKeepItems(db)).resolves.toEqual([{ kode: "A", qty: 1 }, { kode: "B" }]);
    expect(calls[0]?.table).toBe("keep_orders");
    expect(opArgs(calls[0], "eq")[0]).toEqual(["status", "aktif"]);
  });

  it("handles no rows and passes errors on", async () => {
    await expect(activeKeepItems(fakeDb([{ data: null }]).db)).resolves.toEqual([]);
    await expect(activeKeepItems(fakeDb([{ error: new Error("x") }]).db)).rejects.toThrow("x");
  });
});
