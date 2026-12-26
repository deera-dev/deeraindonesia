import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/lib/edgeFunction", () => ({ invokeAction: vi.fn() }));

import { invokeAction } from "../../shared/lib/edgeFunction";
import { deletePettycash, fetchPettycashAll, savePettycash } from "./api";

const payload = {
  tanggal: "2026-07-01",
  jenis: "keluar",
  kategori: "Konsumsi",
  keterangan: null,
  jumlah: 15000,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchPettycashAll", () => {
  it("lists petty cash through finance-pettycash", async () => {
    vi.mocked(invokeAction).mockResolvedValue([{ id: "p1" }]);
    expect(await fetchPettycashAll()).toEqual([{ id: "p1" }]);
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-pettycash",
      "list",
      {},
      "Data petty cash belum bisa dimuat.",
    );
  });

  it("passes on the error", async () => {
    vi.mocked(invokeAction).mockRejectedValue(new Error("Sesi login sudah habis."));
    await expect(fetchPettycashAll()).rejects.toThrow("Sesi login sudah habis.");
  });
});

describe("savePettycash", () => {
  it("sends a new entry with id null", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ ok: true });
    await savePettycash({ payload, editing: null });
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-pettycash",
      "save",
      { id: null, payload },
      "Petty cash belum tersimpan.",
    );
  });

  it("sends the id when editing", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ ok: true });
    await savePettycash({ payload, editing: { id: "p1" } });
    expect(vi.mocked(invokeAction).mock.calls[0][2]).toEqual({ id: "p1", payload });
  });

  it("treats undefined editing as a new entry", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ ok: true });
    await savePettycash({ payload, editing: undefined });
    expect((vi.mocked(invokeAction).mock.calls[0]![2] as any).id).toBeNull();
  });

  it("passes on the error", async () => {
    vi.mocked(invokeAction).mockRejectedValue(new Error("Kategori wajib diisi."));
    await expect(savePettycash({ payload, editing: null })).rejects.toThrow(
      "Kategori wajib diisi.",
    );
  });
});

describe("deletePettycash", () => {
  it("sends remove with the id", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ ok: true });
    await deletePettycash("p1");
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-pettycash",
      "remove",
      { id: "p1" },
      "Entri petty cash belum terhapus.",
    );
  });

  it("passes on the error", async () => {
    vi.mocked(invokeAction).mockRejectedValue(new Error("Data petty cash tidak ditemukan."));
    await expect(deletePettycash("p1")).rejects.toThrow("Data petty cash tidak ditemukan.");
  });
});
