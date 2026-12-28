import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
  applyStokLocal,
  applyStokToSupabase,
  deleteSaleFromSupabase,
  flushPendingSales,
  initSync,
  insertSaleIdempotent,
  markSaleDeleted,
  saveSaleWithStok,
  syncPelanggan,
  syncProducts,
  syncSalesForRange,
  syncStok,
  updateSaleWithStok,
  waitForPendingInsert,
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

function makeInsertChain(result) {
  return {
    insert: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue(result),
  };
}

function makeSelectEqMaybeSingleChain(result) {
  return {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue(result),
  };
}

// Meniru tabel sales produksi: index unik client_ref PARSIAL, upsert
// onConflict=client_ref ditolak (42P10), kolom yang tidak ada ditolak
// (PGRST204), client_ref dobel ditolak (23505).
const SALES_COLUMNS = new Set([
  "date",
  "created_at",
  "type",
  "location",
  "buyer_name",
  "buyer_hp",
  "pelanggan_id",
  "items",
  "discount",
  "total",
  "stok_adjustments",
  "edit_history",
  "created_by_email",
  "created_by_name",
  "client_ref",
]);

function makeFakeSalesTable() {
  const rows = [];
  let seq = 0;
  const fromImpl = () => {
    const q: { op: any; payload: any; filter: any } = { op: null, payload: null, filter: null };
    const run = () => {
      if (q.op === "upsert") {
        return {
          data: null,
          error: {
            code: "42P10",
            message:
              "there is no unique or exclusion constraint matching the ON CONFLICT specification",
          },
        };
      }
      if (q.op === "insert") {
        const bad = Object.keys(q.payload).find((k) => !SALES_COLUMNS.has(k));
        if (bad)
          return {
            data: null,
            error: {
              code: "PGRST204",
              message: `Could not find the '${bad}' column of 'sales' in the schema cache`,
            },
          };
        if (
          q.payload!.client_ref &&
          rows.some((r) => (r as any).client_ref === q.payload!.client_ref)
        ) {
          return {
            data: null,
            error: { code: "23505", message: "duplicate key value violates unique constraint" },
          };
        }
        const row = { ...q.payload, id: `sup-${++seq}` };
        rows.push(row as never);
        return { data: { id: row.id }, error: null };
      }
      const found = rows.find((r) => r[q.filter![0]] === q.filter![1]);
      return { data: found ? { id: (found as any).id } : null, error: null };
    };
    const c = {
      insert: (p) => {
        q.op = "insert" as never;
        q.payload = p;
        return c;
      },
      upsert: (p) => {
        q.op = "upsert" as never;
        q.payload = p;
        return c;
      },
      select: () => {
        if (!q.op) (q.op as any) = "select";
        return c;
      },
      eq: (col, val) => {
        q.filter = [col, val] as never;
        return c;
      },
      single: async () => run(),
      maybeSingle: async () => run(),
    };
    return c;
  };
  return { rows, fromImpl };
}

// Meniru database produksi setelah migrasi 20261224: baris sales dan stok
// berubah dalam satu transaksi. failNext: "before" = gagal sebelum commit,
// "after" = server sudah commit tapi respon tidak sampai ke HP.
function makeFakeServer(initialStok = {}) {
  const sales = [];
  const stok = { ...initialStok };
  let seq = 0;
  const state = { failNext: null };
  const keyOf = (a) => `${a.kode}|${a.size}|${a.warna}|${a.location}`;
  function applyAll(adjs) {
    const next = { ...stok };
    for (const a of adjs ?? []) {
      if (!["gudang", "cideng", "tegalgubug"].includes(a.location)) {
        throw { code: "P0001", message: `Lokasi tidak valid: ${a.location}` };
      }
      next[keyOf(a)] = Math.max(0, (next[keyOf(a)] ?? 0) + a.delta);
    }
    Object.assign(stok, next);
  }
  function exec(name, args) {
    if (name === "create_sale_with_stok") {
      const bad = Object.keys(args.p_sale).find((k) => !SALES_COLUMNS.has(k));
      if (bad) throw { code: "42703", message: `kolom ${bad}` };
      const ref = args.p_sale.client_ref;
      const existing = ref && sales.find((r) => (r as any).client_ref === ref);
      if (existing) return { id: existing.id, is_new: false };
      const row = { ...args.p_sale, id: `sup-${++seq}` };
      if (args.p_apply_stok) applyAll(row.stok_adjustments);
      sales.push(row as never);
      return { id: row.id, is_new: true };
    }
    if (name === "update_sale_with_stok") {
      const row = sales.find((r) => (r as any).id === args.p_id);
      if (!row) throw { code: "P0002", message: "Transaksi tidak ditemukan di server" };
      const reversed = ((row as any).stok_adjustments ?? []).map((a) => ({
        ...a,
        delta: -a.delta,
      }));
      applyAll([...reversed, ...(args.p_patch.stok_adjustments ?? [])]);
      Object.assign(row, args.p_patch);
      return { id: (row as any).id };
    }
    if (name === "delete_sale_with_stok") {
      const i = sales.findIndex((r) => (r as any).id === args.p_id);
      if (i < 0) throw { code: "P0002", message: "Transaksi tidak ditemukan di server" };
      const [row] = sales.splice(i, 1);
      applyAll(((row as any).stok_adjustments ?? []).map((a) => ({ ...a, delta: -a.delta })));
      return { id: (row as any).id };
    }
    if (name === "apply_stok_adjustments") {
      applyAll(args.p_adjustments);
      return { success: true };
    }
    throw { code: "PGRST202", message: `fungsi ${name} tidak ada` };
  }
  const rpcImpl = async (name, args) => {
    const fail = state.failNext;
    state.failNext = null;
    if (fail === "before") throw new TypeError("Failed to fetch");
    let data;
    try {
      data = exec(name, args);
    } catch (error) {
      return { data: null, error };
    }
    if (fail === "after") throw new TypeError("Failed to fetch");
    return { data, error: null };
  };
  return { sales, stok, state, rpcImpl };
}

