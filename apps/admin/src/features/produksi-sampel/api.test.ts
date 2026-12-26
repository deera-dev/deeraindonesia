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

const sampel = {
  id: "s1",
  nomor: "SPL-1",
  nama: "Gamis",
  status: "planning",
  wo_sampel_at: null as unknown,
};

describe("produksi-sampel lewat admin-produksi", () => {
  it.each([
    ["fetchSampels", [], "sampel-list", undefined],
    [
      "updateSampel",
      [{ id: "s1", nomor: "SPL-1", nama: "G", tanggal: null, foto: [] }],
      "sampel-update",
      { id: "s1", nomor: "SPL-1", nama: "G", tanggal: null, foto: [] },
    ],
    [
      "updatePlanning",
      [{ id: "s1", nomor: "SPL-1", nama: "G", tanggal: "2026-12-01", modelFotoUrls: ["m"] }],
      "sampel-update-planning",
      { id: "s1", nomor: "SPL-1", nama: "G", tanggal: "2026-12-01", modelFotoUrls: ["m"] },
    ],
    [
      "reorderPlanning",
      [[{ id: "s1", urutan: 1 }]],
      "sampel-reorder",
      { updates: [{ id: "s1", urutan: 1 }] },
    ],
    [
      "markSampelDibuat",
      [{ id: "s1", nomor: "SPL-1", nama: "G", foto: ["f"] }],
      "sampel-dibuat",
      { id: "s1", nomor: "SPL-1", nama: "G", foto: ["f"] },
    ],
    ["mundurStepSampel", [sampel], "sampel-mundur", { id: "s1" }],
    [
      "setWoSelesai",
      [{ id: "s1", nomor: "SPL-1", nama: "G", selesai: true }],
      "sampel-wo-selesai",
      { id: "s1", nomor: "SPL-1", nama: "G", selesai: true },
    ],
    [
      "approveRepeat",
      [{ id: "s1", foto: ["f"], catatan: "ok" }],
      "sampel-approve-repeat",
      { id: "s1", foto: ["f"], catatan: "ok" },
    ],
    ["togglePinned", ["s1", true], "sampel-pin", { id: "s1", pinned: true }],
    ["deleteSampel", ["s1"], "sampel-delete", { id: "s1" }],
  ])("%s -> %s", async (fn, args, action, input) => {
    await api[fn](...args);
    expect(invoke).toHaveBeenCalledWith("admin-produksi", action, input);
  });

  it("reorderPlanning kosong tidak memanggil server", async () => {
    await api.reorderPlanning([]);
    await api.reorderPlanning(null as never);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("mundurStepSampel mengembalikan step dari server", async () => {
    invoke.mockResolvedValueOnce("planning");
    await expect(api.mundurStepSampel(sampel as never)).resolves.toBe("planning");
  });

  it("meneruskan error dari server", async () => {
    invoke.mockRejectedValueOnce(new Error("Sampel tidak ditemukan."));
    await expect(api.deleteSampel("x")).rejects.toThrow("Sampel tidak ditemukan.");
  });
});

describe("createPlanning", () => {
  it("membuat nomor baru dan mengirim data planning", async () => {
    invoke.mockResolvedValueOnce({ id: "s1" });
    const out = await api.createPlanning(
      { nama: "Gamis", tanggal: "2026-12-01" },
      "bahan.jpg",
      ["m1"],
      [{ url: "b1" } as never],
      3,
    );
    expect(out).toEqual({ id: "s1" });
    expect(invoke).toHaveBeenCalledWith(
      "admin-produksi",
      "sampel-create-planning",
      expect.objectContaining({
        nomor: expect.any(String),
        nama: "Gamis",
        bahanFotoUrl: "bahan.jpg",
        modelFotoUrls: ["m1"],
        bahanItems: [{ url: "b1" }],
        urutan: 3,
        repeat: null,
      }),
    );
  });

  it("repeat hanya mengirim id dan kode produk", async () => {
    await (api.createPlanning as any)({
      nama: "G",
      tanggal: "2026-12-01",
      repeat: { id: "p1", kode: "D-01", nama: "x" },
    });
    expect(invoke.mock.calls[0][2].repeat).toEqual({ id: "p1", kode: "D-01" });
  });
});

describe("saveBatchDecisions", () => {
  const sampelMap = { s1: { id: "s1", nomor: "SPL-1", nama: "G", created_by: "ani@deera.id" } };

  it("hanya mengirim keputusan yang sudah dipilih, dengan data sampel untuk notifikasi", async () => {
    const out = await api.saveBatchDecisions(
      { s1: { choice: "approve", catatan: "ok" }, s2: { choice: null } },
      sampelMap as never,
    );
    expect(out).toEqual([["s1", { choice: "approve", catatan: "ok" }]]);
    expect(invoke).toHaveBeenCalledWith("admin-produksi", "sampel-decisions", {
      decisions: [
        {
          id: "s1",
          choice: "approve",
          catatan: "ok",
          alasan: undefined,
          nomor: "SPL-1",
          nama: "G",
          createdBy: "ani@deera.id",
        },
      ],
    });
  });

  it("tidak memanggil server kalau belum ada keputusan", async () => {
    expect(await api.saveBatchDecisions({ s1: { choice: null } }, sampelMap as never)).toEqual([]);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("meneruskan error dari server", async () => {
    invoke.mockRejectedValueOnce(new Error("gagal"));
    await expect(
      api.saveBatchDecisions({ s1: { choice: "reject" } }, sampelMap as never),
    ).rejects.toThrow("gagal");
  });
});

describe("work order", () => {
  const isi = { dada: { catatan: "motif, bukan polos", crop: null } };
  const kosong = { dada: { catatan: "   ", crop: null } };

  it("logWorkOrder mengirim data sampel yang dibutuhkan dan zona berisi", async () => {
    await api.logWorkOrder({
      sampel: { ...sampel, foto: ["x"] },
      sizes: [{ size: "Midi" } as never],
      zonaCatatan: isi,
    } as never);
    expect(invoke).toHaveBeenCalledWith("admin-produksi", "sampel-wo-log", {
      sampel,
      sizes: [{ size: "Midi" }],
      zonaCatatan: isi,
    });
  });

  it("zona kosong dikirim sebagai null", async () => {
    await api.logWorkOrder({ sampel: sampel as never, zonaCatatan: kosong } as never);
    await api.saveWoDraft({ sampel: sampel as never, zonaCatatan: kosong } as never);
    expect(invoke.mock.calls[0][2].zonaCatatan).toBeNull();
    expect(invoke).toHaveBeenLastCalledWith("admin-produksi", "sampel-wo-draft", {
      id: "s1",
      sizes: undefined,
      zonaCatatan: null,
    });
  });
});
