import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  approveTransfer,
  createTransfer,
  deleteTransfer,
  displayName,
  generateTransferNo,
  listTransfers,
  pendingCount,
  rejectTransfer,
  updateTransfer,
} from "./transfers.ts";

const admin = { id: "u1", email: "budi@deera.id", user_metadata: { full_name: "" } };
const pending = {
  id: "t1",
  transfer_no: "SJ-20261226-123",
  from_location: "gudang",
  to_location: "cideng",
  status: "pending",
  created_by: "ani@deera.id",
  notes: "awal",
  items: [{ kode: "A", size: "Midi", qty: 2 }],
};

describe("helpers", () => {
  it("shows the username without the company domain, in capitals", () => {
    expect(displayName(undefined, "budi@deera.id")).toBe("BUDI");
    expect(displayName("Budi S", "budi@deera.id")).toBe("BUDI S");
    expect(displayName(undefined, "x@gmail.com")).toBe("X@GMAIL.COM");
    expect(displayName(undefined, null)).toBe("-");
  });

  it("builds a surat jalan number from the date", () => {
    expect(generateTransferNo(new Date("2026-12-26T03:00:00Z"))).toMatch(/^SJ-20261226-\d{3}$/);
  });
});

describe("listTransfers", () => {
  it("shows pending transfers when no filter is given", async () => {
    const { db, calls } = fakeDb([{ data: [pending] }]);
    await expect(listTransfers(db, null)).resolves.toEqual([pending]);
    expect(opArgs(calls[0], "eq")).toEqual([["status", "pending"]]);
  });

  it("applies status and dates, and skips the status for all or null", async () => {
    const a = fakeDb([{ data: [] }]);
    await listTransfers(a.db, {
      statusFilter: "approved",
      dateFrom: "2026-12-01",
      dateTo: "2026-12-26",
    });
    expect(opArgs(a.calls[0], "eq")).toEqual([["status", "approved"]]);
    expect(opArgs(a.calls[0], "gte")).toEqual([["created_at", "2026-12-01T00:00:00"]]);
    expect(opArgs(a.calls[0], "lte")).toEqual([["created_at", "2026-12-26T23:59:59"]]);
    const b = fakeDb([{ data: null }]);
    await expect(listTransfers(b.db, { statusFilter: "all" })).resolves.toEqual([]);
    expect(opArgs(b.calls[0], "eq")).toEqual([]);
    const c = fakeDb([{ data: [] }]);
    await listTransfers(c.db, { statusFilter: null });
    expect(opArgs(c.calls[0], "eq")).toEqual([]);
  });

  it("passes errors on", async () => {
    await expect(listTransfers(fakeDb([{ error: new Error("x") }]).db, {})).rejects.toThrow("x");
  });
});

describe("pendingCount", () => {
  it("counts pending transfers", async () => {
    await expect(pendingCount(fakeDb([{ count: 4 }]).db)).resolves.toBe(4);
    await expect(pendingCount(fakeDb([{ count: null }]).db)).resolves.toBe(0);
    await expect(pendingCount(fakeDb([{ error: new Error("x") }]).db)).rejects.toThrow("x");
  });
});

describe("createTransfer", () => {
  const input = { fromLocation: "gudang", toLocation: "cideng", items: pending.items, notes: "" };

  it("takes the creator from the signed-in account, logs it and sends the notification", async () => {
    const { db, raw, calls } = fakeDb([{ data: pending }, { error: null }], admin);
    await expect(createTransfer(db, input)).resolves.toEqual(pending);
    const row = opArgs(calls[0], "insert")[0]?.[0] as Record<string, unknown>;
    expect(row).toMatchObject({
      from_location: "gudang",
      to_location: "cideng",
      status: "pending",
      notes: null,
      created_by: "budi@deera.id",
      created_by_name: "BUDI",
    });
    expect(calls[1]?.table).toBe("product_history");
    expect(opArgs(calls[1], "insert")[0]?.[0]).toMatchObject({
      action: "transfer-buat",
      nama: "gudang → cideng · 2 pcs",
    });
    expect(raw.functions.invoke).toHaveBeenCalledWith("notify-transfer", {
      body: { transfer: pending, createdBy: "budi@deera.id" },
    });
  });

  it("rejects incomplete or same-place transfers", async () => {
    const { db } = fakeDb([]);
    await expect(createTransfer(db, { ...input, items: [] })).rejects.toThrow("Lengkapi");
    await expect(createTransfer(db, null as never)).rejects.toThrow("Lengkapi");
    await expect(createTransfer(db, { ...input, toLocation: "gudang" })).rejects.toThrow(
      "tidak boleh sama",
    );
  });

  it("passes insert errors on", async () => {
    const { db } = fakeDb([{ error: new Error("rls") }], admin);
    await expect(createTransfer(db, input)).rejects.toThrow("rls");
  });
});

