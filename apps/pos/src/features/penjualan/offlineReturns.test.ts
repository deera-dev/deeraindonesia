import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "kasir@test.com" } }),
  displayName: () => "KASIR",
}));

import { createPosServer } from "../../../../../test/helpers/posServer";
import { db, type LocalSale } from "../../lib/db";
import { flushPendingSales, syncPelanggan } from "../../lib/sync";
import { buildReturView } from "../../shared/lib/returUtils";
import { returPartOf, startRetur, withWarnaQty } from "../daftar-penjualan/returDraft";
import { addPelangganOnPhone } from "../pelanggan/api";
import { loadReturnableSales } from "../pelanggan/hooks";
import { loadSaleForEdit, useCreateReturs, useCreateSale, useUpdateSale } from "./index";

const STOCK = "D-01|Midi|HITAM|cideng";
const itemOf = (qty: number) => ({
  kode: "D-01",
  size: "Midi",
  harga: 100000,
  qty: null,
  warna: [{ nama: "HITAM", qty }],
});
let server: ReturnType<typeof createPosServer>;

function setConnected(value: boolean) {
  Object.defineProperty(navigator, "onLine", { value, writable: true, configurable: true });
  server.state.reachable = value;
}
async function sync() {
  setConnected(true);
  await syncPelanggan();
  return flushPendingSales();
}
const hook = <T>(use: () => T) => renderHook(() => use()).result.current;
const localSales = () => db.sales.filter((s) => s.type !== "retur").toArray();

async function sell(qty: number, pelangganId: string | null) {
  const id = await hook(useCreateSale)({
    items: [itemOf(qty)] as never,
    total: qty * 100000,
    buyerName: "BU ANI",
    pelangganId,
    location: "cideng",
  });
  return (await db.sales.get(id)) as LocalSale;
}

const onePieceOf = (sale: LocalSale) =>
  returPartOf(withWarnaQty(startRetur(buildReturView([sale]).viewOf(sale)), 0, 0, 1));

/** What the old version left behind: refused for its buyer, who is gone from the phone. */
const stuck = (qty: number, pelanggan_id: string): LocalSale =>
  ({
    date: "2026-12-28",
    created_at: `2026-12-28T0${qty}:00:00.000Z`,
    type: "sale",
    location: "cideng",
    buyer_name: "BU ANI",
    buyer_hp: null,
    pelanggan_id,
    items: [itemOf(qty)],
    discount: 0,
    total: qty * 100000,
    stok_adjustments: [
      { kode: "D-01", size: "Midi", warna: "HITAM", location: "cideng", delta: -qty },
    ],
    status: "error",
    error_msg: "sales_pelanggan_id_fkey",
    client_ref: crypto.randomUUID(),
  }) as unknown as LocalSale;

/** Everything arrived once, for one customer. */
async function expectArrived(totals: number[], stock: number) {
  const [customers, sales] = [await server.store.listPelanggan(), await server.store.listSales()];
  expect(customers.map((p) => p.nama)).toEqual(["BU ANI"]);
  expect(sales.map((s) => s.total).sort((a, b) => a - b)).toEqual(totals);
  expect(new Set(sales.map((s) => s.pelanggan_id))).toEqual(new Set([customers[0].id]));
  expect(await server.store.stockOf(STOCK)).toBe(stock);
  const mine = await db.sales.toArray();
  expect(mine.map((s) => s.status)).toEqual(totals.map(() => "synced"));
  expect(new Set(mine.map((s) => s.pelanggan_id))).toEqual(new Set([customers[0].id]));
}

beforeEach(async () => {
  await Promise.all([db.sales.clear(), db.pelanggan.clear(), db.stok_warna.clear()]);
  await db.stok_warna.put({ kode: "D-01", size: "Midi", warna: "HITAM", cideng: 50 } as never);
  server = createPosServer();
  vi.stubGlobal("fetch", server.fetch);
});
afterEach(() => {
  setConnected(true);
  vi.unstubAllGlobals();
});

describe("a buyer made offline", () => {
  it("sales, an edit and a combined return made offline arrive once, for one customer", async () => {
    setConnected(false);
    const buyer = await addPelangganOnPhone({ nama: "BU ANI" });
    const first = await sell(3, buyer.id);
    const second = await sell(2, buyer.id);
    const loaded = (await loadSaleForEdit(first)) as LocalSale;
    await hook(useUpdateSale)({ ...loaded, items: [itemOf(4)] as never });

    const { sales } = await loadReturnableSales(second);
    expect(sales.map((s) => s.total).sort()).toEqual([200000, 400000]);
    await hook(useCreateReturs)(sales.map(onePieceOf));
    expect(await sync()).toEqual({ synced: 4, errors: 0 });
    expect(await sync()).toEqual({ synced: 0, errors: 0 });

    await expectArrived([100000, 100000, 200000, 400000], 50 - 4 - 2 + 2);
    expect(await db.stok_warna.get(["D-01", "Midi", "HITAM"])).toMatchObject({ cideng: 46 });
    const kept = await server.store.listSales();
    expect(kept.find((s) => s.total === 400000).edit_history).toHaveLength(1);
  });

  it("a combined return of sales the old version left stuck", async () => {
    setConnected(true);
    const lostId = crypto.randomUUID();
    await db.sales.bulkAdd([stuck(3, lostId), stuck(2, lostId)]);
    await hook(useCreateReturs)((await localSales()).map(onePieceOf));
    expect((await db.sales.toArray()).map((s) => s.status)).toEqual([
      "error",
      "error",
      "synced",
      "synced",
    ]);
    expect(await sync()).toEqual({ synced: 2, errors: 0 });
    await expectArrived([100000, 100000, 200000, 300000], 50 - 3 - 2 + 2);
  });

  it("a return whose answer gets lost is not recorded twice", async () => {
    setConnected(true);
    const lostId = crypto.randomUUID();
    await db.sales.bulkAdd([stuck(3, lostId), stuck(2, lostId)]);
    let answersToLose = 1;
    server.state.loseAnswer = ((r: { path: string }) =>
      r.path.endsWith("/rpc/create_sale_with_stok") && answersToLose-- > 0) as never;
    await hook(useCreateReturs)((await localSales()).map(onePieceOf));
    await sync();
    await expectArrived([100000, 100000, 200000, 300000], 50 - 3 - 2 + 2);
  });

  it("still finds the buyer's sales when their id changed while the page was open", async () => {
    setConnected(true);
    await server.store.insertPelanggan({ nama: "BU ANI", no_hp: null, alamat: null });
    const lostId = crypto.randomUUID();
    await db.sales.bulkAdd([stuck(3, lostId), stuck(2, lostId)]);
    const [shown] = (await localSales()) as [LocalSale];
    await sync();
    expect((await loadReturnableSales(shown)).sales).toHaveLength(2);
    await hook(useCreateReturs)([onePieceOf(shown)]);
    await sync();
    await expectArrived([100000, 200000, 300000], 50 - 3 - 2 + 1);
  });
});