function makeSelectEqSingleChain(result) {
  return {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue(result),
  };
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
    const products = [{ kode: "D-01", created_at: "2026-01-01" }];
    const chain = makeDoubleOrderChain({ data: products, error: null });
    vi.mocked(supabase.from).mockReturnValue(chain as never);
    const result = await syncProducts();
    expect(result).toEqual(products);
    expect(chain.order.mock.calls).toEqual([
      ["created_at", { ascending: false }],
      ["kode", { ascending: true }],
    ]);
    expect(await db.products.toArray()).toHaveLength(1);
  });

  it("returns [] when data null", async () => {
    vi.mocked(supabase.from).mockReturnValue(
      makeDoubleOrderChain({ data: null, error: null }) as never,
    );
    expect(await syncProducts()).toEqual([]);
  });

  it("throws on supabase error", async () => {
    vi.mocked(supabase.from).mockReturnValue(
      makeDoubleOrderChain({ data: null, error: { message: "fail" } }) as never,
    );
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(syncProducts()).rejects.toMatchObject({ message: "fail" });
    spy.mockRestore();
  });

  it("deduplicates concurrent calls via promise lock", async () => {
    let resolveOrder;
    const slowOrder = new Promise((r) => {
      resolveOrder = r;
    });
    const orderMock = vi.fn();
    const chain = { select: vi.fn().mockReturnThis(), order: orderMock };
    orderMock.mockReturnValueOnce(chain).mockReturnValueOnce(slowOrder);
    vi.mocked(supabase.from).mockReturnValue(chain as never);
    const p1 = syncProducts();
    const p2 = syncProducts();
    resolveOrder({ data: [], error: null });
    await Promise.all([p1, p2]);
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it("stores products atomically via a single Dexie transaction", async () => {
    const products = [{ kode: "D-02", created_at: "2026-01-02" }];
    vi.mocked(supabase.from).mockReturnValue(
      makeDoubleOrderChain({ data: products, error: null }) as never,
    );
    const txSpy = vi.spyOn(db, "transaction");
    await syncProducts();
    expect(txSpy).toHaveBeenCalledWith("rw", db.products, expect.any(Function));
    txSpy.mockRestore();
  });
});

function makeStokChain(rangeImpl) {
  const c = {
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn(rangeImpl),
  };
  return c;
}

