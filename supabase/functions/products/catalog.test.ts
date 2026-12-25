import { describe, expect, it, vi } from "vitest";
import { CATALOG_RPCS, catalogRpc, listPublicProducts } from "./catalog.ts";

function fakeDb(result: { data?: unknown; error?: unknown }) {
  const ops: [string, unknown[]][] = [];
  const chain: Record<string, unknown> = {
    then: (resolve: (r: unknown) => unknown) => resolve(result),
  };
  for (const op of ["select", "order"]) {
    chain[op] = (...args: unknown[]) => {
      ops.push([op, args]);
      return chain;
    };
  }
  const db = {
    from: vi.fn(() => chain),
    rpc: vi.fn(() => Promise.resolve(result)),
  };
  return { db, ops };
}

describe("listPublicProducts", () => {
  it("reads the public view newest first, then by name", async () => {
    const { db, ops } = fakeDb({ data: [{ kode: "D-1" }] });
    expect(await listPublicProducts(db as never)).toEqual([{ kode: "D-1" }]);
    expect(db.from).toHaveBeenCalledWith("products_public");
    expect(ops).toEqual([
      ["select", ["*"]],
      ["order", ["created_at", { ascending: false }]],
      ["order", ["nama", { ascending: true }]],
    ]);
  });

  it("throws the database error", async () => {
    const { db } = fakeDb({ data: null, error: new Error("down") });
    await expect(listPublicProducts(db as never)).rejects.toThrow("down");
  });
});

describe("catalogRpc", () => {
  it("calls the named function and treats null as empty", async () => {
    const { db } = fakeDb({ data: null, error: null });
    expect(await catalogRpc(db as never, CATALOG_RPCS.soldOut)).toEqual([]);
    expect(db.rpc).toHaveBeenCalledWith("get_sold_out_kodes");
  });

  it("throws the database error", async () => {
    const { db } = fakeDb({ data: null, error: new Error("boom") });
    await expect(catalogRpc(db as never, CATALOG_RPCS.baru)).rejects.toThrow("boom");
  });
});
