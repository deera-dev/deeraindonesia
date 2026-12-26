import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
vi.mock("@deera/shared/lib/edgeFunction", () => ({
  invokeEdgeFunction: (...a: any[]) => (invoke as any)(...a),
}));

import * as api from "./api";

beforeEach(() => {
  invoke.mockReset();
  invoke.mockResolvedValue(undefined);
});

const item = { id: 1, nama_bahan: "Ceruti", status_bayar: "belum" };

describe("produksi-bahan lewat admin-produksi", () => {
  it.each([
    ["fetchBahanItems", ["bahan_pembelian"], "bahan-list", { table: "bahan_pembelian" }],
    [
      "saveBahanItem",
      [
        {
          table: "bahan_pinjam",
          payload: { jumlah: 1 },
          editing: null,
          meta: {},
          activeTab: "pinjam",
        },
      ],
      "bahan-save",
      {
        table: "bahan_pinjam",
        payload: { jumlah: 1 },
        editing: null,
        meta: {},
        activeTab: "pinjam",
      },
    ],
    ["toggleLunas", ["bahan_pinjam", item], "bahan-toggle-lunas", { table: "bahan_pinjam", item }],
    [
      "deleteBahanItem",
      [{ table: "bahan_pinjam", item, activeTab: "pinjam" }],
      "bahan-delete",
      { table: "bahan_pinjam", item, activeTab: "pinjam" },
    ],
    ["fetchStokBahan", [], "bahan-stok", undefined],
    ["detectDupes", ["bahan_pembelian"], "bahan-dupes", { table: "bahan_pembelian" }],
    [
      "mergeDupeGroups",
      ["bahan_pembelian", [[item, item]]],
      "bahan-merge-dupes",
      { table: "bahan_pembelian", groups: [[item, item]] },
    ],
  ])("%s -> %s", async (fn, args, action, input) => {
    await api[fn](...args);
    expect(invoke).toHaveBeenCalledWith("admin-produksi", action, input);
  });

  it("mengembalikan hasil server", async () => {
    invoke.mockResolvedValueOnce("lunas");
    await expect(api.toggleLunas("bahan_pinjam", item as never)).resolves.toBe("lunas");
  });

  it("meneruskan error dari server", async () => {
    invoke.mockRejectedValueOnce(new Error("Jenis bahan tidak dikenal."));
    await expect(api.fetchBahanItems("x" as never)).rejects.toThrow("Jenis bahan tidak dikenal.");
  });
});
