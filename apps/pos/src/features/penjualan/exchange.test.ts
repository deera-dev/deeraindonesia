import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { from: vi.fn(), rpc: vi.fn(), functions: { invoke: vi.fn() } },
}));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "kasir@test.com" } }),
  displayName: () => "Kasir",
}));

import { supabase } from "@deera/shared/lib/supabase";
import { db, type LocalSale } from "../../lib/db";
import { isSaleUnchanged, useCreateRetur } from "./index";

const items = [
  {
    kode: "D-01",
    size: "Midi",
    harga: 100000,
    warna: [
      { nama: "HITAM", qty: 2 },
      { nama: "MERAH", qty: 1 },
    ],
  },
  { kode: "D-02", size: "Midi", harga: 90000, qty: 1 },
];
const remote = {
  id: "sup-1",
  date: "2026-12-25",
  created_at: "2026-12-25T02:00:00.000Z",
  type: "sale" as const,
  location: "cideng" as const,
  buyer_name: "SITI",
  items,
  discount: 10000,
  total: 380000,
};

function mockQuery(then: (resolve: (value: unknown) => void) => void) {
  const query = { select: () => query, eq: () => query, then };
  vi.mocked(supabase.from).mockReturnValue(query as never);
}

function serverReturns(rows: unknown[]) {
  mockQuery((resolve) => resolve({ data: rows, error: null }));
}

function setOnline(value: boolean) {
  Object.defineProperty(navigator, "onLine", { value, writable: true, configurable: true });
}

async function addLocalSale() {
  const { id: supabaseId, ...sale } = remote;
  const id = await db.sales.add({ ...sale, supabase_id: supabaseId, status: "synced" });
  return (await db.sales.get(id)) as LocalSale & { id: number };
}

beforeEach(async () => {
  vi.clearAllMocks();
  setOnline(true);
  await db.sales.clear();
  serverReturns([remote]);
});
afterEach(() => vi.useRealTimers());

describe("isSaleUnchanged", () => {
  it("accepts a sale that is still the same", async () => {
    expect(await isSaleUnchanged(await addLocalSale())).toBe(true);
  });

  it("accepts a sale where only the buyer name or the item order changed", async () => {
    const picked = await addLocalSale();
    await db.sales.update(picked.id, { buyer_name: "SITI A", items: [...items].reverse() });
    expect(await isSaleUnchanged(picked)).toBe(true);
  });

  it.each([
    ["quantity", { items: [{ ...items[0], warna: [{ nama: "HITAM", qty: 1 }] }, items[1]] }],
    ["price", { items: [items[0], { ...items[1], harga: 80000 }] }],
    ["discount", { discount: 50000 }],
  ])("rejects a sale whose %s was edited", async (_what, patch) => {
    const picked = await addLocalSale();
    await db.sales.update(picked.id, patch);
    expect(await isSaleUnchanged(picked)).toBe(false);
  });

  it("rejects a sale deleted on this device", async () => {
    const picked = await addLocalSale();
    setOnline(false);
    await db.sales.delete(picked.id);
    expect(await isSaleUnchanged(picked)).toBe(false);
  });

  it("finds a sale by its server id when the local copy was rebuilt", async () => {
    const picked = await addLocalSale();
    await db.sales.clear();
    expect(await isSaleUnchanged(picked)).toBe(true);
  });

  it("works offline and for a sale not sent yet", async () => {
    setOnline(false);
    const id = await db.sales.add({ ...remote, id: undefined, status: "pending" });
    const picked = (await db.sales.get(id)) as LocalSale;
    expect(await isSaleUnchanged(picked)).toBe(true);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("does not hold up the cashier when the server doesn't answer", async () => {
    const picked = await addLocalSale();
    mockQuery(() => {});
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const result = isSaleUnchanged(picked);
    await vi.advanceTimersByTimeAsync(3000);
    vi.useRealTimers();
    expect(await result).toBe(true);
  });

  it("rejects a sale deleted on another device", async () => {
    const picked = await addLocalSale();
    serverReturns([]);
    expect(await isSaleUnchanged(picked)).toBe(false);
  });
});

describe("useCreateRetur with a clientRef", () => {
  it("records the return once when checkout is retried after an interruption", async () => {
    setOnline(false);
    const { result } = renderHook(() => useCreateRetur());
    const input = {
      originalSale: { ...remote, id: 9, client_ref: "sale-ref" },
      items: [{ kode: "D-02", size: "Midi", harga: 90000, qty: 1 }],
      total: 90000,
      clientRef: "exchange-ref",
    };
    const first = await result.current(input);
    const second = await result.current(input);
    expect(second).toBe(first);
    const returs = await db.sales.filter((s) => s.type === "retur").toArray();
    expect(returs).toHaveLength(1);
    expect(returs[0].client_ref).toBe("exchange-ref");
  });
});
