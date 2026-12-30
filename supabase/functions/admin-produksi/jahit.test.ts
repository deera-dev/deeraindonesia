import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  assignCards,
  cards,
  doneCards,
  markDone,
  receiveCard,
  renameBatchCards,
  syncBatchCards,
  unassignCard,
} from "./jahit.ts";

describe("doneCards", () => {
  it("applies the date range and search", async () => {
    const { db, calls } = fakeDb([{ data: [] }]);
    await doneCards(db, { dateFrom: "2026-12-01", dateTo: "2026-12-31", search: " D-01 " });
    expect(opArgs(calls[0], "gte")).toEqual([["done_at", "2026-12-01T00:00:00"]]);
    expect(opArgs(calls[0], "lte")).toEqual([["done_at", "2026-12-31T23:59:59"]]);
    expect(opArgs(calls[0], "ilike")).toEqual([["kode_produk", "%D-01%"]]);
  });
});

describe("syncBatchCards", () => {
  it("does nothing without a batch or sizes", async () => {
    const { db, calls } = fakeDb([]);
    expect(await syncBatchCards(db, { batchId: "", sizes: [] })).toEqual({
      inserted: [],
      resyncKirimIds: [],
    });
    expect(calls).toEqual([]);
  });

  it("leaves the matching of cards to the database and passes its answer on", async () => {
    const answer = { inserted: [{ id: "c3" }], resyncKirimIds: ["k1"], moved: 0, removed: 0 };
    const { db, raw } = fakeDb([{ data: answer }]);
    const sizes = [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }];
    expect(await syncBatchCards(db, { batchId: "b1", kode: "A", sizes })).toEqual(answer);
    expect(raw.rpc).toHaveBeenCalledWith("sync_batch_jahit_cards", {
      p_batch_id: "b1",
      p_kode: "A",
      p_sizes: sizes,
    });
  });

  it("reports a failed sync", async () => {
    const { db } = fakeDb([{ error: new Error("down") }]);
    await expect(
      syncBatchCards(db, { batchId: "b1", kode: "A", sizes: [{ size: "Midi" }] }),
    ).rejects.toThrow("down");
  });
});

describe("card actions", () => {
  it("renames cards of a batch, skipping without a batch", async () => {
    const { db, calls } = fakeDb([{}]);
    await renameBatchCards(db, {});
    expect(calls).toEqual([]);
    await renameBatchCards(db, { batchId: "b1", kode: "B" });
    expect(opArgs(calls[0], "eq")).toEqual([["batch_id", "b1"]]);
    expect(opArgs(calls[0], "update")).toEqual([
      [{ kode_produk: "B", updated_at: expect.any(String) }],
    ]);
  });

  it("receives a card, keeps the hand-out time of the same penjahit, and logs it", async () => {
    const { db, raw, calls } = fakeDb([
      { data: { karyawan_id: "k", assigned_at: "2026-12-01T00:00:00Z" } },
      {},
      {},
    ]);
    await receiveCard(db, {
      cardId: "c1",
      karyawanId: "k",
      karyawanNama: "Ani",
      qty: 4,
      kode: "A",
    });
    expect(opArgs(calls[1], "update")[0]![0]).toMatchObject({
      status: "ready_finishing",
      qty: 4,
      assigned_at: "2026-12-01T00:00:00Z",
    });
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "jahit-terima-setoran", p_kode: "A", p_nama: "A" }),
    );
    await expect(receiveCard(db, {})).rejects.toThrow("Kartu jahit tidak ditemukan.");
  });

  it("lists only own-team cards that are not done", async () => {
    const { db, calls } = fakeDb([{ data: [] }]);
    await cards(db);
    expect(opArgs(calls[0], "neq")).toEqual([["status", "done"]]);
    expect(opArgs(calls[0], "is")).toEqual([["cmt_jahit_kirim_id", null]]);
  });

  it("hands cards out to a penjahit, only while they are not yet setor", async () => {
    const { db, raw, calls } = fakeDb([{}, {}, {}, {}]);
    await assignCards(db, {
      cardIds: ["c1", "c2"],
      karyawanId: "k",
      karyawanNama: "Sri",
      kode: "A",
    });
    expect(opArgs(calls[0], "update")[0]![0]).toMatchObject({
      karyawan_id: "k",
      karyawan_nama: "Sri",
    });
    expect(opArgs(calls[0], "in")).toEqual([["id", ["c1", "c2"]]]);
    expect(opArgs(calls[0], "eq")).toEqual([["status", "belum_assign"]]);
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "jahit-bagikan" }),
    );
    await assignCards(db, { cardIds: ["c1"], karyawanId: null });
    expect(opArgs(calls[1], "update")[0]![0]).toMatchObject({
      karyawan_id: null,
      assigned_at: null,
    });
    await expect(assignCards(db, { cardIds: [] })).rejects.toThrow("Pilih kartu jahit dulu.");
  });

  it("cancelling a setor keeps the penjahit", async () => {
    const { db, calls } = fakeDb([{}, {}]);
    await unassignCard(db, { cardId: "c1", kode: "A" });
    const patch = opArgs(calls[0], "update")[0]![0] as Record<string, unknown>;
    expect(patch).toMatchObject({ status: "belum_assign", moved_to_finishing_at: null });
    expect(patch).not.toHaveProperty("karyawan_id");
  });

  it("marks one or many cards done", async () => {
    const { db, raw, calls } = fakeDb([{}, {}, {}, {}]);
    await markDone(db, { cardId: "c1", kode: "A" });
    await markDone(db, { cardIds: ["c1", "c2"], kode: "A" });
    expect(opArgs(calls[0], "in")).toEqual([["id", ["c1"]]]);
    expect(opArgs(calls[1], "in")).toEqual([["id", ["c1", "c2"]]]);
    expect(raw.rpc).toHaveBeenLastCalledWith(
      "log_history",
      expect.objectContaining({ p_snapshot: { status: "done", kartu: 2 } }),
    );
  });
});
