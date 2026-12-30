import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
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
import { flushPendingSales } from "../../lib/sync";
import { buildReturView } from "../../shared/lib/returUtils";
import { returPartOf, startRetur, withQty, withWarnaQty } from "../daftar-penjualan/returDraft";
import { loadReturnableSales, useSalesByPelanggan } from "../pelanggan/hooks";
import { loadSaleForEdit, useCreateReturs, useUpdateSale } from "./index";

const buyer = { buyer_name: "SITI", buyer_hp: null, pelanggan_id: "p1" };
const cideng = {
  ...buyer,
  id: "s1",
  client_ref: "ref-1",
  type: "sale",
  date: "2026-12-24",
  created_at: "2026-12-24T02:00:00.000Z",
  location: "cideng",
  discount: 40000,
  total: 360000,
  items: [
    {
      kode: "D-01",
      size: "Midi",
      harga: 100000,
      hpp: 60000,
      warna: [
        { nama: "HITAM", qty: 3 },
        { nama: "MERAH", qty: 1 },
      ],
    },
  ],
  stok_adjustments: [
    { kode: "D-01", size: "Midi", warna: "HITAM", location: "cideng", delta: -3 },
    { kode: "D-01", size: "Midi", warna: "MERAH", location: "gudang", delta: -1 },
  ],
} as unknown as LocalSale;
const tegal = {
  ...buyer,
  id: "s2",
  client_ref: "ref-2",
  type: "sale",
  date: "2026-12-18",
  created_at: "2026-12-18T02:00:00.000Z",
  location: "tegalgubug",
  discount: 0,
  total: 180000,
  items: [{ kode: "D-02", size: "Midi", harga: 90000, hpp: 50000, qty: 2, warna: null }],
  stok_adjustments: [{ kode: "D-02", size: "Midi", warna: "_", location: "tegalgubug", delta: -2 }],
} as unknown as LocalSale;
const earlierRetur = {
  ...buyer,
  id: "r1",
  client_ref: "ref-r1",
  type: "retur",
  date: "2026-12-25",
  created_at: "2026-12-25T02:00:00.000Z",
  location: "cideng",
  total: 90000,
  items: [
    {
      kode: "D-01",
      size: "Midi",
      harga: 90000,
      warna: [{ nama: "HITAM", qty: 1 }],
      retur_dari: "ref-1",
    },
  ],
} as unknown as LocalSale;

function setOnline(value: boolean) {
  Object.defineProperty(navigator, "onLine", { value, writable: true, configurable: true });
}

function serverHas(rows: LocalSale[]) {
  vi.mocked(supabase.functions.invoke).mockResolvedValue({ data: { data: rows }, error: null });
}

function draftParts() {
  const [first, second] = [cideng, tegal].map((s) =>
    startRetur(buildReturView([s], [earlierRetur]).viewOf(s)),
  ) as [ReturnType<typeof startRetur>, ReturnType<typeof startRetur>];
  return [withWarnaQty(withWarnaQty(first, 0, 0, 2), 0, 1, 1), withQty(second, 0, 1)].map(
    returPartOf,
  );
}

const returs = () => db.sales.filter((s) => s.type === "retur").toArray();
const stock = async (kode: string, warna: string) => db.stok_warna.get([kode, "Midi", warna]);
const createReturs = () => renderHook(() => useCreateReturs()).result.current;

beforeEach(async () => {
  vi.clearAllMocks();
  setOnline(true);
  await db.sales.clear();
  await db.stok_warna.clear();
  await db.stok_warna.bulkPut([
    { kode: "D-01", size: "Midi", warna: "HITAM", gudang: 0, cideng: 5, tegalgubug: 0 },
    { kode: "D-01", size: "Midi", warna: "MERAH", gudang: 5, cideng: 0, tegalgubug: 0 },
    { kode: "D-02", size: "Midi", warna: "_", gudang: 0, cideng: 0, tegalgubug: 5 },
  ]);
  let n = 0;
  vi.mocked(supabase.rpc).mockImplementation((async () => ({
    data: { id: `sup-${++n}`, is_new: true },
    error: null,
  })) as never);
});

afterEach(() => vi.useRealTimers());

