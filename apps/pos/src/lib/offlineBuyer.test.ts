import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "kasir@test.com" } }),
  displayName: () => "KASIR",
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

import { createPosServer } from "../../../../test/helpers/posServer";
import { useCheckout } from "../features/kasir/hooks";
import { addPelanggan, deletePelanggan, updatePelanggan } from "../features/pelanggan/api";
import { useCreateRetur } from "../features/penjualan/hooks";
import { db } from "./db";
import { flushPendingSales, syncPelanggan, syncSalesForRange } from "./sync";

const STOCK = "D-01|Midi|HITAM|cideng";
const ITEM = {
  kode: "D-01",
  size: "Midi",
  harga: 100000,
  qty: null,
  warna: [{ nama: "HITAM", qty: 1 }],
};
let server;

function setOnline(value: boolean) {
  Object.defineProperty(navigator, "onLine", { value, writable: true, configurable: true });
}
function goOffline() {
  setOnline(false);
  server.state.reachable = false;
}
/** The connection is back; same order as the app's own sync. */
async function goOnline() {
  setOnline(true);
  server.state.reachable = true;
  await syncPelanggan();
  return flushPendingSales();
}

async function sell(buyerName: string, buyerHp = "") {
  const { result, unmount } = renderHook(() =>
    useCheckout({
      cart: {
        cart: [ITEM],
        total: 100000,
        diskon: 0,
        subtotal: 100000,
        getPayloadItems: () => [ITEM],
        resetCart: () => {},
      } as never,
      location: "cideng",
      buyerName,
      buyerHp,
      pelangganId: null,
      setPelangganId: () => {},
    }),
  );
  await act(async () => {
    await result.current.bayar();
  });
  unmount();
}

beforeEach(async () => {
  await Promise.all([db.sales.clear(), db.pelanggan.clear(), db.stok_warna.clear()]);
  server = createPosServer();
  vi.stubGlobal("fetch", server.fetch);
  setOnline(true);
});
afterEach(() => {
  setOnline(true);
});

const isSale = (r) => r.path.endsWith("/rpc/create_sale_with_stok");
const isNewBuyer = (r) => r.path.endsWith("/rest/v1/pelanggan") && r.method === "POST";
/** Loses the answer of the first request that matches. */
function loseAnswerOnce(matches) {
  let lost = false;
  server.state.loseAnswer = (r) => {
    if (lost || !matches(r)) return false;
    lost = true;
    return true;
  };
}
async function clearPhone() {
  await Promise.all([db.sales.clear(), db.pelanggan.clear()]);
}
/** What the old version left behind: the sale refused, its buyer gone from the phone. */
function stuckSale(fields) {
  return {
    date: "2026-12-28",
    created_at: "2026-12-28T03:00:00.000Z",
    type: "sale",
    location: "cideng",
    buyer_hp: null,
    items: [ITEM],
    discount: 0,
    total: 100000,
    stok_adjustments: [
      { kode: "D-01", size: "Midi", warna: "HITAM", location: "cideng", delta: -1 },
    ],
    status: "error",
    error_msg:
      'insert or update on table "sales" violates foreign key constraint "sales_pelanggan_id_fkey"',
    client_ref: crypto.randomUUID(),
    pelanggan_id: crypto.randomUUID(),
    ...fields,
  };
}