describe("syncStok", () => {
  it("fetches stok_warna and stores atomically", async () => {
    const rows = [
      { kode: "D-01", size: "Midi", warna: "HITAM", gudang: 10, cideng: 2, tegalgubug: 0 },
    ];
    vi.mocked(supabase.from).mockReturnValue(
      makeStokChain(() => Promise.resolve({ data: rows, error: null })) as never,
    );
    expect(await syncStok()).toEqual(rows);
    expect(await db.stok_warna.toArray()).toHaveLength(1);
  });

  it("reads every page when stok_warna has more than 1000 rows", async () => {
    const all = Array.from({ length: 2300 }, (_, i) => ({
      kode: `D-${i}`,
      size: "Midi",
      warna: "_",
      gudang: 1,
      cideng: 0,
      tegalgubug: 0,
    }));
    const chain = makeStokChain((from, to) =>
      Promise.resolve({ data: all.slice(from, to + 1), error: null }),
    );
    vi.mocked(supabase.from).mockReturnValue(chain as never);
    expect(await syncStok()).toHaveLength(2300);
    expect(await db.stok_warna.count()).toBe(2300);
    expect(chain.order).toHaveBeenCalledWith("id");
    expect(chain.range.mock.calls).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it("returns [] when data null", async () => {
    vi.mocked(supabase.from).mockReturnValue(
      makeStokChain(() => Promise.resolve({ data: null, error: null })) as never,
    );
    expect(await syncStok()).toEqual([]);
  });

  it("deduplicates concurrent calls via promise lock", async () => {
    let resolve;
    const slow = new Promise((r) => {
      resolve = r;
    });
    vi.mocked(supabase.from).mockReturnValue(makeStokChain(() => slow) as never);
    const p1 = syncStok();
    const p2 = syncStok();
    resolve({ data: [], error: null });
    await Promise.all([p1, p2]);
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it("throws and warns on error, leaving local stock untouched", async () => {
    await db.stok_warna.put({
      kode: "D-01",
      size: "Midi",
      warna: "HITAM",
      gudang: 4,
      cideng: 0,
      tegalgubug: 0,
    });
    vi.mocked(supabase.from).mockReturnValue(
      makeStokChain(() =>
        Promise.resolve({ data: null, error: { message: "stok fail" } }),
      ) as never,
    );
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(syncStok()).rejects.toMatchObject({ message: "stok fail" });
    expect(await db.stok_warna.count()).toBe(1);
    spy.mockRestore();
  });
});

describe("applyStokToSupabase", () => {
  it("calls apply_stok_adjustments RPC with the full batch", async () => {
    const adjs = [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -2 }];
    await applyStokToSupabase(adjs);
    expect(supabase.rpc).toHaveBeenCalledWith("apply_stok_adjustments", { p_adjustments: adjs });
  });

  it("mengembalikan jumlah yang benar-benar dipotong server", async () => {
    const adjs = [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -3 }];
    const applied = [{ ...adjs[0], delta: -1, delta_diminta: -3 }];
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: { success: true, applied },
      error: null,
    } as never);
    await expect(applyStokToSupabase(adjs)).resolves.toEqual(applied);
  });

  it("melempar error dari RPC supaya pemanggil tahu stok server gagal berubah", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: null,
      error: { message: "db fail" } as never,
    } as never);
    await expect(
      applyStokToSupabase([
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: 1 },
      ]),
    ).rejects.toEqual({ message: "db fail" });
  });

  it("melempar error jaringan", async () => {
    vi.mocked(supabase.rpc).mockRejectedValueOnce(new Error("net error"));
    await expect(
      applyStokToSupabase([
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: 1 },
      ]),
    ).rejects.toThrow("net error");
  });

  it("does nothing for empty array", async () => {
    await expect(applyStokToSupabase([])).resolves.toEqual([]);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
});

describe("applyStokLocal", () => {
  beforeEach(async () => {
    await db.stok_warna.clear();
    await db.stok_warna.put({
      kode: "D-01",
      size: "Midi",
      warna: "HITAM",
      gudang: 10,
      cideng: 3,
      tegalgubug: 1,
    });
  });

  it("updates local stok with delta", async () => {
    await applyStokLocal([
      { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -3 },
    ]);
    expect((await db.stok_warna.get(["D-01", "Midi", "HITAM"]))!.gudang).toBe(7);
  });

  it("clamps to 0 when delta exceeds current", async () => {
    await applyStokLocal([
      { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -20 },
    ]);
    expect((await db.stok_warna.get(["D-01", "Midi", "HITAM"]))!.gudang).toBe(0);
  });

  it("does nothing for non-existent row", async () => {
    await expect(
      applyStokLocal([
        { kode: "D-99", size: "Midi", warna: "HITAM", location: "gudang", delta: -1 },
      ]),
    ).resolves.toBeUndefined();
  });

  it("warns but does not throw on db error", async () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const dbSpy = vi.spyOn(db.stok_warna, "get").mockRejectedValueOnce(new Error("db fail"));
    await expect(
      applyStokLocal([
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -1 },
      ]),
    ).resolves.toBeUndefined();
    spy.mockRestore();
    dbSpy.mockRestore();
  });

  it("does nothing for empty array", async () => {
    await expect(applyStokLocal([])).resolves.toBeUndefined();
  });

  it("treats missing location field as 0", async () => {
    await db.stok_warna.put({ kode: "D-02", size: "Gamis", warna: "_", gudang: 5 });
    await applyStokLocal([
      { kode: "D-02", size: "Gamis", warna: "_", location: "cideng", delta: 2 },
    ]);
    expect((await db.stok_warna.get(["D-02", "Gamis", "_"]))!.cideng).toBe(2);
  });
});

describe("waitForPendingInsert", () => {
  it("returns resolved promise for unknown id", async () => {
    await expect(waitForPendingInsert(9999)).resolves.toBeUndefined();
  });
});

