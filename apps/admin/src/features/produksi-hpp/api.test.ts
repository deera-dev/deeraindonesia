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

describe("produksi-hpp lewat admin-produksi", () => {
  it.each([
    ["fetchHppTemplates", [], "hpp-templates", undefined],
    ["fetchHppConfig", [], "hpp-config", undefined],
    ["fetchHppConfigRows", [], "hpp-config-rows", undefined],
    ["fetchBahanOptions", [], "hpp-bahan-options", undefined],
    [
      "saveHppTemplates",
      [{ kode_produk: "A" }],
      "hpp-save-templates",
      { payloads: [{ kode_produk: "A" }] },
    ],
    [
      "saveHppTemplates",
      [[{ kode_produk: "A" }, { kode_produk: "B" }]],
      "hpp-save-templates",
      { payloads: [{ kode_produk: "A" }, { kode_produk: "B" }] },
    ],
    [
      "deleteHppTemplate",
      [{ id: "t1", kode_produk: "A" }],
      "hpp-delete-template",
      { id: "t1", kode_produk: "A" },
    ],
    ["saveHppConfigValue", ["kancing", 500], "hpp-save-config", { key: "kancing", nilai: 500 }],
    [
      "seedHppTemplateBahan",
      ["A", [{ id: 1 }]],
      "hpp-seed-bahan",
      { kodeProduk: "A", bahanList: [{ id: 1 }] },
    ],
  ])("%s -> %s", async (fn, args, action, input) => {
    await api[fn](...args);
    expect(invoke).toHaveBeenCalledWith("admin-produksi", action, input);
  });

  it("mengembalikan data dari server", async () => {
    invoke.mockResolvedValueOnce({ kancing: 500 });
    await expect(api.fetchHppConfig()).resolves.toEqual({ kancing: 500 });
  });

  it("seedHppTemplateBahan tanpa kode atau bahan tidak memanggil server", async () => {
    await api.seedHppTemplateBahan("", [{ id: 1 } as never]);
    await api.seedHppTemplateBahan("A", []);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("meneruskan error dari server", async () => {
    invoke.mockRejectedValueOnce(new Error("gagal simpan"));
    await expect(api.saveHppTemplates({ kode_produk: "A" } as never)).rejects.toThrow(
      "gagal simpan",
    );
  });
});