describe("one return over two sales", () => {
  it("keeps price, discount, place and stock with the sale each piece came from", async () => {
    await createReturs()(draftParts());
    const [a, b] = (await returs()) as [LocalSale, LocalSale];

    expect(a).toMatchObject({ location: "cideng", total: 270000, status: "synced", ...buyer });
    expect(a.items).toEqual([
      expect.objectContaining({ kode: "D-01", harga: 90000, retur_dari: "ref-1" }),
    ]);
    expect(b).toMatchObject({ location: "tegalgubug", total: 90000, status: "synced", ...buyer });
    expect(b.items).toEqual([
      expect.objectContaining({ kode: "D-02", harga: 90000, qty: 1, retur_dari: "ref-2" }),
    ]);
    expect(await stock("D-01", "HITAM")).toMatchObject({ cideng: 7, gudang: 0 });
    expect(await stock("D-01", "MERAH")).toMatchObject({ gudang: 6, cideng: 0 });
    expect(await stock("D-02", "_")).toMatchObject({ tegalgubug: 6 });
    expect(supabase.rpc).toHaveBeenCalledTimes(2);
  });

  it("takes each part off its own sale", async () => {
    await createReturs()(draftParts());
    const { viewOf } = buildReturView([cideng, tegal], [earlierRetur, ...(await returs())]);
    expect(viewOf(cideng)).toMatchObject({ items: [], total: 0, retur_info: { pcs: 4 } });
    expect(viewOf(tegal)).toMatchObject({ total: 90000, retur_info: { pcs: 1, total: 90000 } });
  });

  it("records it once when the button is tapped twice", async () => {
    const parts = draftParts();
    const create = createReturs();
    const [first, second] = await Promise.all([create(parts), create(parts)]);
    expect(second).toEqual(first);
    expect(await returs()).toHaveLength(2);
    expect(await stock("D-02", "_")).toMatchObject({ tegalgubug: 6 });
    expect(supabase.rpc).toHaveBeenCalledTimes(2);
  });

  it("waits offline and sends every part once later", async () => {
    setOnline(false);
    await createReturs()(draftParts());
    expect((await returs()).map((r) => r.status)).toEqual(["pending", "pending"]);
    expect(supabase.rpc).not.toHaveBeenCalled();
    setOnline(true);
    expect(await flushPendingSales()).toEqual({ synced: 2, errors: 0 });
    expect(await flushPendingSales()).toEqual({ synced: 0, errors: 0 });
    const sent = vi.mocked(supabase.rpc).mock.calls.map((c) => c[1] as { p_sale: LocalSale });
    expect(sent.map((s) => s.p_sale.client_ref)).toEqual((await returs()).map((r) => r.client_ref));
  });

  it("a part the server refused is sent again without touching the other", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({ data: null, error: { message: "x" } } as never);
    await createReturs()(draftParts());
    expect((await returs()).map((r) => r.status)).toEqual(["pending", "synced"]);
    expect(await flushPendingSales()).toEqual({ synced: 1, errors: 0 });
  });

  it("does not hold up the cashier when the server doesn't answer", async () => {
    vi.mocked(supabase.rpc).mockReturnValue(new Promise(() => {}) as never);
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const done = createReturs()(draftParts());
    await vi.waitFor(() => expect(supabase.rpc).toHaveBeenCalled());
    await vi.advanceTimersByTimeAsync(8000);
    expect(await done).toHaveLength(2);
    expect((await returs()).map((r) => r.status)).toEqual(["pending", "pending"]);
  });

  it("puts every piece on one slip, whichever row is opened", async () => {
    await createReturs()(draftParts());
    const rows = await returs();
    const { strukOf } = buildReturView([cideng, tegal, earlierRetur, ...rows]);
    for (const row of rows) {
      expect(strukOf(row)).toMatchObject({ total: 360000, location: "Cideng, Tegalgubug" });
      expect(strukOf(row).items?.map((i) => [i.kode, i.return_from_date])).toEqual([
        ["D-01", "2026-12-24"],
        ["D-02", "2026-12-18"],
      ]);
    }
    expect(strukOf(earlierRetur)).toBe(earlierRetur);
  });

  it("a return from one sale stays as it was", async () => {
    const [part] = draftParts();
    await createReturs()([part as never]);
    const [row] = (await returs()) as [LocalSale];
    expect(row.items?.[0]).not.toHaveProperty("return_group");
    expect(row.items?.[0]).not.toHaveProperty("return_from_date");
  });
});

