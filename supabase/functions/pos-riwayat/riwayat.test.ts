import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import { listHistory } from "./riwayat.ts";

function withLimit(fake: ReturnType<typeof fakeDb>) {
  const from = fake.raw.from.bind(fake.raw);
  fake.raw.from = (table: string) => {
    const chain = from(table) as Record<string, unknown>;
    const entry = fake.calls[fake.calls.length - 1];
    chain.limit = (...args: unknown[]) => {
      entry?.ops.push(["limit", args]);
      return chain;
    };
    return chain;
  };
  return fake;
}

describe("listHistory", () => {
  it("reads the newest 300 changes of every kind", async () => {
    const fake = withLimit(fakeDb([{ data: [{ id: "h1" }] }]));
    expect(await listHistory(fake.db, { category: "semua" })).toEqual([{ id: "h1" }]);
    const call = fake.calls[0];
    expect(call?.table).toBe("product_history");
    expect(opArgs(call, "order")).toEqual([["changed_at", { ascending: false }]]);
    expect(opArgs(call, "limit")).toEqual([[300]]);
    expect(opArgs(call, "in")).toEqual([]);
  });

  it("filters by dates and by the stock kinds", async () => {
    const fake = withLimit(fakeDb([{ data: [] }]));
    await listHistory(fake.db, { dateFrom: "2026-12-01", dateTo: "2026-12-26", category: "stok" });
    const call = fake.calls[0];
    expect(opArgs(call, "gte")).toEqual([["changed_at", "2026-12-01T00:00:00.000Z"]]);
    expect(opArgs(call, "lte")).toEqual([["changed_at", "2026-12-26T23:59:59.999Z"]]);
    expect(opArgs(call, "in")).toEqual([["category", ["stok", "transfer"]]]);
  });

  it("refuses a bad date and passes a database error on", async () => {
    const fake = withLimit(fakeDb([{ error: { message: "db error" } }]));
    await expect(listHistory(fake.db, { dateFrom: "kemarin" })).rejects.toThrow(
      "Tanggal tidak valid.",
    );
    await expect(listHistory(fake.db, {})).rejects.toEqual({ message: "db error" });
  });
});