describe("a sale made offline for a new buyer", () => {
  it("reaches the server with its buyer once the phone is online", async () => {
    goOffline();
    await sell("BU SARI", "0812");
    expect(await goOnline()).toEqual({ synced: 1, errors: 0 });

    const [buyer] = await server.store.listPelanggan();
    expect(buyer).toMatchObject({ nama: "BU SARI", no_hp: "0812" });
    const sales = await server.store.listSales();
    expect(sales).toHaveLength(1);
    expect(sales[0]).toMatchObject({ buyer_name: "BU SARI", pelanggan_id: buyer.id });
    expect(await server.store.stockOf(STOCK)).toBe(49);
    expect(await db.sales.toArray()).toMatchObject([{ status: "synced", error_msg: null }]);
    expect((await db.pelanggan.toArray())[0].sync_state).toBeUndefined();
    expect(await server.store.listHistory()).toMatchObject([{ p_action: "pelanggan-tambah" }]);
  });

  it("adds the buyer once for several sales", async () => {
    goOffline();
    await sell("BU SARI");
    await sell("BU SARI");
    expect((await goOnline()).synced).toBe(2);
    const [buyer, ...others] = await server.store.listPelanggan();
    expect(others).toEqual([]);
    expect((await server.store.listSales()).map((s) => s.pelanggan_id)).toEqual([
      buyer.id,
      buyer.id,
    ]);
  });

  it("adds the buyer once when two phones made the same name", async () => {
    goOffline();
    await sell("BU SARI");
    await goOnline();
    await clearPhone();
    goOffline();
    await sell("Bu Sari", "0812");
    await goOnline();
    const buyers = await server.store.listPelanggan();
    expect(buyers).toHaveLength(1);
    expect(buyers[0]).toMatchObject({ nama: "BU SARI", no_hp: "0812" });
    expect(new Set((await server.store.listSales()).map((s) => s.pelanggan_id)).size).toBe(1);
    expect((await db.sales.toArray())[0].pelanggan_id).toBe(buyers[0].id);
  });

  it("uses a buyer the server already has, and keeps their phone number", async () => {
    const known = await server.store.insertPelanggan({ nama: "Bu Sari", no_hp: "+62812" });
    goOffline();
    await sell("BU SARI", "0812");
    await goOnline();
    expect(await server.store.listPelanggan()).toMatchObject([{ id: known.id, no_hp: "+62812" }]);
    expect((await server.store.listSales())[0].pelanggan_id).toBe(known.id);
  });

  it("keeps two people with one name apart when their numbers differ", async () => {
    await server.store.insertPelanggan({ nama: "BU SARI", no_hp: "0811" });
    goOffline();
    await sell("BU SARI", "0812");
    await goOnline();
    expect((await server.store.listPelanggan()).map((p) => p.no_hp)).toEqual(["0811", "0812"]);
  });

  it("sends a name with characters that mean something in a search", async () => {
    await server.store.insertPelanggan({ nama: "TOKO 1000 JAYA" });
    goOffline();
    await sell("TOKO 100% JAYA");
    expect((await goOnline()).synced).toBe(1);
    expect(await server.store.listPelanggan()).toHaveLength(2);
  });
});

describe("sales the old version could not send", () => {
  it("go out by themselves, each once, with one buyer for one name", async () => {
    await db.sales.bulkAdd([
      stuckSale({ buyer_name: "BU SARI", buyer_hp: "0812" }),
      stuckSale({ buyer_name: "bu sari" }),
      stuckSale({ buyer_name: "PAK BUDI" }),
    ] as never);
    expect(await goOnline()).toEqual({ synced: 3, errors: 0 });
    expect(await goOnline()).toEqual({ synced: 0, errors: 0 });

    expect((await server.store.listPelanggan()).map((p) => p.nama)).toEqual([
      "BU SARI",
      "PAK BUDI",
    ]);
    const sales = await server.store.listSales();
    expect(sales.map((s) => s.buyer_name)).toEqual(["BU SARI", "bu sari", "PAK BUDI"]);
    expect(sales[0].pelanggan_id).toBe(sales[1].pelanggan_id);
    expect(sales.every((s) => s.pelanggan_id)).toBe(true);
    expect(await server.store.stockOf(STOCK)).toBe(47);
    expect((await db.sales.toArray()).map((s) => s.status)).toEqual(["synced", "synced", "synced"]);
  });

  it("include sales from before client_ref, but only when the buyer was the reason", async () => {
    await db.sales.bulkAdd([
      stuckSale({ buyer_name: "BU SARI", client_ref: undefined }),
      stuckSale({ buyer_name: "PAK BUDI", client_ref: undefined, error_msg: "timeout" }),
    ] as never);
    loseAnswerOnce(isSale);
    expect(await goOnline()).toEqual({ synced: 0, errors: 1 });
    // The lost answer replaced the reason; the client_ref given before sending still finds it.
    expect(await goOnline()).toEqual({ synced: 1, errors: 0 });
    expect(await server.store.listSales()).toMatchObject([{ buyer_name: "BU SARI" }]);
    expect(await server.store.stockOf(STOCK)).toBe(49);
  });

  it("go out without a customer when the sale has no name", async () => {
    await db.sales.add(stuckSale({ buyer_name: null }) as never);
    expect((await goOnline()).synced).toBe(1);
    expect((await server.store.listSales())[0].pelanggan_id).toBeNull();
    expect(await server.store.listPelanggan()).toEqual([]);
  });
});