describe("insertSaleIdempotent", () => {
  it("insert sukses -> isNew:true", async () => {
    vi.mocked(supabase.from).mockReturnValueOnce(
      makeInsertChain({ data: { id: "sup-1" }, error: null }) as never,
    );
    const result = await insertSaleIdempotent({ client_ref: "ref-1", total: 100 });
    expect(result).toEqual({ id: "sup-1", isNew: true });
  });

  it("tidak memakai upsert onConflict (ditolak index parsial di produksi)", async () => {
    const chain = makeInsertChain({ data: { id: "sup-5" }, error: null });
    (chain as any).upsert = vi.fn();
    vi.mocked(supabase.from).mockReturnValueOnce(chain as never);
    await insertSaleIdempotent({ client_ref: "ref-5", total: 100 });
    expect((chain as any).upsert).not.toHaveBeenCalled();
    expect(chain.insert).toHaveBeenCalledWith({ client_ref: "ref-5", total: 100 });
  });

  it("hanya mengirim kolom tabel sales (status, error_msg, id lokal dibuang)", async () => {
    const chain = makeInsertChain({ data: { id: "sup-6" }, error: null });
    vi.mocked(supabase.from).mockReturnValueOnce(chain as never);
    await insertSaleIdempotent({
      id: 7,
      status: "error",
      error_msg: "x",
      supabase_id: null,
      skip_stok_remote: true,
      client_ref: "ref-6",
      total: 100,
      edit_history: [],
    });
    expect(chain.insert).toHaveBeenCalledWith({
      client_ref: "ref-6",
      total: 100,
      edit_history: [],
    });
  });

  it("client_ref sudah ada (23505) -> ambil id yg ada, isNew:false", async () => {
    vi.mocked(supabase.from as any)
      .mockReturnValueOnce(
        makeInsertChain({ data: null, error: { code: "23505", message: "duplicate" } }),
      )
      .mockReturnValueOnce(
        makeSelectEqMaybeSingleChain({ data: { id: "sup-existing" }, error: null }),
      );
    const result = await insertSaleIdempotent({ client_ref: "ref-2", total: 100 });
    expect(result).toEqual({ id: "sup-existing", isNew: false });
  });

  it("melempar error insert selain duplikat", async () => {
    vi.mocked(supabase.from).mockReturnValueOnce(
      makeInsertChain({ data: null, error: { code: "XX", message: "insert fail" } }) as never,
    );
    await expect(insertSaleIdempotent({ client_ref: "ref-3" })).rejects.toMatchObject({
      message: "insert fail",
    });
  });

  it("melempar error dari select fallback", async () => {
    vi.mocked(supabase.from as any)
      .mockReturnValueOnce(
        makeInsertChain({ data: null, error: { code: "23505", message: "duplicate" } }),
      )
      .mockReturnValueOnce(
        makeSelectEqMaybeSingleChain({ data: null, error: { message: "select fail" } }),
      );
    await expect(insertSaleIdempotent({ client_ref: "ref-4" })).rejects.toMatchObject({
      message: "select fail",
    });
  });
});

describe("saveSaleWithStok", () => {
  const adjs = [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -1 }];

  it("memanggil create_sale_with_stok sekali dgn kolom tabel sales saja", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: { id: "sup-1", is_new: true },
      error: null,
    } as never);
    const res = await saveSaleWithStok({
      id: 5,
      status: "pending",
      error_msg: "x",
      supabase_id: null,
      skip_stok_remote: true,
      client_ref: "r1",
      total: 10,
      stok_adjustments: adjs,
    });
    expect(res).toEqual({ id: "sup-1", isNew: true });
    expect(supabase.rpc).toHaveBeenCalledTimes(1);
    expect(supabase.rpc).toHaveBeenCalledWith("create_sale_with_stok", {
      p_sale: { client_ref: "r1", total: 10, stok_adjustments: adjs },
      p_apply_stok: true,
    });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("applyStok:false diteruskan ke server", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: { id: "sup-1", is_new: true },
      error: null,
    } as never);
    await saveSaleWithStok({ client_ref: "r1", stok_adjustments: adjs }, { applyStok: false });
    expect(vi.mocked(supabase.rpc).mock.calls[0][1].p_apply_stok).toBe(false);
  });

  it("is_new:false dari server -> isNew:false", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: { id: "sup-9", is_new: false },
      error: null,
    } as never);
    expect(await saveSaleWithStok({ client_ref: "r1" })).toEqual({ id: "sup-9", isNew: false });
  });

  it("melempar error server (misal lokasi tidak valid), tidak ada insert terpisah", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: null,
      error: { code: "P0001", message: "Lokasi tidak valid: mars" } as never,
    } as never);
    await expect(saveSaleWithStok({ client_ref: "r1" })).rejects.toEqual({
      code: "P0001",
      message: "Lokasi tidak valid: mars",
    });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("fungsi belum ada di database (PGRST202) -> pakai jalur lama insert lalu potong stok", async () => {
    vi.mocked(supabase.rpc as any)
      .mockResolvedValueOnce({ data: null, error: { code: "PGRST202", message: "not found" } })
      .mockResolvedValueOnce({ data: { success: true }, error: null });
    vi.mocked(supabase.from).mockReturnValueOnce(
      makeInsertChain({ data: { id: "sup-old" }, error: null }) as never,
    );
    expect(await saveSaleWithStok({ client_ref: "r1", stok_adjustments: adjs })).toEqual({
      id: "sup-old",
      isNew: true,
    });
    expect(supabase.rpc).toHaveBeenLastCalledWith("apply_stok_adjustments", {
      p_adjustments: adjs,
    });
  });

  it("jalur lama: applyStok:false -> tidak memotong stok", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST202", message: "not found" } as never,
    } as never);
    vi.mocked(supabase.from).mockReturnValueOnce(
      makeInsertChain({ data: { id: "sup-old" }, error: null }) as never,
    );
    await saveSaleWithStok({ client_ref: "r1", stok_adjustments: adjs }, { applyStok: false });
    expect(supabase.rpc).toHaveBeenCalledTimes(1);
  });
});

