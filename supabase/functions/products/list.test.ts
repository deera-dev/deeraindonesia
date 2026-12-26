import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import { listProducts } from "./list.ts";

describe("listProducts", () => {
  it("reads all products, newest first then by name", async () => {
    const rows = [{ kode: "D-07-OSK" }];
    const { db, calls } = fakeDb([{ data: rows }]);
    await expect(listProducts(db)).resolves.toEqual(rows);
    expect(calls[0]?.table).toBe("products");
    expect(opArgs(calls[0], "order")).toEqual([
      ["created_at", { ascending: false }],
      ["nama", { ascending: true }],
    ]);
  });

  it("handles no rows and passes errors on", async () => {
    await expect(listProducts(fakeDb([{ data: null }]).db)).resolves.toEqual([]);
    await expect(listProducts(fakeDb([{ error: new Error("x") }]).db)).rejects.toThrow("x");
  });
});