describe("a buyer never blocks or loses a sale", () => {
  it("sends the sale with only the name when the server refuses the buyer", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    goOffline();
    await sell("BU SARI");
    server.state.refuse = (r) =>
      isNewBuyer(r) ? { status: 403, body: { code: "42501", message: "denied" } } : null;
    expect(await goOnline()).toEqual({ synced: 1, errors: 0 });
    expect(await server.store.listSales()).toMatchObject([
      { buyer_name: "BU SARI", pelanggan_id: null },
    ]);
    expect(await server.store.stockOf(STOCK)).toBe(49);
    expect(await db.pelanggan.toArray()).toMatchObject([{ nama: "BU SARI", sync_state: "new" }]);
  });

  it("sends a sale whose buyer was deleted from another phone", async () => {
    const buyer = await server.store.insertPelanggan({ nama: "BU SARI", no_hp: null });
    await syncPelanggan();
    goOffline();
    await sell("BU SARI");
    await server.store.deletePelanggan(buyer.id);
    expect((await goOnline()).synced).toBe(1);
    expect(await server.store.listSales()).toMatchObject([{ buyer_name: "BU SARI" }]);
  });

  it("carries on after the connection drops between the buyer and the sale", async () => {
    goOffline();
    await sell("BU SARI");
    server.state.loseAnswer = isNewBuyer;
    await goOnline();
    server.state.loseAnswer = () => false;
    await goOnline();
    expect(await server.store.listPelanggan()).toHaveLength(1);
    expect(await server.store.listSales()).toHaveLength(1);
    expect(await server.store.stockOf(STOCK)).toBe(49);
  });

  it("records a sale once when its answer gets lost", async () => {
    goOffline();
    await sell("BU SARI");
    loseAnswerOnce(isSale);
    expect((await goOnline()).errors).toBe(1);
    const [{ date }] = await db.sales.toArray();
    await syncSalesForRange(date, date);
    expect(await goOnline()).toEqual({ synced: 0, errors: 0 });
    expect(await server.store.listSales()).toHaveLength(1);
    expect(await server.store.stockOf(STOCK)).toBe(49);
    expect(await db.sales.toArray()).toMatchObject([{ status: "synced", error_msg: null }]);
  });

  it("records everything once when two syncs run at the same time", async () => {
    goOffline();
    await sell("BU SARI");
    await sell("PAK BUDI");
    await Promise.all([goOnline(), goOnline()]);
    expect(await server.store.listPelanggan()).toHaveLength(2);
    expect(await server.store.listSales()).toHaveLength(2);
    expect(await server.store.stockOf(STOCK)).toBe(48);
    expect((await db.sales.toArray()).map((s) => s.status)).toEqual(["synced", "synced"]);
  });

  it("keeps a sent sale sent when a slower attempt fails afterwards", async () => {
    await db.sales.add(stuckSale({ buyer_name: "A", pelanggan_id: null }) as never);
    server.state.loseAnswer = isSale;
    const { createSale } = server.store;
    server.store.createSale = async (...args) => {
      const saved = await createSale(...args);
      await db.sales.toCollection().modify({ status: "synced", supabase_id: saved.id });
      return saved;
    };
    expect(await flushPendingSales()).toEqual({ synced: 0, errors: 0 });
    expect((await db.sales.toArray())[0].status).toBe("synced");
  });

  it("does not send a sale that was deleted while others were going out", async () => {
    const [first, second] = [stuckSale({ buyer_name: "A" }), stuckSale({ buyer_name: "B" })];
    await db.sales.add(first as never);
    const secondId = await db.sales.add(second as never);
    server.state.refuse = (r) => {
      if (isSale(r)) void db.sales.delete(secondId);
      return null;
    };
    await goOnline();
    expect((await server.store.listSales()).map((s) => s.buyer_name)).toEqual(["A"]);
  });

  it("keeps sale and buyer when the phone only thinks it is online", async () => {
    server.state.reachable = false;
    await sell("BU SARI", "0812");
    expect(await db.sales.toArray()).toMatchObject([{ status: "pending", buyer_name: "BU SARI" }]);
    expect(await flushPendingSales({ olderThanMs: 60_000 })).toEqual({ synced: 0, errors: 0 });
    server.state.reachable = true;
    expect((await flushPendingSales()).synced).toBe(1);
    expect((await server.store.listSales())[0].pelanggan_id).toBe(
      (await server.store.listPelanggan())[0].id,
    );
  });

  it("sends an online sale for a new buyer straight away", async () => {
    await sell("BU SARI", "0812");
    expect(await db.sales.toArray()).toMatchObject([{ status: "synced" }]);
    expect(await server.store.listPelanggan()).toHaveLength(1);
    expect(server.state.requests.filter(isSale)).toHaveLength(1);
  });

  it("sends a return of an offline sale with the same buyer", async () => {
    goOffline();
    await sell("BU SARI");
    const [sale] = await db.sales.toArray();
    const { result } = renderHook(() => useCreateRetur());
    await result.current({ originalSale: sale, items: [ITEM] as never, total: 100000 });
    expect((await goOnline()).synced).toBe(2);
    const sales = await server.store.listSales();
    expect(sales.map((s) => s.type).sort()).toEqual(["retur", "sale"]);
    expect(sales[0].pelanggan_id).toBe(sales[1].pelanggan_id);
    expect(await server.store.listPelanggan()).toHaveLength(1);
    expect(await server.store.stockOf(STOCK)).toBe(50);
  });
});

