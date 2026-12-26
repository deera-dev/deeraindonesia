import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, resetSupabaseMock } from "../../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("@deera/shared/lib/supabase", () => ({ supabase: supabaseMock }));
vi.mock("@deera/shared/lib/edgeFunction", () => ({ invokeEdgeFunction: vi.fn() }));

const { invokeEdgeFunction } = await import("@deera/shared/lib/edgeFunction");
const invoke = vi.mocked(invokeEdgeFunction);

const { logHistory, fetchHistory, fetchHistoryByKode, deleteHistoryEntry } = await import("./api");

beforeEach(() => {
  resetSupabaseMock(supabaseMock);
  invoke.mockReset();
});

// log_history: identitas dulu dari getCurrentUser() di JS lalu dikirim sbg
// payload insert client -> spoofable lewat REST langsung. Sekarang 1 RPC,
// identitas dari auth.uid() -> profiles di DB -- lihat
// supabase/migrations/20261120_history_pengiriman_crud.sql.
describe("logHistory", () => {
  it("memanggil RPC log_history dengan parameter yang benar", async () => {
    supabaseMock.rpc.mockResolvedValueOnce({ error: null } as never);

    await logHistory({
      action: "tambah",
      category: "produk",
      kode: "D-01-OSK",
      nama: "Gamis A",
      snapshot: { x: 1 },
    });

    expect(supabaseMock.rpc).toHaveBeenCalledWith("log_history", {
      p_action: "tambah",
      p_category: "produk",
      p_kode: "D-01-OSK",
      p_nama: "Gamis A",
      p_snapshot: { x: 1 },
      p_before: null,
    });
  });

  it("meneruskan before ke p_before jika diberikan", async () => {
    supabaseMock.rpc.mockResolvedValueOnce({ error: null } as never);

    await logHistory({
      action: "edit",
      category: "produk",
      kode: "D-02",
      nama: "B",
      snapshot: {},
      before: { x: 0 },
    });

    expect(supabaseMock.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_before: { x: 0 } }),
    );
  });

  it("tidak melempar error jika RPC gagal/throw (best-effort)", async () => {
    supabaseMock.rpc.mockRejectedValueOnce(new Error("network error"));
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await expect(
      logHistory({ action: "hapus", category: "produk", kode: "D-03", nama: "C", snapshot: {} }),
    ).resolves.not.toThrow();
    expect(warnSpy).toHaveBeenCalledWith("logHistory error:", expect.any(Error));
    warnSpy.mockRestore();
  });

  it("tidak melempar error jika RPC mengembalikan error object (best-effort)", async () => {
    supabaseMock.rpc.mockResolvedValueOnce({ error: { message: "boom" } } as never);
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await expect(
      logHistory({ action: "x", category: "produk", kode: "X", nama: "Y", snapshot: {} }),
    ).resolves.not.toThrow();
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

describe("fetchHistory", () => {
  it("minta riwayat dengan filter bawaan", async () => {
    const rows = [{ id: "1", action: "tambah" }];
    invoke.mockResolvedValue(rows);

    expect(await fetchHistory()).toBe(rows);
    expect(invoke).toHaveBeenCalledWith("admin-laporan", "history-list", {
      dateFrom: null,
      dateTo: null,
      category: "all",
    });
  });

  it("meneruskan kategori dan rentang tanggal", async () => {
    invoke.mockResolvedValue([]);

    await fetchHistory({ category: "produk", dateFrom: "2026-06-01", dateTo: "2026-06-30" });

    expect(invoke).toHaveBeenCalledWith("admin-laporan", "history-list", {
      dateFrom: "2026-06-01",
      dateTo: "2026-06-30",
      category: "produk",
    });
  });

  it("data null → mengembalikan []", async () => {
    invoke.mockResolvedValue(null);
    expect(await fetchHistory()).toEqual([]);
  });

  it("melempar error dari server", async () => {
    invoke.mockRejectedValue(new Error("fail"));
    await expect(fetchHistory()).rejects.toThrow("fail");
  });
});

describe("fetchHistoryByKode", () => {
  it("mengembalikan [] tanpa memanggil server saat kode falsy", async () => {
    expect(await fetchHistoryByKode(null)).toEqual([]);
    expect(await fetchHistoryByKode("")).toEqual([]);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("minta riwayat satu kode", async () => {
    const rows = [{ id: "1", kode: "SPL-20260901-001" }];
    invoke.mockResolvedValue(rows);

    expect(await fetchHistoryByKode("SPL-20260901-001")).toBe(rows);
    expect(invoke).toHaveBeenCalledWith("admin-laporan", "history-by-kode", {
      kode: "SPL-20260901-001",
    });
  });

  it("melempar error dari server", async () => {
    invoke.mockRejectedValue(new Error("fail"));
    await expect(fetchHistoryByKode("X")).rejects.toThrow("fail");
  });
});

describe("deleteHistoryEntry", () => {
  it("menghapus satu riwayat lewat server", async () => {
    invoke.mockResolvedValue({ ok: true });
    await deleteHistoryEntry("abc-123");
    expect(invoke).toHaveBeenCalledWith("admin-laporan", "history-delete", { id: "abc-123" });
  });

  it("melempar error dari server", async () => {
    invoke.mockRejectedValue(new Error("delete fail"));
    await expect(deleteHistoryEntry("xyz")).rejects.toThrow("delete fail");
  });
});
