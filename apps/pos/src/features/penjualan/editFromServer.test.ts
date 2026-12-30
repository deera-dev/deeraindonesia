import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { from: vi.fn(), rpc: vi.fn(), functions: { invoke: vi.fn() } },
}));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "kasir@test.com" } }),
  displayName: () => "Kasir",
}));

import { supabase } from "@deera/shared/lib/supabase";
import { db, type LocalSale } from "../../lib/db";
import { loadSaleForEdit, useUpdateSale } from "./index";

const oldEdit = { at: "2026-12-26T02:00:00.000Z", by: "ani@test.com", note: "salah jumlah" };
const remote = {
  id: "sup-1",
  client_ref: "ref-1",
  date: "2026-12-25",
  created_at: "2026-12-25T02:00:00.000Z",
  type: "sale",
  location: "cideng",
  buyer_name: "SITI",
  buyer_hp: null,
  items: [{ kode: "D-02", size: "Midi", harga: 90000, qty: 2, warna: null }],
  discount: 0,
  total: 180000,
  stok_adjustments: [{ kode: "D-02", size: "Midi", warna: "_", location: "cideng", delta: -2 }],
  edit_history: [oldEdit],
};
// The customer history lists server rows: a uuid as id, no supabase_id, no edit_history.
const { edit_history: _hidden, ...listed } = remote;
const fromList = listed as unknown as LocalSale;

function serverHas(data: unknown, error: unknown = null) {
  const query = {
    select: () => query,
    eq: vi.fn(() => query),
    maybeSingle: async () => ({ data, error }),
  };
  vi.mocked(supabase.from).mockReturnValue(query as never);
  return query;
}

beforeEach(async () => {
  vi.clearAllMocks();
  await db.sales.clear();
  await db.stok_warna.clear();
  await db.stok_warna.put({ kode: "D-02", size: "Midi", warna: "_", cideng: 5 });
  vi.mocked(supabase.rpc).mockResolvedValue({ data: {}, error: null } as never);
});

describe("loadSaleForEdit", () => {
  it("keeps a sale that this phone does not have yet", async () => {
    const query = serverHas(remote);
    const sale = (await loadSaleForEdit(fromList)) as LocalSale;
    expect(query.eq).toHaveBeenCalledWith("id", "sup-1");
    expect(sale).toMatchObject({ supabase_id: "sup-1", status: "synced", edit_history: [oldEdit] });
    expect(await db.sales.get(sale.id as number)).toMatchObject({ supabase_id: "sup-1" });
  });

  it("refreshes an old copy instead of adding a second one", async () => {
    serverHas(remote);
    const id = await db.sales.add({
      ...fromList,
      id: undefined,
      supabase_id: "sup-1",
      status: "synced",
      total: 90000,
    });
    expect(await loadSaleForEdit(fromList)).toMatchObject({ id, total: 180000 });
    expect(await db.sales.count()).toBe(1);
  });

  it("recognizes its own sale whose answer from the server got lost", async () => {
    serverHas(remote);
    const id = await db.sales.add({ ...fromList, id: undefined, status: "pending" });
    expect(await loadSaleForEdit(fromList)).toMatchObject({ id, status: "synced" });
    expect(await db.sales.count()).toBe(1);
  });

  it("opens a sale that is not sent yet without the server", async () => {
    const waiting = { ...fromList, id: 4, status: "pending" };
    await db.sales.add(waiting);
    expect(await loadSaleForEdit(waiting)).toEqual(waiting);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("notices that the last sync has sent the sale since the list was made", async () => {
    serverHas(remote);
    const listedAsWaiting = { ...fromList, id: 4, status: "pending" };
    await db.sales.add({ ...listedAsWaiting, supabase_id: "sup-1", status: "synced" });
    expect(await loadSaleForEdit(listedAsWaiting)).toMatchObject({
      id: 4,
      supabase_id: "sup-1",
      edit_history: [oldEdit],
    });
  });

  it("keeps an edit made here that the server has not received", async () => {
    serverHas({ ...remote, edit_history: [] });
    const edited = {
      ...fromList,
      id: 4,
      status: "pending",
      total: 170000,
      discount: 10000,
      edit_history: [oldEdit],
    };
    await db.sales.add(edited);
    expect(await loadSaleForEdit(fromList)).toEqual(edited);
    expect(await db.sales.get(4)).toEqual(edited);
  });

  it("says when the sale is gone, and passes a failure on", async () => {
    serverHas(null);
    expect(await loadSaleForEdit(fromList)).toBeNull();
    serverHas(null, { message: "Failed to fetch" });
    await expect(loadSaleForEdit(fromList)).rejects.toEqual({ message: "Failed to fetch" });
    expect(await db.sales.count()).toBe(0);
  });
});

describe("editing the newest copy", () => {
  it("keeps what another phone changed since this phone got the sale", async () => {
    const other = { at: "2026-12-27T02:00:00.000Z", by: "budi@test.com", note: "" };
    const id = await db.sales.add({
      ...fromList,
      id: undefined,
      supabase_id: "sup-1",
      status: "synced",
    });
    serverHas({
      ...remote,
      items: [{ ...remote.items[0], qty: 1 }],
      total: 90000,
      edit_history: [oldEdit, other],
    });
    const mine = (await loadSaleForEdit((await db.sales.get(id)) as LocalSale)) as LocalSale;
    const { result } = renderHook(() => useUpdateSale());
    await result.current({ ...mine, buyer_hp: "0812" });
    const { p_patch } = vi.mocked(supabase.rpc).mock.calls[0]?.[1] as { p_patch: LocalSale };
    expect(p_patch).toMatchObject({ total: 90000, buyer_hp: "0812", items: [{ qty: 1 }] });
    expect(p_patch.edit_history?.slice(0, 2)).toEqual([oldEdit, other]);
    expect(p_patch.edit_history?.[2]?.changes).toEqual([
      { type: "buyer_hp", from: null, to: "0812" },
    ]);
  });

  it("changes the server row and the stock, and keeps the earlier history", async () => {
    serverHas(remote);
    const sale = (await loadSaleForEdit(fromList)) as LocalSale;
    const { result } = renderHook(() => useUpdateSale());
    await result.current({
      ...sale,
      items: [{ ...remote.items[0], qty: 3 }] as never,
      discount: 10000,
      _editNote: "",
    });

    expect(supabase.rpc).toHaveBeenCalledTimes(1);
    const [name, args] = vi.mocked(supabase.rpc).mock.calls[0] as unknown as [
      string,
      { p_id: string; p_patch: LocalSale },
    ];
    expect(name).toBe("update_sale_with_stok");
    expect(args.p_id).toBe("sup-1");
    expect(args.p_patch).toMatchObject({ total: 260000, discount: 10000 });
    expect(args.p_patch.edit_history).toEqual([
      oldEdit,
      {
        at: expect.any(String),
        by: "kasir@test.com",
        note: "",
        changes: [
          { type: "qty", kode: "D-02", size: "Midi", from: 2, to: 3 },
          { type: "discount", from: 0, to: 10000 },
          { type: "total", from: 180000, to: 260000 },
        ],
      },
    ]);
    expect(await db.sales.get(sale.id as number)).toMatchObject({ total: 260000 });
    expect((await db.stok_warna.get(["D-02", "Midi", "_"]))?.cideng).toBe(4);
  });
});
