import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import {
  cancelKeep,
  createKeepOrder,
  fetchKeepOrders,
  markKeepPaid,
  markKeepTerkirim,
  updateKeepOrder,
} from "./api";

const invoke = supabase.functions.invoke;
const ok = (data) => vi.mocked(invoke).mockResolvedValue({ data: { data }, error: null });
const fail = (message) =>
  vi.mocked(invoke).mockResolvedValue({ data: null, error: new Error(message) });
const sent = () => vi.mocked(invoke).mock.calls[0];
const items = [{ kode: "D-01", size: "Midi", harga: 100000, qty: 1 }];

beforeEach(() => vi.clearAllMocks());

describe("fetchKeepOrders", () => {
  it("asks pos-keep for the list", async () => {
    ok([{ id: "k1" }]);
    expect(await fetchKeepOrders()).toEqual([{ id: "k1" }]);
    expect(sent()).toEqual(["pos-keep", { body: { action: "list", input: undefined } }]);
  });

  it("passes a failed call on", async () => {
    fail("Failed to fetch");
    await expect(fetchKeepOrders()).rejects.toThrow("Failed to fetch");
  });
});

describe("createKeepOrder", () => {
  it("sends the cart with today's local date and no cashier details", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 26, 6, 30));
    ok({ id: "k9" });
    await createKeepOrder({
      items,
      total: 100000,
      buyerName: "IBU SARI",
      location: "cideng",
      catatan: "sore",
    });
    vi.useRealTimers();
    expect((sent() as any)[1].body).toEqual({
      action: "create",
      input: {
        date: "2026-12-26",
        items,
        total: 100000,
        discount: 0,
        buyerName: "IBU SARI",
        buyerHp: undefined,
        pelangganId: undefined,
        location: "cideng",
        catatan: "sore",
      },
    });
  });

  it("refuses an empty cart without calling the server", async () => {
    await expect(createKeepOrder({ items: [], total: 0 })).rejects.toThrow("Keranjang kosong");
    expect(invoke).not.toHaveBeenCalled();
  });
});

describe("updateKeepOrder", () => {
  it("sends the changes for one keep", async () => {
    ok({ id: "k1" });
    await updateKeepOrder("k1", { items, total: 100000, location: "gudang" });
    expect((sent() as any)[1].body).toMatchObject({
      action: "update",
      input: { id: "k1", items, total: 100000, discount: 0, location: "gudang" },
    });
  });

  it("refuses a missing id or an empty cart", async () => {
    await expect(updateKeepOrder("", { items, total: 1 })).rejects.toThrow("id keep wajib diisi.");
    await expect(updateKeepOrder("k1", { items: [], total: 1 })).rejects.toThrow(
      "Keranjang kosong",
    );
    expect(invoke).not.toHaveBeenCalled();
  });
});

describe("status changes", () => {
  it("marks paid, cancels and marks sent with the stock changes", async () => {
    ok({});
    await markKeepPaid("k1");
    await cancelKeep("k1");
    await markKeepTerkirim("k1", { stokAdjustments: [{ kode: "D-01", delta: -1 } as never] });
    await markKeepTerkirim("k2", {});
    expect(vi.mocked(invoke).mock.calls.map((c) => (c as any)[1].body)).toEqual([
      { action: "mark-paid", input: { id: "k1" } },
      { action: "cancel", input: { id: "k1" } },
      {
        action: "mark-delivered",
        input: { id: "k1", stokAdjustments: [{ kode: "D-01", delta: -1 }] },
      },
      { action: "mark-delivered", input: { id: "k2", stokAdjustments: [] } },
    ]);
  });

  it("refuses a missing id", async () => {
    await expect(markKeepPaid("")).rejects.toThrow("id keep wajib diisi.");
    expect(invoke).not.toHaveBeenCalled();
  });

  it("passes the server error on", async () => {
    fail("rls");
    await expect(cancelKeep("k1")).rejects.toThrow("rls");
  });
});
