import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  addPelanggan,
  deletePelanggan,
  salesByBuyer,
  salesByPelanggan,
  updatePelanggan,
} from "./pelanggan.ts";

function withOps(fake: ReturnType<typeof fakeDb>, names = ["is", "ilike", "maybeSingle"]) {
  const from = fake.raw.from.bind(fake.raw);
  fake.raw.from = (table: string) => {
    const chain = from(table) as Record<string, unknown>;
    const entry = fake.calls[fake.calls.length - 1];
    for (const name of names) {
      chain[name] = (...args: unknown[]) => {
        entry?.ops.push([name, args]);
        return chain;
      };
    }
    return chain;
  };
  return fake;
}

const sale = (id: string, date: string, created_at = `${date}T10:00:00Z`) => ({
  id,
  date,
  created_at,
});

describe("salesByPelanggan", () => {
  it("reads the customer's sales", async () => {
    const fake = withOps(fakeDb([{ data: [sale("s1", "2026-12-01")] }]));
    expect(await salesByPelanggan(fake.db, { pelangganId: "p1" })).toEqual([
      sale("s1", "2026-12-01"),
    ]);
    expect(opArgs(fake.calls[0], "eq")).toEqual([["pelanggan_id", "p1"]]);
    expect(fake.calls).toHaveLength(1);
  });

  it("adds returs saved under the same name without a customer, newest first", async () => {
    const fake = withOps(
      fakeDb([{ data: [sale("s1", "2026-12-01")] }, { data: [sale("r1", "2026-12-05")] }]),
    );
    const rows = await salesByPelanggan(fake.db, { pelangganId: "p1", nama: " BUDI " });
    expect(rows.map((r) => (r as { id: string }).id)).toEqual(["r1", "s1"]);
    const retur = fake.calls[1];
    expect(opArgs(retur, "eq")).toEqual([["type", "retur"]]);
    expect(opArgs(retur, "is")).toEqual([["pelanggan_id", null]]);
    expect(opArgs(retur, "ilike")).toEqual([["buyer_name", "BUDI"]]);
  });

  it("refuses a missing customer and passes database errors on", async () => {
    const { db } = fakeDb([]);
    await expect(salesByPelanggan(db, {})).rejects.toThrow("Pelanggan tidak valid.");
    const fake = withOps(fakeDb([{ data: [] }, { error: { message: "boom" } }]));
    await expect(salesByPelanggan(fake.db, { pelangganId: "p1", nama: "A" })).rejects.toEqual({
      message: "boom",
    });
  });
});

describe("salesByBuyer", () => {
  it("matches the buyer name", async () => {
    const fake = withOps(fakeDb([{ data: [sale("s1", "2026-12-01")] }]));
    expect(await salesByBuyer(fake.db, { buyerName: "HJ MIMI" })).toHaveLength(1);
    expect(opArgs(fake.calls[0], "ilike")).toEqual([["buyer_name", "HJ MIMI"]]);
  });

  it("refuses an empty name", async () => {
    const { db } = fakeDb([]);
    await expect(salesByBuyer(db, { buyerName: " " })).rejects.toThrow("Nama pembeli belum diisi.");
  });
});

describe("addPelanggan", () => {
  it("saves a trimmed customer and records it in the history", async () => {
    const { db, raw, calls } = fakeDb([{ data: { id: "p9", nama: "SARI" } }]);
    expect(await addPelanggan(db, { nama: " SARI ", no_hp: " 0812 ", alamat: "" })).toEqual({
      id: "p9",
      nama: "SARI",
    });
    const row = opArgs(calls[0], "insert")[0]?.[0] as Record<string, unknown>;
    expect(row).toMatchObject({ nama: "SARI", no_hp: "0812", alamat: null });
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "pelanggan-tambah", p_kode: "p9", p_nama: "SARI" }),
    );
  });

  it("refuses an empty name", async () => {
    const { db } = fakeDb([]);
    await expect(addPelanggan(db, { nama: "" })).rejects.toThrow("Nama pelanggan belum diisi.");
  });
});

describe("updatePelanggan", () => {
  it("saves the changes and keeps the old data in the history", async () => {
    const fake = withOps(fakeDb([{ data: { id: "p1", nama: "LAMA" } }, { data: null }]));
    const out = await updatePelanggan(fake.db, { id: "p1", nama: "BARU", no_hp: null });
    expect(out).toMatchObject({ id: "p1", nama: "BARU", no_hp: null, alamat: null });
    expect(opArgs(fake.calls[1], "eq")).toEqual([["id", "p1"]]);
    expect(fake.raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "pelanggan-edit", p_before: { id: "p1", nama: "LAMA" } }),
    );
  });

  it("passes an update error on without writing history", async () => {
    const fake = withOps(fakeDb([{ data: null }, { error: { message: "rls" } }]));
    await expect(updatePelanggan(fake.db, { id: "p1", nama: "A" })).rejects.toEqual({
      message: "rls",
    });
    expect(fake.raw.rpc).not.toHaveBeenCalled();
  });
});

describe("deletePelanggan", () => {
  it("deletes and records the name it had", async () => {
    const fake = withOps(fakeDb([{ data: { id: "p1", nama: "SARI" } }, { data: null }]));
    expect(await deletePelanggan(fake.db, { id: "p1" })).toEqual({ ok: true });
    expect(opArgs(fake.calls[1], "delete")).toHaveLength(1);
    expect(fake.raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "pelanggan-hapus", p_nama: "SARI" }),
    );
  });

  it("refuses a missing id", async () => {
    const { db } = fakeDb([]);
    await expect(deletePelanggan(db, {})).rejects.toThrow("Pelanggan tidak valid.");
  });
});
