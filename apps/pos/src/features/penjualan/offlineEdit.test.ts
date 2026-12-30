import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "kasir@test.com" } }),
  displayName: () => "KASIR",
}));

import { createPosServer } from "../../../../../test/helpers/posServer";
import { db, type LocalSale } from "../../lib/db";
import { flushPendingSales, syncPelanggan } from "../../lib/sync";
import { addPelangganOnPhone } from "../pelanggan/api";
import { loadSaleForEdit, useCreateSale, useUpdateSale } from "./index";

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

it("an edit made offline to a new buyer's sale arrives with the sale", async () => {
  setConnected(false);
  const buyer = await addPelangganOnPhone({ nama: "BU ANI" });
  const loaded = (await loadSaleForEdit(await sell(3, buyer.id))) as LocalSale;
  await hook(useUpdateSale)({ ...loaded, items: [itemOf(4)] as never });
  expect(await sync()).toEqual({ synced: 1, errors: 0 });

  const [customer] = await server.store.listPelanggan();
  const sales = await server.store.listSales();
  expect(sales).toMatchObject([{ total: 400000, pelanggan_id: customer.id }]);
  expect(sales[0].edit_history).toHaveLength(1);
  expect(await server.store.stockOf(STOCK)).toBe(46);
});

it("an edit made while the first answer was lost survives an edit from the customer history", async () => {
  setConnected(true);
  let answersToLose = 1;
  server.state.loseAnswer = ((r: { path: string }) =>
    r.path.endsWith("/rpc/create_sale_with_stok") && answersToLose-- > 0) as never;
  const sale = await sell(3, null);
  expect(sale.status).toBe("pending");
  await hook(useUpdateSale)({ ...sale, items: [itemOf(4)] as never });

  const [listed] = (await server.store.listSales()) as LocalSale[];
  const loaded = (await loadSaleForEdit(listed as LocalSale)) as LocalSale;
  expect(loaded.total).toBe(400000);
  await hook(useUpdateSale)({ ...loaded, discount: 10000 });
  await sync();

  const [kept] = await server.store.listSales();
  expect(kept).toMatchObject({ total: 390000 });
  expect(kept.edit_history).toHaveLength(2);
  expect(await server.store.stockOf(STOCK)).toBe(46);
});
