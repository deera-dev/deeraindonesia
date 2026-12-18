import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => {
  const chain = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    upsert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
  };
  const supabase = {
    from: vi.fn(() => chain),
    rpc: vi.fn().mockResolvedValue({ data: { success: true }, error: null }),
    channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn().mockReturnThis() })),
    removeChannel: vi.fn(),
    _chain: chain,
  };
  return { supabase };
});

import { supabase } from "@deera/shared/lib/supabase";
import { db } from "./db";
import {
  syncProducts, syncStok, applyStokToSupabase, applyStokLocal,
  waitForPendingInsert, flushPendingSales, markSaleDeleted,
  syncSalesForRange, deleteSaleFromSupabase, syncPelanggan, initSync,
  insertSaleIdempotent,
} from "./sync";

function makeChain(terminal, result) {
  const c = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
  };
  c[terminal] = vi.fn().mockResolvedValue(result);
  return c;
}

function makeDoubleOrderChain(result) {
  const orderMock = vi.fn();
  const c = { select: vi.fn().mockReturnThis(), order: orderMock };
  orderMock.mockReturnValueOnce(c).mockResolvedValueOnce(result);
  return c;
}

function makeUpsertChain(result) {
  return { upsert: vi.fn().mockReturnThis(), select: vi.fn().mockResolvedValue(result) };
}

function makeSelectEqSingleChain(result) {
  return { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue(result) };
}

beforeEach(async () => {
  vi.clearAllMocks();
  Object.defineProperty(navigator, "onLine", { value: true, writable: true, configurable: true });
  await db.products.clear();
  await db.stok_warna.clear();
  await db.sales.clear();
  await db.pelanggan.clear();
  localStorage.clear();
});

