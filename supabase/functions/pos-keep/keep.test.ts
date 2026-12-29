import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import { cancelKeep, createKeep, listKeep, markDelivered, markPaid, updateKeep } from "./keep.ts";

const items = [{ kode: "D-01", size: "Midi", harga: 100000, qty: 1 }];

describe("listKeep", () => {
  it("reads active and sent keeps, newest first", async () => {
    const { db, calls } = fakeDb([{ data: [{ id: "k1" }] }]);
    expect(await listKeep(db)).toEqual([{ id: "k1" }]);
    expect(opArgs(calls[0], "in")).toEqual([["status", ["aktif", "terkirim"]]]);
    expect(opArgs(calls[0], "order")).toEqual([["created_at", { ascending: false }]]);
  });

  it("passes a database error on", async () => {
    const { db } = fakeDb([{ error: { message: "boom" } }]);
    await expect(listKeep(db)).rejects.toEqual({ message: "boom" });
  });
});

describe("createKeep", () => {
  it("saves the keep with the cashier taken from the login, not from the phone", async () => {
    const { db, calls } = fakeDb([{ data: { id: "k9" } }], {
      id: "u1",
      email: "rina@deera.id",
      user_metadata: { full_name: "Rina" },
    });
    expect(
      await createKeep(db, {
        date: "2026-12-26",
        items,
        total: 100000,
        discount: 0,
        buyerName: " IBU SARI ",
        buyerHp: "",
        location: "cideng",
        catatan: " ambil sore ",
      }),
    ).toEqual({ id: "k9" });
    const row = opArgs(calls[0], "insert")[0]?.[0] as Record<string, unknown>;
    expect(row).toMatchObject({
      date: "2026-12-26",
      status: "aktif",
      location: "cideng",
      buyer_name: "IBU SARI",
      buyer_hp: null,
      pelanggan_id: null,
      total: 100000,
      discount: 0,
      catatan: "ambil sore",
      created_by_email: "rina@deera.id",
      created_by_name: "RINA",
    });
  });

  it("uses the email name when the account has no full name", async () => {
    const { db, calls } = fakeDb([{ data: {} }], { id: "u1", email: "budi@deera.id" });
    await createKeep(db, { date: "2026-12-26", items, total: 1 });
    expect(opArgs(calls[0], "insert")[0]?.[0]).toMatchObject({ created_by_name: "BUDI" });
  });

  it("refuses an empty cart, a bad date or a negative total", async () => {
    const { db } = fakeDb([], { id: "u1" });
    await expect(createKeep(db, { date: "2026-12-26", items: [], total: 1 })).rejects.toThrow(
      "Keranjang kosong",
    );
    await expect(createKeep(db, { date: "kemarin", items, total: 1 })).rejects.toThrow(
      "Tanggal tidak valid.",
    );
    await expect(createKeep(db, { date: "2026-12-26", items, total: -1 })).rejects.toThrow(
      "Total tidak valid.",
    );
  });
});

describe("updateKeep", () => {
  it("only changes a keep that is still active", async () => {
    const { db, calls } = fakeDb([{ data: { id: "k1" } }]);
    await updateKeep(db, { id: "k1", items, total: 100000, buyerName: "A" });
    expect(opArgs(calls[0], "eq")).toEqual([
      ["id", "k1"],
      ["status", "aktif"],
    ]);
    expect(opArgs(calls[0], "update")[0]?.[0]).toMatchObject({ buyer_name: "A", total: 100000 });
  });

  it("refuses a missing id", async () => {
    const { db } = fakeDb([]);
    await expect(updateKeep(db, { items, total: 1 })).rejects.toThrow("id keep wajib diisi.");
  });
});

describe("status changes", () => {
  it("marks a keep paid with the time", async () => {
    const { db, calls } = fakeDb([{ data: { id: "k1", status: "lunas" } }]);
    await markPaid(db, { id: "k1" });
    const changes = opArgs(calls[0], "update")[0]?.[0] as Record<string, unknown>;
    expect(changes.status).toBe("lunas");
    expect(typeof changes.paid_at).toBe("string");
  });

  it("cancels a keep", async () => {
    const { db, calls } = fakeDb([{ data: {} }]);
    await cancelKeep(db, { id: "k1" });
    expect(opArgs(calls[0], "update")[0]?.[0]).toMatchObject({ status: "batal" });
  });

  it("marks a keep sent with its stock changes", async () => {
    const { db, calls } = fakeDb([{ data: {} }]);
    const adj = [{ kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -1 }];
    await markDelivered(db, { id: "k1", stokAdjustments: adj });
    expect(opArgs(calls[0], "update")[0]?.[0]).toMatchObject({
      status: "terkirim",
      stok_adjustments: adj,
    });
  });

  it("refuses stock changes that are not a list", async () => {
    const { db } = fakeDb([]);
    await expect(markDelivered(db, { id: "k1", stokAdjustments: "x" })).rejects.toThrow(
      "Perubahan stok tidak valid.",
    );
  });
});
