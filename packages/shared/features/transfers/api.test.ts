import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeEdgeFunction = vi.fn();
vi.mock("../../lib/edgeFunction", () => ({ invokeEdgeFunction }));

const {
  generateTransferNo,
  fetchPendingTransferCount,
  fetchTransfers,
  createTransfer,
  approveTransfer,
  rejectTransfer,
  deleteTransfer,
  updateTransfer,
} = await import("./api");

const items = [{ kode: "D-07-OSK", size: "Midi", warna: "HITAM", qty: 2 }];
const pending = { id: "t1", status: "pending", created_by: "ani@deera.id", notes: "awal" };

beforeEach(() => {
  invokeEdgeFunction.mockReset();
  invokeEdgeFunction.mockResolvedValue(null);
});

describe("generateTransferNo", () => {
  it("menghasilkan format SJ-YYYYMMDD-xxx", () => {
    expect(generateTransferNo()).toMatch(/^SJ-\d{8}-\d{3}$/);
  });
});

describe("fetchPendingTransferCount", () => {
  it("meminta jumlah pending ke function transfers", async () => {
    invokeEdgeFunction.mockResolvedValueOnce(3);
    await expect(fetchPendingTransferCount()).resolves.toBe(3);
    expect(invokeEdgeFunction).toHaveBeenCalledWith("transfers", "pending-count");
  });

  it("fallback ke 0 saat kosong dan meneruskan error", async () => {
    await expect(fetchPendingTransferCount()).resolves.toBe(0);
    invokeEdgeFunction.mockRejectedValueOnce(new Error("gagal"));
    await expect(fetchPendingTransferCount()).rejects.toThrow("gagal");
  });
});

describe("fetchTransfers", () => {
  it("default meminta status pending tanpa tanggal", async () => {
    invokeEdgeFunction.mockResolvedValueOnce([pending]);
    await expect(fetchTransfers()).resolves.toEqual([pending]);
    expect(invokeEdgeFunction).toHaveBeenCalledWith("transfers", "list", {
      statusFilter: "pending",
      dateFrom: null,
      dateTo: null,
    });
  });

  it("meneruskan filter status dan tanggal apa adanya", async () => {
    await fetchTransfers("all", "2026-12-01", "2026-12-26");
    expect(invokeEdgeFunction).toHaveBeenCalledWith("transfers", "list", {
      statusFilter: "all",
      dateFrom: "2026-12-01",
      dateTo: "2026-12-26",
    });
  });

  it("fallback ke array kosong saat data null", async () => {
    await expect(fetchTransfers(null)).resolves.toEqual([]);
  });
});

describe("createTransfer", () => {
  const args = { fromLocation: "gudang", toLocation: "cideng", items, notes: "kirim" };

  it("menolak data tidak lengkap atau lokasi sama tanpa memanggil server", async () => {
    await expect(createTransfer({ ...args, fromLocation: "" })).rejects.toThrow("Lengkapi");
    await expect(createTransfer({ ...args, toLocation: "" })).rejects.toThrow("Lengkapi");
    await expect(createTransfer({ ...args, items: [] })).rejects.toThrow("Lengkapi");
    await expect(createTransfer({ ...args, toLocation: "gudang" })).rejects.toThrow(
      "tidak boleh sama",
    );
    expect(invokeEdgeFunction).not.toHaveBeenCalled();
  });

  it("mengirim transfer ke server tanpa data user dan mengembalikan baris baru", async () => {
    invokeEdgeFunction.mockResolvedValueOnce({ id: "t9" });
    const result = await createTransfer({ ...args, user: { email: "budi@deera.id" } as never });
    expect(result).toEqual({ id: "t9" });
    expect(invokeEdgeFunction).toHaveBeenCalledWith("transfers", "create", {
      fromLocation: "gudang",
      toLocation: "cideng",
      items,
      notes: "kirim",
    });
  });

  it("notes kosong dikirim sebagai null, error server diteruskan", async () => {
    invokeEdgeFunction.mockRejectedValueOnce(new Error("rls"));
    await expect(createTransfer({ ...args, notes: "" })).rejects.toThrow("rls");
    expect(invokeEdgeFunction.mock.calls[0][2].notes).toBeNull();
  });
});