describe("syncProducts", () => {
  it("fetches and stores products", async () => {
    const products = [{ kode: "D-01", nama: "Gamis A", created_at: "2026-01-01" }];
    supabase.from.mockReturnValue(makeDoubleOrderChain({ data: products, error: null }));
    const result = await syncProducts();
    expect(result).toEqual(products);
    expect(await db.products.toArray()).toHaveLength(1);
  });

  it("returns [] when data null", async () => {
    supabase.from.mockReturnValue(makeDoubleOrderChain({ data: null, error: null }));
    expect(await syncProducts()).toEqual([]);
  });

  it("throws on supabase error", async () => {
    supabase.from.mockReturnValue(makeDoubleOrderChain({ data: null, error: { message: "fail" } }));
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(syncProducts()).rejects.toMatchObject({ message: "fail" });
    spy.mockRestore();
  });

  it("deduplicates concurrent calls via promise lock", async () => {
    let resolveOrder;
    const slowOrder = new Promise((r) => { resolveOrder = r; });
    const orderMock = vi.fn();
    const chain = { select: vi.fn().mockReturnThis(), order: orderMock };
    orderMock.mockReturnValueOnce(chain).mockReturnValueOnce(slowOrder);
    supabase.from.mockReturnValue(chain);
    const p1 = syncProducts();
    const p2 = syncProducts();
    resolveOrder({ data: [], error: null });
    await Promise.all([p1, p2]);
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it("stores products atomically via a single Dexie transaction", async () => {
    const products = [{ kode: "D-02", nama: "Gamis B", created_at: "2026-01-02" }];
    supabase.from.mockReturnValue(makeDoubleOrderChain({ data: products, error: null }));
    const txSpy = vi.spyOn(db, "transaction");
    await syncProducts();
    expect(txSpy).toHaveBeenCalledWith("rw", db.products, expect.any(Function));
    txSpy.mockRestore();
  });
});

describe("syncStok", () => {
  it("fetches stok_warna and stores atomically", async () => {
    const rows = [{ kode: "D-01", size: "Midi", warna: "HITAM", gudang: 10, cideng: 2, tegalgubug: 0 }];
    supabase.from.mockReturnValue(makeChain("select", { data: rows, error: null }));
    expect(await syncStok()).toEqual(rows);
    expect(await db.stok_warna.toArray()).toHaveLength(1);
  });

  it("returns [] when data null", async () => {
    supabase.from.mockReturnValue(makeChain("select", { data: null, error: null }));
    expect(await syncStok()).toEqual([]);
  });

  it("deduplicates concurrent calls via promise lock", async () => {
    let resolve;
    const slow = new Promise((r) => { resolve = r; });
    supabase.from.mockReturnValue({ select: vi.fn().mockReturnValue(slow) });
    const p1 = syncStok();
    const p2 = syncStok();
    resolve({ data: [], error: null });
    await Promise.all([p1, p2]);
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it("throws and warns on error", async () => {
    supabase.from.mockReturnValue(makeChain("select", { data: null, error: { message: "stok fail" } }));
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(syncStok()).rejects.toMatchObject({ message: "stok fail" });
    spy.mockRestore();
  });
});

describe("applyStokToSupabase", () => {
  it("calls apply_stok_adjustments RPC with the full batch", async () => {
    const adjs = [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -2 }];
    await applyStokToSupabase(adjs);
    expect(supabase.rpc).toHaveBeenCalledWith("apply_stok_adjustments", { p_adjustments: adjs });
  });

  it("warns but does not throw when RPC returns an error", async () => {
    supabase.rpc.mockResolvedValueOnce({ data: null, error: { message: "db fail" } });
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(applyStokToSupabase([{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: 1 }])).resolves.toBeUndefined();
    spy.mockRestore();
  });

  it("warns but does not throw on network/exception", async () => {
    supabase.rpc.mockRejectedValueOnce(new Error("net error"));
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(applyStokToSupabase([{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: 1 }])).resolves.toBeUndefined();
    spy.mockRestore();
  });

  it("does nothing for empty array", async () => {
    await expect(applyStokToSupabase([])).resolves.toBeUndefined();
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
});

describe("applyStokLocal", () => {
  beforeEach(async () => {
    await db.stok_warna.clear();
    await db.stok_warna.put({ kode: "D-01", size: "Midi", warna: "HITAM", gudang: 10, cideng: 3, tegalgubug: 1 });
  });

  it("updates local stok with delta", async () => {
    await applyStokLocal([{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -3 }]);
    expect((await db.stok_warna.get(["D-01", "Midi", "HITAM"])).gudang).toBe(7);
  });

  it("clamps to 0 when delta exceeds current", async () => {
    await applyStokLocal([{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -20 }]);
    expect((await db.stok_warna.get(["D-01", "Midi", "HITAM"])).gudang).toBe(0);
  });

  it("does nothing for non-existent row", async () => {
    await expect(applyStokLocal([{ kode: "D-99", size: "Midi", warna: "HITAM", location: "gudang", delta: -1 }])).resolves.toBeUndefined();
  });

  it("warns but does not throw on db error", async () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const dbSpy = vi.spyOn(db.stok_warna, "get").mockRejectedValueOnce(new Error("db fail"));
    await expect(applyStokLocal([{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -1 }])).resolves.toBeUndefined();
    spy.mockRestore();
    dbSpy.mockRestore();
  });

  it("does nothing for empty array", async () => {
    await expect(applyStokLocal([])).resolves.toBeUndefined();
  });

  it("treats missing location field as 0", async () => {
    await db.stok_warna.put({ kode: "D-02", size: "Gamis", warna: "_", gudang: 5 });
    await applyStokLocal([{ kode: "D-02", size: "Gamis", warna: "_", location: "cideng", delta: 2 }]);
    expect((await db.stok_warna.get(["D-02", "Gamis", "_"])).cideng).toBe(2);
  });
});

describe("waitForPendingInsert", () => {
  it("returns resolved promise for unknown id", async () => {
    await expect(waitForPendingInsert(9999)).resolves.toBeUndefined();
  });
});

describe("insertSaleIdempotent", () => {
  it("upsert mengembalikan 1 baris -> isNew:true", async () => {
    supabase.from.mockReturnValueOnce(makeUpsertChain({ data: [{ id: "sup-1" }], error: null }));
    const result = await insertSaleIdempotent({ client_ref: "ref-1", total: 100 });
    expect(result).toEqual({ id: "sup-1", isNew: true });
  });

  it("memanggil upsert dengan onConflict client_ref & ignoreDuplicates true", async () => {
    const chain = makeUpsertChain({ data: [{ id: "sup-5" }], error: null });
    supabase.from.mockReturnValueOnce(chain);
    await insertSaleIdempotent({ client_ref: "ref-5", total: 100 });
    expect(chain.upsert).toHaveBeenCalledWith(
      { client_ref: "ref-5", total: 100 },
      { onConflict: "client_ref", ignoreDuplicates: true },
    );
  });

  // Race: baris dgn client_ref ini sudah ter-insert lebih dulu oleh
  // percobaan lain (ON CONFLICT DO NOTHING -> upsert tidak mengembalikan
  // baris) -- fallback select by client_ref utk dapat id yang sudah ada.
  it("upsert di-skip krn sudah ada (ON CONFLICT DO NOTHING) -> fallback select by client_ref, isNew:false", async () => {
    supabase.from
      .mockReturnValueOnce(makeUpsertChain({ data: [], error: null }))
      .mockReturnValueOnce(makeSelectEqSingleChain({ data: { id: "sup-existing" }, error: null }));
    const result = await insertSaleIdempotent({ client_ref: "ref-2", total: 100 });
    expect(result).toEqual({ id: "sup-existing", isNew: false });
  });

  it("melempar error dari upsert", async () => {
    supabase.from.mockReturnValueOnce(makeUpsertChain({ data: null, error: { message: "upsert fail" } }));
    await expect(insertSaleIdempotent({ client_ref: "ref-3" })).rejects.toMatchObject({ message: "upsert fail" });
  });

  it("melempar error dari select fallback", async () => {
    supabase.from
      .mockReturnValueOnce(makeUpsertChain({ data: [], error: null }))
      .mockReturnValueOnce(makeSelectEqSingleChain({ data: null, error: { message: "select fail" } }));
    await expect(insertSaleIdempotent({ client_ref: "ref-4" })).rejects.toMatchObject({ message: "select fail" });
  });
});

describe("flushPendingSales", () => {
  it("returns synced:0 errors:0 when no pending", async () => {
    expect(await flushPendingSales()).toEqual({ synced: 0, errors: 0 });
  });

  it("syncs a pending sale and updates local status", async () => {
    const saleId = await db.sales.add({ status: "pending", date: "2026-07-01", created_at: new Date().toISOString(), stok_adjustments: [] });
    const insertChain = { insert: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue({ data: { id: "sup-1" }, error: null }) };
    supabase.from.mockReturnValue(insertChain);
    const result = await flushPendingSales();
    expect(result.synced).toBe(1);
    expect((await db.sales.get(saleId)).status).toBe("synced");
  });

  it("applies stok adjustments when present", async () => {
    const adjs = [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -1 }];
    await db.sales.add({ status: "pending", date: "2026-07-01", created_at: new Date().toISOString(), stok_adjustments: adjs });
    const insertChain = { insert: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue({ data: { id: "sup-2" }, error: null }) };
    supabase.from.mockReturnValueOnce(insertChain);
    expect((await flushPendingSales()).synced).toBe(1);
    expect(supabase.rpc).toHaveBeenCalledWith("apply_stok_adjustments", { p_adjustments: adjs });
  });

  it("records error status on insert failure", async () => {
    const saleId = await db.sales.add({ status: "pending", date: "2026-07-01", created_at: new Date().toISOString(), stok_adjustments: [] });
    const insertChain = { insert: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue({ data: null, error: { message: "insert fail" } }) };
    supabase.from.mockReturnValue(insertChain);
    const result = await flushPendingSales();
    expect(result.errors).toBe(1);
    expect((await db.sales.get(saleId)).status).toBe("error");
  });

  // Baris dgn client_ref (dibuat via createSale sejak fix idempotency)
  // pakai insertSaleIdempotent (upsert), BUKAN insert polos lagi.
  it("baris dgn client_ref -> pakai upsert (insertSaleIdempotent), isNew:true -> apply stok & mark synced", async () => {
    const adjs = [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -1 }];
    const saleId = await db.sales.add({
      status: "pending", date: "2026-07-01", created_at: new Date().toISOString(),
      stok_adjustments: adjs, client_ref: "ref-flush-1",
    });
    supabase.from.mockReturnValueOnce(makeUpsertChain({ data: [{ id: "sup-flush-1" }], error: null }));
    const result = await flushPendingSales();
    expect(result.synced).toBe(1);
    expect(supabase.rpc).toHaveBeenCalledWith("apply_stok_adjustments", { p_adjustments: adjs });
    expect((await db.sales.get(saleId)).status).toBe("synced");
    expect((await db.sales.get(saleId)).supabase_id).toBe("sup-flush-1");
  });

  // Race asli yg ditemukan di produksi: createSale() (percobaan pertama,
  // masih lambat di background krn koneksi flaky) ternyata sudah berhasil
  // insert duluan -- flush ini cuma menemukan baris yg SUDAH ADA (isNew
  // false) utk client_ref yg sama. Stok TIDAK BOLEH dipotong lagi.
  it("baris dgn client_ref yg sudah disinkron percobaan lain (isNew:false) -> TIDAK apply stok lagi, tetap mark synced", async () => {
    const adjs = [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -1 }];
    const saleId = await db.sales.add({
      status: "pending", date: "2026-07-01", created_at: new Date().toISOString(),
      stok_adjustments: adjs, client_ref: "ref-flush-2",
    });
    supabase.from
      .mockReturnValueOnce(makeUpsertChain({ data: [], error: null }))
      .mockReturnValueOnce(makeSelectEqSingleChain({ data: { id: "sup-flush-existing" }, error: null }));
    const result = await flushPendingSales();
    expect(result.synced).toBe(1);
    expect(supabase.rpc).not.toHaveBeenCalled();
    expect((await db.sales.get(saleId)).status).toBe("synced");
    expect((await db.sales.get(saleId)).supabase_id).toBe("sup-flush-existing");
  });

  // Admin lapor: transaksi "gagal sync" (status error) tetap gagal
  // meski internet sudah ada lagi -- root cause: flushPendingSales cuma
  // query status "pending", status "error" tidak pernah dicoba lagi
  // selamanya. Sekarang baris error YANG PUNYA client_ref aman diretry
  // (upsert idempoten).
  it('baris status "error" dgn client_ref -> diretry otomatis, sukses -> jadi synced', async () => {
    const saleId = await db.sales.add({
      status: "error", date: "2026-07-01", created_at: new Date().toISOString(),
      stok_adjustments: [], client_ref: "ref-retry-1", error_msg: "sebelumnya gagal",
    });
    supabase.from.mockReturnValueOnce(makeUpsertChain({ data: [{ id: "sup-retry-1" }], error: null }));
    const result = await flushPendingSales();
    expect(result.synced).toBe(1);
    expect((await db.sales.get(saleId)).status).toBe("synced");
    expect((await db.sales.get(saleId)).supabase_id).toBe("sup-retry-1");
  });

  it('baris status "error" dgn client_ref -> gagal lagi -> tetap "error", terhitung di errors', async () => {
    const saleId = await db.sales.add({
      status: "error", date: "2026-07-01", created_at: new Date().toISOString(),
      stok_adjustments: [], client_ref: "ref-retry-2",
    });
    const failChain = { upsert: vi.fn().mockReturnThis(), select: vi.fn().mockRejectedValue(new Error("masih gagal")) };
    supabase.from.mockReturnValueOnce(failChain);
    const result = await flushPendingSales();
    expect(result.errors).toBe(1);
    expect((await db.sales.get(saleId)).status).toBe("error");
  });

  it('baris status "error" TANPA client_ref (sebelum fix idempotency) -> TIDAK diretry otomatis', async () => {
    const saleId = await db.sales.add({
      status: "error", date: "2026-07-01", created_at: new Date().toISOString(),
      stok_adjustments: [], error_msg: "gagal lama, tanpa client_ref",
    });
    const result = await flushPendingSales();
    expect(result).toEqual({ synced: 0, errors: 0 });
    expect(supabase.from).not.toHaveBeenCalled();
    expect((await db.sales.get(saleId)).status).toBe("error");
  });
});

describe("markSaleDeleted", () => {
  it("does nothing for falsy id", () => {
    expect(() => markSaleDeleted(null)).not.toThrow();
    expect(() => markSaleDeleted(undefined)).not.toThrow();
  });

  it("adds id to localStorage", () => {
    markSaleDeleted("sup-del-1");
    expect(localStorage.getItem("deera_deleted_sale_ids")).toContain("sup-del-1");
  });
});

describe("syncSalesForRange", () => {
  it("returns early when offline", async () => {
    Object.defineProperty(navigator, "onLine", { value: false, writable: true, configurable: true });
    await expect(syncSalesForRange("2026-07-01", "2026-07-01", "a@b.com")).resolves.toBeUndefined();
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("adds new remote sales when from===to", async () => {
    supabase.from.mockReturnValue(makeChain("eq", { data: [{ id: "sup-r1", date: "2026-07-04" }], error: null }));
    await syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com");
    expect(await db.sales.where("supabase_id").equals("sup-r1").first()).toBeDefined();
  });

  it("uses gte/lte when from!==to", async () => {
    const c = makeChain("lte", { data: [], error: null });
    supabase.from.mockReturnValue(c);
    await syncSalesForRange("2026-07-01", "2026-07-04", "a@b.com");
    expect(c.gte).toHaveBeenCalledWith("date", "2026-07-01");
  });

  it("skips sale in deletedIds", async () => {
    markSaleDeleted("sup-skip-1");
    supabase.from.mockReturnValue(makeChain("eq", { data: [{ id: "sup-skip-1", date: "2026-07-04" }], error: null }));
    await syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com");
    expect(await db.sales.where("supabase_id").equals("sup-skip-1").first()).toBeUndefined();
  });

  it("skips sale already in local db", async () => {
    await db.sales.add({ status: "synced", supabase_id: "sup-dup", date: "2026-07-04", created_at: new Date().toISOString() });
    supabase.from.mockReturnValue(makeChain("eq", { data: [{ id: "sup-dup", date: "2026-07-04" }], error: null }));
    await syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com");
    expect(await db.sales.where("supabase_id").equals("sup-dup").toArray()).toHaveLength(1);
  });

  it("deletes local sale gone from supabase", async () => {
    const localId = await db.sales.add({ status: "synced", supabase_id: "sup-gone", date: "2026-07-04", created_at: new Date().toISOString() });
    supabase.from.mockReturnValue(makeChain("eq", { data: [], error: null }));
    await syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com");
    expect(await db.sales.get(localId)).toBeUndefined();
  });

  it("returns early when data null or error", async () => {
    supabase.from.mockReturnValue(makeChain("eq", { data: null, error: { message: "fail" } }));
    await expect(syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com")).resolves.toBeUndefined();
  });

  it("warns but does not throw on exception", async () => {
    supabase.from.mockReturnValue({ eq: vi.fn().mockRejectedValue(new Error("crash")) });
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com")).resolves.toBeUndefined();
    spy.mockRestore();
  });
});

describe("deleteSaleFromSupabase", () => {
  it("throws when offline", async () => {
    Object.defineProperty(navigator, "onLine", { value: false, writable: true, configurable: true });
    await expect(deleteSaleFromSupabase({ supabase_id: "sup-1" })).rejects.toThrow("koneksi");
  });

  it("deletes successfully returning 1 row", async () => {
    const c = makeChain("select", { data: [{ id: "sup-1" }], error: null });
    c.delete = vi.fn().mockReturnThis();
    supabase.from.mockReturnValue(c);
    await expect(deleteSaleFromSupabase({ supabase_id: "sup-1", stok_adjustments: [] })).resolves.toBeUndefined();
  });

  it("throws when supabase returns error", async () => {
    const c = makeChain("select", { data: null, error: { message: "rls denied" } });
    c.delete = vi.fn().mockReturnThis();
    supabase.from.mockReturnValue(c);
    await expect(deleteSaleFromSupabase({ supabase_id: "sup-1", stok_adjustments: [] })).rejects.toThrow("rls denied");
  });

  it("throws when 0 rows deleted", async () => {
    const c = makeChain("select", { data: [], error: null });
    c.delete = vi.fn().mockReturnThis();
    supabase.from.mockReturnValue(c);
    await expect(deleteSaleFromSupabase({ supabase_id: "sup-1", stok_adjustments: [] })).rejects.toThrow("0 baris");
  });

  it("skips supabase call when no supabase_id", async () => {
    await expect(deleteSaleFromSupabase({ supabase_id: null, stok_adjustments: [] })).resolves.toBeUndefined();
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("reverses stok after delete", async () => {
    const c = makeChain("select", { data: [{ id: "sup-2" }], error: null });
    c.delete = vi.fn().mockReturnThis();
    supabase.from.mockReturnValueOnce(c);
    await deleteSaleFromSupabase({ supabase_id: "sup-2", stok_adjustments: [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -2 }] });
    expect(supabase.rpc).toHaveBeenCalledWith("apply_stok_adjustments", {
      p_adjustments: [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: 2 }],
    });
  });
});

describe("syncPelanggan", () => {
  it("fetches and stores pelanggan", async () => {
    const pelanggan = [{ id: "p1", nama: "Budi", no_hp: "081", updated_at: "2026-01-01" }];
    supabase.from.mockReturnValue(makeChain("order", { data: pelanggan, error: null }));
    expect(await syncPelanggan()).toEqual(pelanggan);
    expect(await db.pelanggan.toArray()).toHaveLength(1);
  });

  it("returns [] when data null", async () => {
    supabase.from.mockReturnValue(makeChain("order", { data: null, error: null }));
    expect(await syncPelanggan()).toEqual([]);
  });

  it("warns and returns [] on error", async () => {
    supabase.from.mockReturnValue(makeChain("order", { data: null, error: { message: "pel fail" } }));
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await syncPelanggan()).toEqual([]);
    spy.mockRestore();
  });
});

describe("initSync", () => {
  it("returns early when offline", async () => {
    Object.defineProperty(navigator, "onLine", { value: false, writable: true, configurable: true });
    await expect(initSync()).resolves.toBeUndefined();
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("calls syncProducts syncStok syncPelanggan and flushPendingSales", async () => {
    supabase.from
      .mockReturnValueOnce(makeDoubleOrderChain({ data: [], error: null }))
      .mockReturnValueOnce(makeChain("select", { data: [], error: null }))
      .mockReturnValueOnce(makeChain("order", { data: [], error: null }));
    await initSync();
    expect(supabase.from).toHaveBeenCalledTimes(3);
  });
});
