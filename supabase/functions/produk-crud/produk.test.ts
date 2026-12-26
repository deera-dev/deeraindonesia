import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  badgeReason,
  badges,
  dikirimByKode,
  kolase,
  koreksiStok,
  polaBukuPotongan,
  priceHistory,
  producedByKode,
  returRows,
  salesDetail,
  stockSummary,
  stokWarnaByKode,
  stokWarnaRows,
  toggleDiscontinued,
} from "./produk.ts";

describe("RPC reads", () => {
  it("returns the RPC data", async () => {
    const { db, raw } = fakeDb([{ data: { A: 3 } }]);
    expect(await stockSummary(db)).toEqual({ A: 3 });
    expect(raw.rpc).toHaveBeenCalledWith("get_stock_summary", undefined);
  });

  it("falls back to an empty value when the RPC fails", async () => {
    const { db } = fakeDb([{ error: { message: "x" } }, { error: { message: "y" } }]);
    expect(await stockSummary(db)).toEqual({});
    expect(await priceHistory(db, { kode: "A" })).toEqual([]);
  });

  it("passes the kode and requires it", async () => {
    const { db, raw } = fakeDb([{ data: { Midi: {} } }]);
    expect(await dikirimByKode(db, { kode: "A" })).toEqual({ Midi: {} });
    expect(raw.rpc).toHaveBeenCalledWith("get_keep_terkirim_summary_by_product", { p_kode: "A" });
    expect(() => priceHistory(db, {})).toThrow("Kode produk wajib diisi.");
  });

  it("uses 30 days for badges unless told otherwise", async () => {
    const { db, raw } = fakeDb([{ data: {} }, { data: {} }]);
    await badges(db, {});
    await badges(db, { days: 7 });
    expect(raw.rpc).toHaveBeenNthCalledWith(1, "refresh_product_badges", { p_days: 30 });
    expect(raw.rpc).toHaveBeenNthCalledWith(2, "refresh_product_badges", { p_days: 7 });
  });

  it("returns the first badge reason or null", async () => {
    const { db } = fakeDb([{ data: [{ kunci: "terlaris" }] }, { data: [] }]);
    expect(await badgeReason(db, { kode: "A" })).toEqual({ kunci: "terlaris" });
    expect(await badgeReason(db, { kode: "A" })).toBeNull();
  });

  it("keeps only the sales detail fields the screen shows", async () => {
    const { db } = fakeDb([
      {
        data: [
          {
            id: "s1",
            created_at: "t",
            buyer_name: "Ani",
            buyer_hp: null,
            location: "gudang",
            qty: 2,
            extra: 1,
          },
        ],
      },
    ]);
    expect(await salesDetail(db, { kode: "A" })).toEqual([
      { id: "s1", created_at: "t", buyer_name: "Ani", buyer_hp: null, location: "gudang", qty: 2 },
    ]);
  });
});

describe("kolase", () => {
  it("picks the newest kolase per kode, kolase_pilihan first", async () => {
    const { db } = fakeDb([
      { data: [{ id: "s1", product_kode: "A" }] },
      {
        data: [
          { generation_set_id: "s1", image_role: "kolase_warna", output_image_url: "w.jpg" },
          {
            generation_set_id: "s1",
            image_role: "kolase_pilihan",
            output_image_url: null,
            output_thumb_url: "p-thumb.jpg",
          },
        ],
      },
    ]);
    expect(await kolase(db)).toEqual({ A: { image: "p-thumb.jpg", thumb: "p-thumb.jpg" } });
  });

  it("fails when a read fails", async () => {
    const { db } = fakeDb([{ error: { message: "boom" } }, { data: [] }]);
    await expect(kolase(db)).rejects.toEqual({ message: "boom" });
  });
});

describe("stok per kode", () => {
  it("groups stok_warna by size then warna", async () => {
    const { db } = fakeDb([
      {
        data: [{ size: "Midi", warna: "HITAM", gudang: 1, cideng: 2, tegalgubug: 0, ngorder: 0 }],
      },
    ]);
    expect(await stokWarnaByKode(db, { kode: "A" })).toEqual({
      Midi: { HITAM: { gudang: 1, cideng: 2, tegalgubug: 0, ngorder: 0 } },
    });
  });

  it("sums produced qty per size", async () => {
    const { db } = fakeDb([
      {
        data: [
          { sizes: [{ size: "Midi", warna: [{ qty: 2 }, { qty: "3" }] }, { warna: [{ qty: 9 }] }] },
          { sizes: [{ size: "Midi", warna: [{ qty: 1 }] }] },
        ],
      },
    ]);
    expect(await producedByKode(db, { kode: "A" })).toEqual({ Midi: 6 });
  });

  it("reads stok rows for one size", async () => {
    const { db, calls } = fakeDb([{ data: [{ warna: "_" }] }]);
    expect(await stokWarnaRows(db, { kode: "A", size: "Midi" })).toEqual([{ warna: "_" }]);
    expect(opArgs(calls[0], "eq")).toEqual([
      ["kode", "A"],
      ["size", "Midi"],
    ]);
  });
});

