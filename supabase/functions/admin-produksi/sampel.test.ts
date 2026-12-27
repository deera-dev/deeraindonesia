import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  batchDecisions,
  createPlanning,
  mundurStep,
  previousStepPatch,
  produksiOf,
  reorderPlanning,
  update,
  woLog,
} from "./sampel.ts";

const NOW = "2026-12-26T00:00:00Z";

describe("previousStepPatch", () => {
  it("undoes WO selesai first", () => {
    expect(previousStepPatch({ status: "approved", wo_selesai_at: "x" }, NOW)).toEqual({
      step: "approved",
      patch: { wo_selesai_at: null },
    });
  });

  it("goes back to draft with photos, or planning without", () => {
    expect(previousStepPatch({ status: "approved", foto: ["a"] }, NOW)?.patch.status).toBe("draft");
    expect(previousStepPatch({ status: "approved", foto: [] }, NOW)?.patch).toMatchObject({
      status: "planning",
      wo_sampel_at: NOW,
    });
  });

  it("goes back to planning from draft and stops at plain planning", () => {
    expect(previousStepPatch({ status: "draft" }, NOW)?.step).toBe("planning");
    expect(previousStepPatch({ status: "planning" }, NOW)).toBeNull();
  });
});

describe("sampel writes", () => {
  it("updates and logs history", async () => {
    const { db, raw, calls } = fakeDb([{}, {}]);
    await update(db, { id: "s1", nomor: "S-1", nama: "Gamis", tanggal: null, foto: [] });
    expect(opArgs(calls[0], "eq")).toEqual([["id", "s1"]]);
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "sampel-edit", p_kode: "S-1" }),
    );
    await expect(update(db, {})).rejects.toThrow("Sampel tidak ditemukan.");
  });

  it("creates planning with repeat info", async () => {
    const { db, raw } = fakeDb([{ data: { id: "s1" } }]);
    expect(
      await createPlanning(db, { nomor: "S-1", nama: "G", repeat: { id: "p1", kode: "D-01" } }),
    ).toEqual({ id: "s1" });
    expect(raw.rpc).toHaveBeenCalledWith(
      "create_sampel_planning",
      expect.objectContaining({ p_is_repeat: true, p_repeat_dari_kode: "D-01", p_urutan: 0 }),
    );
  });

  it("skips an empty reorder", async () => {
    const { db, raw } = fakeDb([]);
    await reorderPlanning(db, { updates: [] });
    expect(raw.rpc).not.toHaveBeenCalled();
  });

  it("steps back using the stored sampel", async () => {
    const { db, calls } = fakeDb([
      { data: { id: "s1", nomor: "S-1", nama: "G", status: "draft" } },
      {},
      {},
    ]);
    expect(await mundurStep(db, { id: "s1" })).toBe("planning");
    expect(opArgs(calls[1], "update")[0]![0]).toMatchObject({ status: "planning" });
  });

  it("returns null when there is no earlier step", async () => {
    const { db, calls } = fakeDb([{ data: { id: "s1", status: "planning" } }]);
    expect(await mundurStep(db, { id: "s1" })).toBeNull();
    expect(calls).toHaveLength(1);
  });

  it("stamps wo_sampel_at the first time a planning WO is made", async () => {
    const { db, calls } = fakeDb([{}, {}]);
    await woLog(db, { sampel: { id: "s1", status: "planning" }, sizes: [], zonaCatatan: null });
    expect(opArgs(calls[0], "update")[0]![0]).toHaveProperty("wo_sampel_at");
  });
});

describe("batchDecisions", () => {
  it("saves decisions and notifies with the caller as actor", async () => {
    const { db, raw } = fakeDb([{}], { email: "budi@deera.id", user_metadata: {} });
    await batchDecisions(db, {
      decisions: [
        { id: "s1", choice: "approve", nomor: "S-1", nama: "G", createdBy: "ani@deera.id" },
        { id: "s2", choice: null },
      ],
    });
    expect(raw.rpc).toHaveBeenCalledWith("save_batch_decisions_sampel", {
      p_decisions: [{ id: "s1", choice: "approve", catatan: null, alasan: null }],
    });
    expect(raw.functions.invoke).toHaveBeenCalledWith("notify-sampel-status", {
      body: expect.objectContaining({
        newStatus: "approved",
        creatorEmail: "ani@deera.id",
        actorEmail: "budi@deera.id",
      }),
    });
  });

  it("does nothing when no decision was made", async () => {
    const { db, raw } = fakeDb([]);
    await batchDecisions(db, { decisions: [{ id: "s1", choice: null }] });
    expect(raw.rpc).not.toHaveBeenCalled();
  });
});

describe("produksiOf", () => {
  it("sums the jahit cards of the batches linked to a rencana", async () => {
    const { db, calls } = fakeDb([
      { data: [{ id: "b1", batch_no: "B-1", total_kain: 40 }] },
      {
        data: [
          { qty: 20, status: "done" },
          { qty: 10, status: "ready_finishing" },
          { qty: 6, status: "belum_assign", cmt_jahit_kirim_id: "k" },
          { qty: 4, status: "belum_assign" },
        ],
      },
    ]);
    const out = await produksiOf(db, { id: "s1" });
    expect(opArgs(calls[0], "eq")).toEqual([["sampel_id", "s1"]]);
    expect(opArgs(calls[1], "in")).toEqual([["batch_id", ["b1"]]]);
    expect(out.jahit).toEqual({ total: 40, disetor: 10, selesai: 20, diCmt: 6 });
    expect(out.batches).toHaveLength(1);
  });

  it("returns nothing when there is no batch or the column is missing", async () => {
    const { db } = fakeDb([{ error: { message: "no column" } }]);
    expect(await produksiOf(db, { id: "s1" })).toEqual({
      batches: [],
      jahit: { total: 0, disetor: 0, selesai: 0, diCmt: 0 },
    });
  });
});