describe("sales the server keeps refusing", () => {
  it("can be edited and returned on this phone, and arrive complete once accepted", async () => {
    const refused = { data: null, error: { code: "23503", message: "pelanggan_id" } };
    vi.mocked(supabase.rpc).mockResolvedValue(refused as never);
    serverHas([]);
    const stuck = { id: undefined, status: "error", pelanggan_id: "made-offline" };
    await db.sales.bulkAdd([
      { ...cideng, ...stuck },
      { ...tegal, ...stuck },
    ]);

    const [first] = (await db.sales.toArray()) as [LocalSale];
    const loaded = (await loadSaleForEdit(first)) as LocalSale;
    await renderHook(() => useUpdateSale()).result.current({ ...loaded, discount: 0 });
    const { sales } = await loadReturnableSales(first);
    expect(sales.map((s) => [s.client_ref, s.total])).toEqual([
      ["ref-1", 400000],
      ["ref-2", 180000],
    ]);
    await createReturs()([
      returPartOf(withWarnaQty(startRetur(sales[0] as LocalSale), 0, 0, 1)),
      returPartOf(withQty(startRetur(sales[1] as LocalSale), 0, 2)),
    ]);
    expect((await loadReturnableSales(first)).sales.map((s) => [s.client_ref, s.total])).toEqual([
      ["ref-1", 300000],
    ]);

    vi.mocked(supabase.rpc).mockClear();
    vi.mocked(supabase.rpc).mockResolvedValue({ data: { id: "x" }, error: null } as never);
    expect(await flushPendingSales()).toEqual({ synced: 4, errors: 0 });
    const sent = vi
      .mocked(supabase.rpc)
      .mock.calls.map((c) => (c[1] as { p_sale: LocalSale }).p_sale);
    expect(sent.map((s) => [s.type, s.total])).toEqual([
      ["sale", 400000],
      ["sale", 180000],
      ["retur", 100000],
      ["retur", 180000],
    ]);
    expect(sent[0]?.edit_history?.at(-1)).toMatchObject({ note: "" });
  });
});

describe("the customer history", () => {
  it("counts a return that this phone has not sent yet", async () => {
    serverHas([cideng, tegal]);
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: new QueryClient() }, children);
    const { result } = renderHook(() => useSalesByPelanggan("p1", "SITI"), { wrapper });
    await waitFor(() => expect(result.current.sales).toHaveLength(2));

    vi.mocked(supabase.rpc).mockResolvedValue({ data: null, error: { message: "x" } } as never);
    await createReturs()(draftParts());
    await act(() => result.current.reload());
    const { sales } = result.current;
    expect(sales.map((s) => s.type)).toEqual(["retur", "retur", "sale", "sale"]);
    expect(buildReturView(sales).viewOf(tegal)).toMatchObject({ total: 90000 });
  });
});

describe("loadReturnableSales", () => {
  it("lists the buyer's sales with what is left after earlier returns", async () => {
    serverHas([earlierRetur, cideng, tegal]);
    const { sales, isLocalOnly } = await loadReturnableSales(cideng);
    expect(isLocalOnly).toBe(false);
    expect(sales.map((s) => [s.id, s.total])).toEqual([
      ["s1", 270000],
      ["s2", 180000],
    ]);
  });

  it("leaves out a sale that was returned completely", async () => {
    const all = { ...tegal, id: "r2", client_ref: "ref-r2", type: "retur" };
    all.items = tegal.items?.map((i) => ({ ...i, retur_dari: "ref-2" }));
    serverHas([cideng, tegal, all]);
    expect((await loadReturnableSales(cideng)).sales.map((s) => s.id)).toEqual(["s1"]);
  });

  it("adds sales and returns this phone has not sent yet, and drops ones deleted elsewhere", async () => {
    serverHas([cideng, tegal]);
    const mine = { ...tegal, id: undefined, client_ref: "ref-3", status: "pending" };
    await db.sales.bulkAdd([
      { ...mine, date: "2026-12-30", created_at: "2026-12-30T02:00:00.000Z" },
      { ...mine, client_ref: "gone", supabase_id: "s9", status: "synced" },
      { ...mine, client_ref: "other", pelanggan_id: "p2", buyer_name: "ANI" },
      { ...earlierRetur, id: undefined, status: "pending" },
    ]);
    const { sales } = await loadReturnableSales(cideng);
    expect(sales.map((s) => [s.client_ref, s.total])).toEqual([
      ["ref-3", 180000],
      ["ref-1", 270000],
      ["ref-2", 180000],
    ]);
  });

  it("still counts a return whose upload finishes while the list loads", async () => {
    const all = { ...tegal, id: undefined, client_ref: "ref-r2", type: "retur", status: "pending" };
    all.items = tegal.items?.map((i) => ({ ...i, retur_dari: "ref-2" }));
    const id = await db.sales.add(all);
    vi.mocked(supabase.functions.invoke).mockImplementation((async () => {
      await db.sales.update(id, { status: "synced", supabase_id: "r2" });
      return { data: { data: [cideng, tegal] }, error: null };
    }) as never);
    expect((await loadReturnableSales(cideng)).sales.map((s) => s.id)).toEqual(["s1"]);
  });

  it("uses what is on this phone without internet or when the server fails", async () => {
    await db.sales.add({ ...tegal, id: undefined, supabase_id: "s2", status: "synced" });
    setOnline(false);
    expect(await loadReturnableSales(cideng)).toMatchObject({
      isLocalOnly: true,
      sales: [{ client_ref: "ref-2" }],
    });
    setOnline(true);
    vi.mocked(supabase.functions.invoke).mockResolvedValue({
      data: null,
      error: new Error("Failed to fetch"),
    } as never);
    expect(await loadReturnableSales(cideng)).toMatchObject({ isLocalOnly: true });
  });
});