describe("approveTransfer", () => {
  it("calls the one-argument RPC so the approver comes from the database", async () => {
    const { db, raw } = fakeDb([{ error: null }]);
    await expect(approveTransfer(db, { transferId: "t1" })).resolves.toEqual({ ok: true });
    expect(raw.rpc).toHaveBeenCalledWith("approve_transfer", { p_transfer_id: "t1" });
  });

  it("passes the RPC message on", async () => {
    const { db } = fakeDb([{ error: { message: "Stok kurang" } }]);
    await expect(approveTransfer(db, { transferId: "t1" })).rejects.toThrow("Stok kurang");
  });
});

describe("rejectTransfer", () => {
  it("reads the transfer itself, marks it rejected and logs the before and after", async () => {
    const { db, calls } = fakeDb([{ data: pending }, { error: null }, { error: null }], admin);
    await expect(rejectTransfer(db, { transferId: "t1", reason: "salah" })).resolves.toEqual({
      ok: true,
    });
    expect(opArgs(calls[0], "eq")).toEqual([["id", "t1"]]);
    expect(opArgs(calls[1], "update")[0]?.[0]).toMatchObject({
      status: "rejected",
      rejected_by: "budi@deera.id",
      notes: "[DITOLAK] salah",
    });
    expect(opArgs(calls[1], "eq")).toEqual([
      ["id", "t1"],
      ["status", "pending"],
    ]);
    expect(opArgs(calls[2], "insert")[0]?.[0]).toMatchObject({
      action: "transfer-reject",
      before_snapshot: pending,
    });
  });

  it("keeps the old note when no reason is given", async () => {
    const { db, calls } = fakeDb([{ data: pending }, { error: null }], admin);
    await rejectTransfer(db, { transferId: "t1" });
    expect(opArgs(calls[1], "update")[0]?.[0]).toMatchObject({ notes: "awal" });
  });

  it("refuses a missing, finished or own transfer", async () => {
    await expect(rejectTransfer(fakeDb([]).db, { transferId: "" })).rejects.toThrow(
      "tidak ditemukan",
    );
    await expect(
      rejectTransfer(fakeDb([{ data: null, error: new Error("none") }]).db, { transferId: "t9" }),
    ).rejects.toThrow("tidak ditemukan");
    await expect(
      rejectTransfer(fakeDb([{ data: { ...pending, status: "approved" } }], admin).db, {
        transferId: "t1",
      }),
    ).rejects.toThrow("tidak bisa di-reject");
    await expect(
      rejectTransfer(fakeDb([{ data: { ...pending, created_by: "budi@deera.id" } }], admin).db, {
        transferId: "t1",
      }),
    ).rejects.toThrow("buat sendiri");
  });

  it("passes update errors on", async () => {
    const { db } = fakeDb([{ data: pending }, { error: new Error("rls") }], admin);
    await expect(rejectTransfer(db, { transferId: "t1" })).rejects.toThrow("rls");
  });
});

describe("deleteTransfer", () => {
  it("deletes by id and passes errors on", async () => {
    const { db, calls } = fakeDb([{ error: null }]);
    await expect(deleteTransfer(db, { transferId: "t1" })).resolves.toEqual({ ok: true });
    expect(opArgs(calls[0], "eq")).toEqual([["id", "t1"]]);
    await expect(
      deleteTransfer(fakeDb([{ error: new Error("x") }]).db, { transferId: "t1" }),
    ).rejects.toThrow("x");
  });
});

describe("updateTransfer", () => {
  const input = {
    transferId: "t1",
    fromLocation: "gudang",
    toLocation: "tegalgubug",
    items: pending.items,
    notes: "",
  };

  it("checks the stored status and only updates while still pending", async () => {
    const { db, calls } = fakeDb([{ data: pending }, { error: null }]);
    await expect(updateTransfer(db, input)).resolves.toEqual({ ok: true });
    expect(opArgs(calls[1], "update")[0]?.[0]).toEqual({
      from_location: "gudang",
      to_location: "tegalgubug",
      items: pending.items,
      notes: null,
    });
    expect(opArgs(calls[1], "eq")).toEqual([
      ["id", "t1"],
      ["status", "pending"],
    ]);
  });

  it("refuses finished transfers, same places and empty items", async () => {
    await expect(
      updateTransfer(fakeDb([{ data: { ...pending, status: "approved" } }]).db, input),
    ).rejects.toThrow("Hanya transfer pending");
    await expect(
      updateTransfer(fakeDb([{ data: pending }]).db, { ...input, toLocation: "gudang" }),
    ).rejects.toThrow("tidak boleh sama");
    await expect(
      updateTransfer(fakeDb([{ data: pending }]).db, { ...input, items: [] }),
    ).rejects.toThrow("minimal satu");
  });

  it("passes update errors on", async () => {
    const { db } = fakeDb([{ data: pending }, { error: new Error("x") }]);
    await expect(updateTransfer(db, input)).rejects.toThrow("x");
  });
});