describe("updateSaleWithStok", () => {
  it("memanggil update_sale_with_stok dgn id server dan patch", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({ data: { id: "sup-1" }, error: null } as never);
    const patch = { total: 5, stok_adjustments: [] };
    await updateSaleWithStok("sup-1", patch, []);
    expect(supabase.rpc).toHaveBeenCalledWith("update_sale_with_stok", {
      p_id: "sup-1",
      p_patch: patch,
    });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("melempar error dari server", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: null,
      error: { code: "P0002", message: "Transaksi tidak ditemukan di server" } as never,
    } as never);
    await expect(updateSaleWithStok("sup-1", {}, [])).rejects.toThrow("tidak ditemukan");
  });

  it("fungsi belum ada -> update biasa lalu terapkan selisih stok", async () => {
    const diff = [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: 1 }];
    vi.mocked(supabase.rpc as any)
      .mockResolvedValueOnce({ data: null, error: { code: "PGRST202", message: "not found" } })
      .mockResolvedValueOnce({ data: { success: true }, error: null });
    const c = makeChain("select", { data: [{ id: "sup-1" }], error: null });
    vi.mocked(supabase.from).mockReturnValueOnce(c as never);
    await updateSaleWithStok("sup-1", { total: 5 }, diff);
    expect(c.update).toHaveBeenCalledWith({ total: 5 });
    expect(supabase.rpc).toHaveBeenLastCalledWith("apply_stok_adjustments", {
      p_adjustments: diff,
    });
  });

  it("fungsi belum ada & 0 baris berubah -> error", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST202", message: "not found" } as never,
    } as never);
    vi.mocked(supabase.from).mockReturnValueOnce(
      makeChain("select", { data: [], error: null }) as never,
    );
    await expect(updateSaleWithStok("sup-1", {}, [])).rejects.toThrow("0 baris");
  });
});