describe("approveTransfer", () => {
  it("hanya mengirim id transfer", async () => {
    await expect(approveTransfer(pending as never)).resolves.toBeUndefined();
    expect(invokeEdgeFunction).toHaveBeenCalledWith("transfers", "approve", { transferId: "t1" });
  });

  it("pesan penolakan dari server diteruskan", async () => {
    invokeEdgeFunction.mockRejectedValueOnce(new Error("Stok tidak cukup"));
    await expect(approveTransfer(pending as never)).rejects.toThrow("Stok tidak cukup");
  });
});

describe("rejectTransfer", () => {
  it("menolak transfer yang sudah selesai atau buatan sendiri tanpa memanggil server", async () => {
    await expect(
      rejectTransfer({ ...pending, status: "approved" } as never, "", null),
    ).rejects.toThrow("tidak bisa di-reject");
    await expect(
      rejectTransfer(pending as never, "", { email: "ani@deera.id" } as never),
    ).rejects.toThrow("buat sendiri");
    expect(invokeEdgeFunction).not.toHaveBeenCalled();
  });

  it("mengirim id dan alasan, default alasan kosong", async () => {
    await rejectTransfer(pending as never, "salah kirim", { email: "budi@deera.id" } as never);
    expect(invokeEdgeFunction).toHaveBeenCalledWith("transfers", "reject", {
      transferId: "t1",
      reason: "salah kirim",
    });
    await rejectTransfer(pending as never);
    expect(invokeEdgeFunction).toHaveBeenLastCalledWith("transfers", "reject", {
      transferId: "t1",
      reason: "",
    });
  });

  it("error server diteruskan", async () => {
    invokeEdgeFunction.mockRejectedValueOnce(new Error("x"));
    await expect(rejectTransfer(pending as never, "a", null)).rejects.toThrow("x");
  });
});

describe("deleteTransfer", () => {
  it("mengirim id transfer dan meneruskan error", async () => {
    await deleteTransfer(pending as never);
    expect(invokeEdgeFunction).toHaveBeenCalledWith("transfers", "delete", { transferId: "t1" });
    invokeEdgeFunction.mockRejectedValueOnce(new Error("x"));
    await expect(deleteTransfer(pending as never)).rejects.toThrow("x");
  });
});

describe("updateTransfer", () => {
  const payload = { fromLocation: "gudang", toLocation: "tegalgubug", items, notes: "" };

  it("menolak status bukan pending, lokasi sama, dan item kosong", async () => {
    await expect(
      updateTransfer({ ...pending, status: "approved" } as never, payload),
    ).rejects.toThrow("Hanya transfer pending");
    await expect(
      updateTransfer(pending as never, { ...payload, toLocation: "gudang" }),
    ).rejects.toThrow("tidak boleh sama");
    await expect(updateTransfer(pending as never, { ...payload, items: [] })).rejects.toThrow(
      "minimal satu",
    );
    await expect(
      updateTransfer(pending as never, { ...payload, items: undefined } as never),
    ).rejects.toThrow("minimal satu");
    expect(invokeEdgeFunction).not.toHaveBeenCalled();
  });

  it("mengirim perubahan dengan notes kosong sebagai null", async () => {
    await updateTransfer(pending as never, payload);
    expect(invokeEdgeFunction).toHaveBeenCalledWith("transfers", "update", {
      transferId: "t1",
      fromLocation: "gudang",
      toLocation: "tegalgubug",
      items,
      notes: null,
    });
    await updateTransfer(pending as never, { ...payload, notes: "ok" });
    expect(invokeEdgeFunction.mock.calls[1][2].notes).toBe("ok");
  });

  it("error server diteruskan", async () => {
    invokeEdgeFunction.mockRejectedValueOnce(new Error("x"));
    await expect(updateTransfer(pending as never, payload)).rejects.toThrow("x");
  });
});