describe("customers changed offline on the customers page", () => {
  it("sends a customer added offline, without any sale", async () => {
    goOffline();
    const row = await addPelanggan({ nama: "SARI", no_hp: "0812", alamat: "Solo" });
    await updatePelanggan(row.id, { nama: "SARI DEWI", no_hp: "0812", alamat: "Solo" });
    await goOnline();
    expect(await server.store.listPelanggan()).toMatchObject([
      { id: row.id, nama: "SARI DEWI", no_hp: "0812", alamat: "Solo" },
    ]);
    expect(await db.pelanggan.toArray()).toHaveLength(1);
  });

  it("sends a change made offline instead of dropping it", async () => {
    const { id } = await server.store.insertPelanggan({ nama: "SARI", no_hp: null, alamat: null });
    await syncPelanggan();
    goOffline();
    await updatePelanggan(id, { nama: "SARI", no_hp: "0812" });
    await goOnline();
    expect(await server.store.listPelanggan()).toMatchObject([{ id, no_hp: "0812" }]);
    expect((await db.pelanggan.get(id))!.sync_state).toBeUndefined();
  });

  it("keeps what is not sent yet when only the list can be read", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    goOffline();
    await addPelanggan({ nama: "SARI" });
    server.state.refuse = (r) =>
      isNewBuyer(r) ? { status: 500, body: { code: "XX000", message: "down" } } : null;
    await goOnline();
    expect(await db.pelanggan.toArray()).toMatchObject([{ nama: "SARI", sync_state: "new" }]);
  });

  it("keeps a new customer when the phone only thinks it is online", async () => {
    server.state.reachable = false;
    expect(await addPelanggan({ nama: "SARI" })).toMatchObject({ sync_state: "new" });
    await goOnline();
    expect(await server.store.listPelanggan()).toHaveLength(1);
  });

  it("refuses to delete a customer offline unless only this phone has them", async () => {
    const { id } = await server.store.insertPelanggan({ nama: "SARI" });
    await syncPelanggan();
    goOffline();
    await expect(deletePelanggan(id)).rejects.toThrow("Tidak ada koneksi internet");
    const mine = await addPelanggan({ nama: "BUDI" });
    await deletePelanggan(mine.id);
    expect((await db.pelanggan.toArray()).map((p) => p.nama)).toEqual(["SARI"]);
  });
});