describe("returRows", () => {
  it("filters by kode when given", async () => {
    const { db, calls } = fakeDb([{ data: [{ id: "r1" }] }]);
    expect(await returRows(db, { kode: "A" })).toEqual([{ id: "r1" }]);
    expect(opArgs(calls[0], "contains")).toEqual([["items", '[{"kode":"A"}]']]);
  });

  it("reads every retur without a kode", async () => {
    const { db, calls } = fakeDb([{ data: [] }]);
    await returRows(db, {});
    expect(opArgs(calls[0], "contains")).toEqual([]);
  });
});

describe("polaBukuPotongan", () => {
  it("returns expected rows and both summaries", async () => {
    const { db } = fakeDb([{ data: [{ kode: "A" }] }, { data: { A: {} } }, { data: null }]);
    expect(await polaBukuPotongan(db, { kode: "A" })).toEqual({
      expectedRows: [{ kode: "A" }],
      soldMap: { A: {} },
      dikirimMap: {},
    });
  });

  it("fails when a summary fails", async () => {
    const { db } = fakeDb([{ data: [] }, { error: { message: "x" } }, { data: {} }]);
    await expect(polaBukuPotongan(db, {})).rejects.toEqual({ message: "x" });
  });
});

describe("toggleDiscontinued", () => {
  it("updates the product and logs history", async () => {
    const { db, raw, calls } = fakeDb([{}, {}]);
    expect(await toggleDiscontinued(db, { kode: "A", discontinued: true, nama: "Gamis" })).toEqual({
      ok: true,
    });
    expect(opArgs(calls[0], "update")[0]![0]).toMatchObject({ discontinued: true });
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "nonaktifkan", p_kode: "A", p_nama: "Gamis" }),
    );
  });

  it("clears the date when turned back on and rejects a bad flag", async () => {
    const { db, calls } = fakeDb([{}, {}]);
    await toggleDiscontinued(db, { kode: "A", discontinued: false });
    expect(opArgs(calls[0], "update")[0]![0]).toEqual({
      discontinued: false,
      discontinued_at: null,
    });
    await expect(toggleDiscontinued(db, { kode: "A" })).rejects.toThrow("tidak valid");
  });
});

describe("koreksiStok", () => {
  const rows = [{ warna: "HITAM", gudang: 5, cideng: 1, tegalgubug: 0, ngorder: 0 }];

  it("upserts the changed warna rows and logs before/after", async () => {
    const { db, raw, calls } = fakeDb([{}, {}]);
    await koreksiStok(db, {
      kode: "A",
      size: "Midi",
      rows,
      changes: [{ warna: "HITAM", location: "gudang", from: 5, to: 3 }],
      nama: "Gamis",
      sumber: "benarkan-stok-massal",
    });
    const [upserted, opts] = opArgs(calls[0], "upsert")[0]!;
    expect(upserted).toEqual([
      expect.objectContaining({ warna: "HITAM", gudang: 3, cideng: 1, tegalgubug: 0, ngorder: 0 }),
    ]);
    expect(opts).toEqual({ onConflict: "kode,size,warna" });
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({
        p_action: "koreksi-stok",
        p_snapshot: {
          size: "Midi",
          changes: [{ warna: "HITAM", location: "gudang", to: 3 }],
          sumber: "benarkan-stok-massal",
        },
        p_before: { size: "Midi", changes: [{ warna: "HITAM", location: "gudang", from: 5 }] },
      }),
    );
  });

  it("does nothing without changes", async () => {
    const { db, calls } = fakeDb([]);
    expect(await koreksiStok(db, { kode: "A", size: "Midi", changes: [] })).toEqual({ ok: true });
    expect(calls).toEqual([]);
  });

  it("rejects an unknown location or a negative stok", async () => {
    const { db } = fakeDb([]);
    const bad = (c: unknown) => koreksiStok(db, { kode: "A", size: "Midi", changes: [c] });
    await expect(bad({ warna: "X", location: "mars", from: 1, to: 0 })).rejects.toThrow(
      "Perubahan stok tidak valid.",
    );
    await expect(bad({ warna: "X", location: "gudang", from: 1, to: -1 })).rejects.toThrow(
      "Perubahan stok tidak valid.",
    );
  });

  it("fails when the upsert fails", async () => {
    const { db } = fakeDb([{ error: { message: "x" } }]);
    await expect(
      koreksiStok(db, {
        kode: "A",
        size: "Midi",
        changes: [{ warna: "_", location: "gudang", from: 1, to: 0 }],
      }),
    ).rejects.toEqual({ message: "x" });
  });
});