describe("flushPendingSales", () => {
  it("returns synced:0 errors:0 when no pending", async () => {
    expect(await flushPendingSales()).toEqual({ synced: 0, errors: 0 });
  });

  it("syncs a pending sale lewat satu RPC dan menandai synced", async () => {
    const adjs = [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -1 }];
    const saleId = await db.sales.add({
      status: "pending",
      date: "2026-07-01",
      created_at: "2026-07-01T01:00:00.000Z",
      stok_adjustments: adjs,
      client_ref: "ref-flush-1",
    } as never);
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: { id: "sup-flush-1", is_new: true },
      error: null,
    } as never);
    expect(await flushPendingSales()).toEqual({ synced: 1, errors: 0 });
    expect(supabase.rpc).toHaveBeenCalledTimes(1);
    expect(supabase.rpc).toHaveBeenCalledWith("create_sale_with_stok", {
      p_sale: {
        date: "2026-07-01",
        created_at: "2026-07-01T01:00:00.000Z",
        stok_adjustments: adjs,
        client_ref: "ref-flush-1",
      },
      p_apply_stok: true,
    });
    const local = await db.sales.get(saleId);
    expect(local!.status).toBe("synced");
    expect(local!.supabase_id).toBe("sup-flush-1");
  });

  it("records error status on failure", async () => {
    const saleId = await db.sales.add({
      status: "pending",
      date: "2026-07-01",
      created_at: new Date().toISOString(),
      stok_adjustments: [],
    } as never);
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: null,
      error: { message: "insert fail" } as never,
    } as never);
    const result = await flushPendingSales();
    expect(result.errors).toBe(1);
    const local = await db.sales.get(saleId);
    expect(local!.status).toBe("error");
    expect(local!.error_msg).toBe("insert fail");
  });

  it('baris status "error" dgn client_ref -> gagal lagi -> tetap "error", terhitung di errors', async () => {
    const saleId = await db.sales.add({
      status: "error",
      date: "2026-07-01",
      created_at: new Date().toISOString(),
      stok_adjustments: [],
      client_ref: "ref-retry-2",
    } as never);
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: null,
      error: { code: "08006", message: "masih gagal" } as never,
    } as never);
    const result = await flushPendingSales();
    expect(result.errors).toBe(1);
    expect((await db.sales.get(saleId))!.status).toBe("error");
  });

  it("pembayaran keep (stok sudah dipotong saat terkirim) -> p_apply_stok false", async () => {
    const adjs = [{ kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -1 }];
    await db.sales.add({
      status: "pending",
      date: "2026-07-01",
      created_at: new Date().toISOString(),
      stok_adjustments: adjs,
      client_ref: "ref-keep-1",
      skip_stok_remote: true,
    } as never);
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: { id: "sup-keep-1", is_new: true },
      error: null,
    } as never);
    expect((await flushPendingSales()).synced).toBe(1);
    const args = vi.mocked(supabase.rpc).mock.calls[0][1];
    expect(args.p_apply_stok).toBe(false);
    expect(args.p_sale).not.toHaveProperty("skip_stok_remote");
  });

  describe("meniru database produksi", () => {
    const adjs = [{ kode: "D-88-GEN", size: "Midi", warna: "BIRU", location: "gudang", delta: -3 }];
    const K = "D-88-GEN|Midi|BIRU|gudang";
    let server;
    beforeEach(() => {
      server = makeFakeServer({ [K]: 10 });
      vi.mocked(supabase.rpc as any).mockImplementation(server.rpcImpl);
    });
    afterEach(() => {
      vi.mocked(supabase.rpc as any).mockImplementation(async () => ({
        data: { success: true },
        error: null,
      }));
    });

    async function addPending(extra = {}) {
      return db.sales.add({
        status: "pending",
        date: "2026-12-19",
        created_at: "2026-12-19T09:06:00.000Z",
        type: "sale",
        location: "gudang",
        items: [],
        discount: 0,
        total: 690000,
        stok_adjustments: adjs,
        created_by_email: "dika@deera.id",
        created_by_name: "DIKA",
        client_ref: "ref-mulia",
        ...extra,
      });
    }

    it("server sudah menyimpan tapi respon hilang -> retry tidak dobel, stok dipotong tepat sekali", async () => {
      const saleId = await addPending();
      server.state.failNext = "after";
      expect(await flushPendingSales()).toEqual({ synced: 0, errors: 1 });
      expect(server.sales).toHaveLength(1);
      expect(server.stok[K]).toBe(7);

      expect(await flushPendingSales()).toEqual({ synced: 1, errors: 0 });
      expect(server.sales).toHaveLength(1);
      expect(server.stok[K]).toBe(7);
      const local = await db.sales.get(saleId);
      expect(local!.status).toBe("synced");
      expect(local!.supabase_id).toBe(server.sales[0].id);
    });

    it("sinyal putus sebelum sampai server -> tidak ada yg tersimpan, retry menyimpan penjualan + stok", async () => {
      await addPending();
      server.state.failNext = "before";
      expect(await flushPendingSales()).toEqual({ synced: 0, errors: 1 });
      expect(server.sales).toHaveLength(0);
      expect(server.stok[K]).toBe(10);

      expect(await flushPendingSales()).toEqual({ synced: 1, errors: 0 });
      expect(server.sales).toHaveLength(1);
      expect(server.stok[K]).toBe(7);
    });

    it("potong stok ditolak server -> penjualan juga tidak tersimpan (tidak ada lagi penjualan tanpa potong stok)", async () => {
      const saleId = await addPending({ stok_adjustments: [{ ...adjs[0], location: "mars" }] });
      expect(await flushPendingSales()).toEqual({ synced: 0, errors: 1 });
      expect(server.sales).toHaveLength(0);
      expect(server.stok[K]).toBe(10);
      expect((await db.sales.get(saleId))!.error_msg).toContain("Lokasi tidak valid");
    });

    it("transaksi gagal sync yg sudah diedit (ada error_msg & edit_history) masuk sekali", async () => {
      const saleId = await addPending({
        status: "error",
        error_msg: "gagal lama",
        edit_history: [
          { at: "2026-12-19T09:17:00.000Z", by: "dika@deera.id", note: "Edit transaksi" },
        ],
      });
      expect(await flushPendingSales()).toEqual({ synced: 1, errors: 0 });
      expect(server.sales).toHaveLength(1);
      expect(server.sales[0]).not.toHaveProperty("error_msg");
      expect(server.stok[K]).toBe(7);

      await db.sales.update(saleId, { status: "error" });
      expect(await flushPendingSales()).toEqual({ synced: 1, errors: 0 });
      expect(server.sales).toHaveLength(1);
      expect(server.stok[K]).toBe(7);
    });

    it("edit lalu hapus di server mengembalikan stok sesuai yg tersimpan di server", async () => {
      await addPending();
      await flushPendingSales();
      const id = server.sales[0].id;
      await updateSaleWithStok(
        id,
        { total: 230000, stok_adjustments: [{ ...adjs[0], delta: -1 }] },
        [],
      );
      expect(server.stok[K]).toBe(9);
      await deleteSaleFromSupabase({ supabase_id: id, stok_adjustments: [] } as never);
      expect(server.sales).toHaveLength(0);
      expect(server.stok[K]).toBe(10);
    });
  });

  describe("meniru database produksi SEBELUM migrasi (fallback)", () => {
    let fake;
    beforeEach(() => {
      fake = makeFakeSalesTable();
      vi.mocked(supabase.from as any).mockImplementation(fake.fromImpl);
      vi.mocked(supabase.rpc as any).mockImplementation(async (name) =>
        (name as never) === "apply_stok_adjustments"
          ? { data: { success: true }, error: null }
          : { data: null, error: { code: "PGRST202", message: "not found" } },
      );
    });
    afterEach(() => {
      vi.mocked(supabase.from as any).mockImplementation(() => (supabase as any)._chain);
      vi.mocked(supabase.rpc as any).mockImplementation(async () => ({
        data: { success: true },
        error: null,
      }));
    });

    it("tetap tersimpan sekali dan stok dipotong sekali", async () => {
      const adjs = [
        { kode: "D-88-GEN", size: "Midi", warna: "BIRU", location: "gudang", delta: -3 },
      ];
      const saleId = await db.sales.add({
        status: "error",
        error_msg: "x",
        date: "2026-12-19",
        created_at: "2026-12-19T09:06:00.000Z",
        total: 1,
        stok_adjustments: adjs,
        client_ref: "ref-fb",
      } as never);
      expect(await flushPendingSales()).toEqual({ synced: 1, errors: 0 });
      expect(fake.rows).toHaveLength(1);
      const stokCalls = () =>
        vi.mocked(supabase.rpc).mock.calls.filter((c) => c[0] === "apply_stok_adjustments").length;
      expect(stokCalls()).toBe(1);

      await db.sales.update(saleId, { status: "error" });
      expect(await flushPendingSales()).toEqual({ synced: 1, errors: 0 });
      expect(fake.rows).toHaveLength(1);
      expect(stokCalls()).toBe(1);
    });

    it("insertSaleIdempotent dua kali dgn client_ref sama -> satu baris saja", async () => {
      const first = await insertSaleIdempotent({
        client_ref: "ref-x",
        total: 1,
        status: "pending",
      });
      const second = await insertSaleIdempotent({ client_ref: "ref-x", total: 1, error_msg: "x" });
      expect(first).toEqual({ id: "sup-1", isNew: true });
      expect(second).toEqual({ id: "sup-1", isNew: false });
      expect(fake.rows).toHaveLength(1);
    });
  });

  it('baris status "error" TANPA client_ref (sebelum fix idempotency) -> TIDAK diretry otomatis', async () => {
    const saleId = await db.sales.add({
      status: "error",
      date: "2026-07-01",
      created_at: new Date().toISOString(),
      stok_adjustments: [],
      error_msg: "gagal lama, tanpa client_ref",
    } as never);
    const result = await flushPendingSales();
    expect(result).toEqual({ synced: 0, errors: 0 });
    expect(supabase.rpc).not.toHaveBeenCalled();
    expect((await db.sales.get(saleId))!.status).toBe("error");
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
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
    await expect(syncSalesForRange("2026-07-01", "2026-07-01", "a@b.com")).resolves.toBeUndefined();
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("adds new remote sales when from===to", async () => {
    vi.mocked(supabase.from).mockReturnValue(
      makeChain("eq", { data: [{ id: "sup-r1", date: "2026-07-04" }], error: null }) as never,
    );
    await syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com");
    expect(await db.sales.where("supabase_id").equals("sup-r1").first()).toBeDefined();
  });

  it("uses gte/lte when from!==to", async () => {
    const c = makeChain("lte", { data: [], error: null });
    vi.mocked(supabase.from).mockReturnValue(c as never);
    await syncSalesForRange("2026-07-01", "2026-07-04", "a@b.com");
    expect(c.gte).toHaveBeenCalledWith("date", "2026-07-01");
  });

  it("skips sale in deletedIds", async () => {
    markSaleDeleted("sup-skip-1");
    vi.mocked(supabase.from).mockReturnValue(
      makeChain("eq", { data: [{ id: "sup-skip-1", date: "2026-07-04" }], error: null }) as never,
    );
    await syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com");
    expect(await db.sales.where("supabase_id").equals("sup-skip-1").first()).toBeUndefined();
  });

  it("skips sale already in local db", async () => {
    await db.sales.add({
      status: "synced",
      supabase_id: "sup-dup",
      date: "2026-07-04",
      created_at: new Date().toISOString(),
    } as never);
    vi.mocked(supabase.from).mockReturnValue(
      makeChain("eq", { data: [{ id: "sup-dup", date: "2026-07-04" }], error: null }) as never,
    );
    await syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com");
    expect(await db.sales.where("supabase_id").equals("sup-dup").toArray()).toHaveLength(1);
  });

  it("deletes local sale gone from supabase", async () => {
    const localId = await db.sales.add({
      status: "synced",
      supabase_id: "sup-gone",
      date: "2026-07-04",
      created_at: new Date().toISOString(),
    } as never);
    vi.mocked(supabase.from).mockReturnValue(makeChain("eq", { data: [], error: null }) as never);
    await syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com");
    expect(await db.sales.get(localId))!.toBeUndefined();
  });

  it("returns early when data null or error", async () => {
    vi.mocked(supabase.from).mockReturnValue(
      makeChain("eq", { data: null, error: { message: "fail" } }) as never,
    );
    await expect(syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com")).resolves.toBeUndefined();
  });

  it("warns but does not throw on exception", async () => {
    vi.mocked(supabase.from).mockReturnValue({
      eq: vi.fn().mockRejectedValue(new Error("crash")) as never,
    } as never);
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(syncSalesForRange("2026-07-04", "2026-07-04", "a@b.com")).resolves.toBeUndefined();
    spy.mockRestore();
  });
});

describe("deleteSaleFromSupabase", () => {
  it("throws when offline", async () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
    await expect(deleteSaleFromSupabase({ supabase_id: "sup-1" } as never)).rejects.toThrow(
      "koneksi",
    );
  });

  it("menghapus + mengembalikan stok lewat satu RPC delete_sale_with_stok", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({ data: { id: "sup-1" }, error: null } as never);
    await expect(
      deleteSaleFromSupabase({
        supabase_id: "sup-1",
        stok_adjustments: [
          { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -2 },
        ],
      } as never),
    ).resolves.toBeUndefined();
    expect(supabase.rpc).toHaveBeenCalledTimes(1);
    expect(supabase.rpc).toHaveBeenCalledWith("delete_sale_with_stok", { p_id: "sup-1" });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("melempar error dari server", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: null,
      error: { code: "P0002", message: "Transaksi tidak ditemukan di server" } as never,
    } as never);
    await expect(
      deleteSaleFromSupabase({ supabase_id: "sup-1", stok_adjustments: [] } as never),
    ).rejects.toThrow("tidak ditemukan");
  });

  it("skips supabase call when no supabase_id", async () => {
    await expect(
      deleteSaleFromSupabase({ supabase_id: null, stok_adjustments: [] } as never),
    ).resolves.toBeUndefined();
    expect(supabase.from).not.toHaveBeenCalled();
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  describe("fungsi belum ada di database (fallback jalur lama)", () => {
    beforeEach(() => {
      vi.mocked(supabase.rpc).mockResolvedValueOnce({
        data: null,
        error: { code: "PGRST202", message: "not found" } as never,
      } as never);
    });

    it("deletes successfully returning 1 row", async () => {
      vi.mocked(supabase.from).mockReturnValue(
        makeChain("select", { data: [{ id: "sup-1" }], error: null }) as never,
      );
      await expect(
        deleteSaleFromSupabase({ supabase_id: "sup-1", stok_adjustments: [] } as never),
      ).resolves.toBeUndefined();
    });

    it("throws when supabase returns error", async () => {
      vi.mocked(supabase.from).mockReturnValue(
        makeChain("select", { data: null, error: { message: "rls denied" } }) as never,
      );
      await expect(
        deleteSaleFromSupabase({ supabase_id: "sup-1", stok_adjustments: [] } as never),
      ).rejects.toThrow("rls denied");
    });

    it("throws when 0 rows deleted", async () => {
      vi.mocked(supabase.from).mockReturnValue(
        makeChain("select", { data: [], error: null }) as never,
      );
      await expect(
        deleteSaleFromSupabase({ supabase_id: "sup-1", stok_adjustments: [] } as never),
      ).rejects.toThrow("0 baris");
    });

    it("reverses stok after delete", async () => {
      vi.mocked(supabase.from).mockReturnValueOnce(
        makeChain("select", { data: [{ id: "sup-2" }], error: null }) as never,
      );
      await deleteSaleFromSupabase({
        supabase_id: "sup-2",
        stok_adjustments: [
          { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -2 },
        ],
      } as never);
      expect(supabase.rpc).toHaveBeenLastCalledWith("apply_stok_adjustments", {
        p_adjustments: [
          { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: 2 },
        ],
      });
    });
  });
});

