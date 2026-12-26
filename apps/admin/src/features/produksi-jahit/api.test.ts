import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
vi.mock("@deera/shared/lib/edgeFunction", () => ({
  invokeEdgeFunction: (...a: any[]) => (invoke as any)(...a),
}));
vi.mock("../cmt/api", () => ({
  resyncKirimQtyFromCards: vi.fn().mockResolvedValue(undefined),
}));

import { resyncKirimQtyFromCards } from "../cmt/api";
import * as api from "./api";

beforeEach(() => {
  invoke.mockReset();
  invoke.mockResolvedValue(undefined);
  vi.mocked(resyncKirimQtyFromCards).mockClear();
});

const card = { cardId: "c1", kode: "D-01", nama: "Gamis" };

describe("produksi-jahit lewat admin-produksi", () => {
  it.each([
    ["fetchJahitCards", [], "jahit-cards", undefined],
    ["fetchDoneJahitCards", [], "jahit-done-cards", {}],
    ["fetchDoneJahitCards", [{ search: "D-01" }], "jahit-done-cards", { search: "D-01" }],
    ["fetchKaryawanJahit", [], "jahit-karyawan", undefined],
    ["fetchJahitCardById", ["c1"], "jahit-card", { id: "c1" }],
    [
      "setTukangPotongForBatch",
      [{ batchId: "b1", tukangPotongId: "k1", tukangPotongNama: "Ani" }],
      "jahit-set-tukang-potong",
      { batchId: "b1", tukangPotongId: "k1", tukangPotongNama: "Ani" },
    ],
    [
      "renameJahitCardsForBatch",
      [{ batchId: "b1", kode: "D-02", nama: "N" }],
      "jahit-rename-batch",
      { batchId: "b1", kode: "D-02", nama: "N" },
    ],
    [
      "receiveCard",
      [{ ...card, karyawanId: "k1", karyawanNama: "Ani", qty: 4 }],
      "jahit-receive",
      { ...card, karyawanId: "k1", karyawanNama: "Ani", qty: 4 },
    ],
    ["unassignCard", [card], "jahit-unassign", card],
    ["markCardDone", [card], "jahit-done", card],
    [
      "markCardsDone",
      [{ cardIds: ["c1", "c2"], kode: "D-01", nama: "Gamis" }],
      "jahit-done",
      { cardIds: ["c1", "c2"], kode: "D-01", nama: "Gamis" },
    ],
  ])("%s -> %s", async (fn, args, action, input) => {
    await api[fn](...args);
    expect(invoke).toHaveBeenCalledWith("admin-produksi", action, input);
  });

  it("markCardsDone dan renameJahitCardsForBatch tanpa target tidak memanggil server", async () => {
    await api.markCardsDone({ cardIds: [], kode: "A", nama: "B" });
    await api.renameJahitCardsForBatch({ batchId: "", kode: "A", nama: "B" });
    expect(invoke).not.toHaveBeenCalled();
  });

  it("meneruskan error dari server", async () => {
    invoke.mockRejectedValueOnce(new Error("Kartu jahit tidak ditemukan."));
    await expect(api.receiveCard({ ...card } as never)).rejects.toThrow(
      "Kartu jahit tidak ditemukan.",
    );
  });
});

describe("createJahitCardsForBatch", () => {
  const input = {
    batchId: "b1",
    kode: "D-01",
    nama: "Gamis",
    sizes: [{ size: "Midi", warna: [] }],
  };

  it("tanpa batchId atau sizes tidak memanggil server", async () => {
    expect(await api.createJahitCardsForBatch({ ...input, batchId: "" })).toEqual([]);
    expect(await api.createJahitCardsForBatch({ ...input, sizes: [] })).toEqual([]);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("mengembalikan kartu baru tanpa resync kalau tidak ada kiriman CMT", async () => {
    invoke.mockResolvedValueOnce({ inserted: [{ id: "c1" }], resyncKirimIds: [] });
    expect(await api.createJahitCardsForBatch(input)).toEqual([{ id: "c1" }]);
    expect(invoke).toHaveBeenCalledWith("admin-produksi", "jahit-sync-batch", input);
    expect(resyncKirimQtyFromCards).not.toHaveBeenCalled();
  });

  it("menghitung ulang qty kiriman CMT yang kartunya berubah", async () => {
    invoke.mockResolvedValueOnce({ inserted: [], resyncKirimIds: ["k1"] });
    await api.createJahitCardsForBatch(input);
    expect(resyncKirimQtyFromCards).toHaveBeenCalledWith(["k1"]);
  });
});