describe("syncPelanggan", () => {
  it("fetches and stores pelanggan", async () => {
    const pelanggan = [{ id: "p1", nama: "Budi", no_hp: "081", updated_at: "2026-01-01" }];
    vi.mocked(supabase.from).mockReturnValue(
      makeChain("order", { data: pelanggan, error: null }) as never,
    );
    expect(await syncPelanggan()).toEqual(pelanggan);
    expect(await db.pelanggan.toArray()).toHaveLength(1);
  });

  it("returns [] when data null", async () => {
    vi.mocked(supabase.from).mockReturnValue(
      makeChain("order", { data: null, error: null }) as never,
    );
    expect(await syncPelanggan()).toEqual([]);
  });

  it("warns and returns [] on error", async () => {
    vi.mocked(supabase.from).mockReturnValue(
      makeChain("order", { data: null, error: { message: "pel fail" } }) as never,
    );
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await syncPelanggan()).toEqual([]);
    spy.mockRestore();
  });
});

describe("initSync", () => {
  it("returns early when offline", async () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
    await expect(initSync()).resolves.toBeUndefined();
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("calls syncProducts syncStok syncPelanggan and flushPendingSales", async () => {
    vi.mocked(supabase.from as any)
      .mockReturnValueOnce(makeDoubleOrderChain({ data: [], error: null }))
      .mockReturnValueOnce(makeStokChain(() => Promise.resolve({ data: [], error: null })))
      .mockReturnValueOnce(makeChain("order", { data: [], error: null }));
    await initSync();
    expect(supabase.from).toHaveBeenCalledTimes(3);
  });
});
