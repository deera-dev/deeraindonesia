import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
vi.mock("@deera/shared/lib/edgeFunction", () => ({
  invokeEdgeFunction: (...a: any[]) => (invoke as any)(...a),
}));
vi.mock("../produk/api", () => ({ deleteProductCascade: vi.fn().mockResolvedValue(undefined) }));
vi.mock("../produksi-jahit/api", () => ({
  createJahitCardsForBatch: vi.fn().mockResolvedValue([]),
  renameJahitCardsForBatch: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../produksi-hpp/api", () => ({
  seedHppTemplateBahan: vi.fn().mockResolvedValue(undefined),
}));

import { deleteProductCascade } from "../produk/api";
import { seedHppTemplateBahan } from "../produksi-hpp/api";
import { createJahitCardsForBatch, renameJahitCardsForBatch } from "../produksi-jahit/api";
import {
  createBatches,
  deleteBatchAndProduct,
  fetchBatches,
  fetchHppTemplate,
  fetchKaryawanPotong,
  resyncBahanDipakai,
  updateBatch,
} from "./api";

beforeEach(() => {
  vi.clearAllMocks();
  invoke.mockReset();
});

describe("baca batch lewat admin-produksi", () => {
  it("fetchBatches dan fetchKaryawanPotong", async () => {
    invoke.mockResolvedValueOnce([{ id: "b1" }]).mockResolvedValueOnce([{ id: "k1", nama: "Ani" }]);
    expect(await fetchBatches()).toEqual([{ id: "b1" }]);
    expect(await fetchKaryawanPotong()).toEqual([{ id: "k1", nama: "Ani" }]);
    expect(invoke).toHaveBeenNthCalledWith(1, "admin-produksi", "batch-list", undefined);
    expect(invoke).toHaveBeenNthCalledWith(2, "admin-produksi", "batch-karyawan-potong", undefined);
  });

  it("fetchHppTemplate tanpa kode tidak memanggil server", async () => {
    expect(await fetchHppTemplate(null)).toBeNull();
    expect(invoke).not.toHaveBeenCalled();
  });

  it("fetchHppTemplate per kode", async () => {
    invoke.mockResolvedValueOnce({ id: "t1" });
    expect(await fetchHppTemplate("D-01-OSK")).toEqual({ id: "t1" });
    expect(invoke).toHaveBeenCalledWith("admin-produksi", "batch-hpp-template", {
      kode: "D-01-OSK",
    });
  });
});

describe("resyncBahanDipakai", () => {
  it("mengirim batch dan mengembalikan bahan dipakai", async () => {
    invoke.mockResolvedValueOnce([{ nama_bahan: "C", jumlah: 20 }]);
    const batch = { id: "b1", kode_produk: "D-01-OSK", total_kain: 10 };
    expect(await resyncBahanDipakai(batch as never)).toEqual([{ nama_bahan: "C", jumlah: 20 }]);
    expect(invoke).toHaveBeenCalledWith("admin-produksi", "batch-resync-bahan", { batch });
  });

  it("meneruskan pesan error dari server", async () => {
    invoke.mockRejectedValueOnce(
      new Error("Produk D-01-OSK belum punya Template HPP dengan bahan."),
    );
    await expect(resyncBahanDipakai({ id: "b1" } as never)).rejects.toThrow(
      "belum punya Template HPP",
    );
  });
});

describe("deleteBatchAndProduct", () => {
  it("memanggil deleteProductCascade dengan kode & sumber produksi", async () => {
    await deleteBatchAndProduct({ kode_produk: "D-01-OSK", nama_produk: "Gamis" } as never);
    expect(deleteProductCascade).toHaveBeenCalledWith("D-01-OSK", "produksi");
  });
});

describe("createBatches", () => {
  it("mengirim sampelId kalau batch dibuat dari rencana", async () => {
    invoke.mockResolvedValue({ id: "batch-1" });
    const entry = {
      kode: "D-01-OSK",
      nama: "Gamis",
      sizes: [],
      activeVariants: [],
      warnaList: [],
      totalKain: 1,
      template: null,
    };
    await createBatches([entry] as never, { sampelId: "s1", batchNo: "B", tanggal: "2026-12-27" });
    expect(invoke).toHaveBeenCalledWith(
      "admin-produksi",
      "batch-create",
      expect.objectContaining({ kode: "D-01-OSK", sampelId: "s1" }),
    );
    invoke.mockClear();
    await createBatches([entry] as never, { batchNo: "B", tanggal: "2026-12-27" });
    expect(invoke.mock.calls[0]![2]).not.toHaveProperty("sampelId");
  });

  it("memanggil create_produksi_batch dengan field yang benar", async () => {
    invoke.mockResolvedValue({ id: "batch-1" });
    const entry = {
      kode: "D-01-OSK",
      nama: "Gamis",
      bahan: "OSK",
      activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
      warnaList: ["HITAM"],
      sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }],
      totalKain: 5,
      template: null,
      batchNo: "PROD-20240101-123",
      tanggal: "2024-01-01",
      catatan: "",
    };
    await createBatches([entry], {} as never);
    expect(invoke).toHaveBeenCalledWith(
      "admin-produksi",
      "batch-create",
      expect.objectContaining({
        kode: "D-01-OSK",
        batchNo: "PROD-20240101-123",
        warnaList: ["HITAM"],
      }),
    );
  });

  it("throw kalau RPC gagal", async () => {
    invoke.mockRejectedValue(new Error("gagal simpan batch"));
    const entry = {
      kode: "D-01-OSK",
      nama: "Gamis",
      bahan: "OSK",
      activeVariants: [],
      warnaList: [],
      sizes: [],
      totalKain: 0,
      template: null,
      batchNo: "PROD-X",
      tanggal: "2024-01-01",
      catatan: "",
    };
    await expect(createBatches([entry], {} as never)).rejects.toThrow("gagal simpan batch");
  });

  it("membuat kartu Jahit dari batch yang baru diinsert (permintaan Denny 2026-09)", async () => {
    invoke.mockResolvedValue({ id: "batch-new-1" });
    const sizes = [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }];
    const entry = {
      kode: "D-01-OSK",
      nama: "Gamis",
      bahan: "OSK",
      activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
      warnaList: ["HITAM"],
      sizes,
      totalKain: 5,
      template: null,
      batchNo: "PROD-20240101-123",
      tanggal: "2024-01-01",
      catatan: "",
    };
    await createBatches([entry], {} as never);
    await Promise.resolve();
    expect(createJahitCardsForBatch).toHaveBeenCalledWith({
      batchId: "batch-new-1",
      kode: "D-01-OSK",
      nama: "Gamis",
      sizes,
    });
  });

  it("kartu jahit gagal dibuat -> batch TETAP tersimpan, kode masuk ke failures", async () => {
    invoke.mockResolvedValue({ id: "batch-new-1" });
    vi.mocked(createJahitCardsForBatch).mockRejectedValueOnce(new Error("RLS violation"));
    const entry = {
      kode: "D-01-OSK",
      nama: "Gamis",
      bahan: "OSK",
      activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
      warnaList: ["HITAM"],
      sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }],
      totalKain: 5,
      template: null,
      batchNo: "PROD-20240101-123",
      tanggal: "2024-01-01",
      catatan: "",
    };
    const { failures } = await createBatches([entry], {} as never);
    expect(failures).toEqual(["D-01-OSK"]);
    expect(invoke).toHaveBeenCalledWith("admin-produksi", "batch-create", expect.anything());
  });

  it("kartu jahit berhasil -> failures kosong", async () => {
    invoke.mockResolvedValue({ id: "batch-new-1" });
    const entry = {
      kode: "D-01-OSK",
      nama: "Gamis",
      bahan: "OSK",
      activeVariants: [],
      warnaList: [],
      sizes: [],
      totalKain: 5,
      template: null,
      batchNo: "PROD-X",
      tanggal: "2024-01-01",
      catatan: "",
    };
    const { failures } = await createBatches([entry], {} as never);
    expect(failures).toEqual([]);
  });

  it("calls seedHppTemplateBahan with kode & shared bahanList when provided", async () => {
    invoke.mockResolvedValue({ id: "batch-new-1" });
    const bahanList = [
      {
        id: "b1",
        nama_bahan: "Wolfis",
        kode_bahan: "WLF",
        satuan: "yard",
        harga_satuan: 25000,
        _type: "beli",
      },
    ];
    const entry = {
      kode: "D-01-OSK",
      nama: "Gamis",
      bahan: "OSK",
      activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
      warnaList: ["HITAM"],
      sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }],
      totalKain: 5,
      template: null,
      batchNo: "PROD-20240101-123",
      tanggal: "2024-01-01",
      catatan: "",
    };
    await createBatches([entry], { bahanList: bahanList as never } as never);
    expect(seedHppTemplateBahan).toHaveBeenCalledWith("D-01-OSK", bahanList);
  });

  it("does not call seedHppTemplateBahan when bahanList is empty/missing", async () => {
    invoke.mockResolvedValue({ id: "batch-new-1" });
    const entry = {
      kode: "D-01-OSK",
      nama: "Gamis",
      bahan: "OSK",
      activeVariants: [],
      warnaList: [],
      sizes: [],
      totalKain: 5,
      template: null,
      batchNo: "PROD-X",
      tanggal: "2024-01-01",
      catatan: "",
    };
    await createBatches([entry], {} as never);
    expect(seedHppTemplateBahan).not.toHaveBeenCalled();
  });

  it("batch tetap tersimpan meski seedHppTemplateBahan gagal", async () => {
    invoke.mockResolvedValue({ id: "batch-new-1" });
    vi.mocked(seedHppTemplateBahan).mockRejectedValueOnce(new Error("insert gagal"));
    const bahanList = [
      {
        id: "b1",
        nama_bahan: "Wolfis",
        kode_bahan: "WLF",
        satuan: "yard",
        harga_satuan: 25000,
        _type: "beli",
      },
    ];
    const entry = {
      kode: "D-01-OSK",
      nama: "Gamis",
      bahan: "OSK",
      activeVariants: [],
      warnaList: [],
      sizes: [],
      totalKain: 5,
      template: null,
      batchNo: "PROD-X",
      tanggal: "2024-01-01",
      catatan: "",
    };
    await expect(
      createBatches([entry], { bahanList: bahanList as never } as never),
    ).resolves.toEqual({ failures: [] });
  });
});

describe("updateBatch", () => {
  const basePayload = {
    initial: {
      id: "b1",
      kode_produk: "D-01-OSK",
      batch_no: "PROD-OLD",
      tanggal_produksi: "2024-01-01",
      total_kain: 10,
    },
    kode: "D-01-OSK",
    nama: "Gamis",
    tanggal: "2024-01-15",
    totalKain: 12,
    sizes: [],
    bahanDipakai: [],
    batchNo: "PROD-NEW",
    catatan: "",
  };

  it("memanggil update_produksi_batch dengan field yang benar", async () => {
    invoke.mockResolvedValue(null);
    await updateBatch(basePayload as never, [], {} as never);
    expect(invoke).toHaveBeenCalledWith(
      "admin-produksi",
      "batch-update",
      expect.objectContaining({
        initial: { id: "b1", kode_produk: "D-01-OSK" },
        kode: "D-01-OSK",
        batchNo: "PROD-NEW",
        totalKain: 12,
      }),
    );
  });

  it("meneruskan upah jahit dan tukang potong apa adanya", async () => {
    invoke.mockResolvedValue(null);
    await updateBatch(
      { ...basePayload, upahJahit: 30000, tukangPotongId: "k1" } as never,
      [],
      {} as never,
    );
    expect(invoke).toHaveBeenCalledWith(
      "admin-produksi",
      "batch-update",
      expect.objectContaining({ upahJahit: 30000, tukangPotongId: "k1" }),
    );
  });

  it("throw kalau RPC gagal (termasuk clash kode), tidak memanggil kartu Jahit", async () => {
    invoke.mockRejectedValue(
      new Error('Kode produk "D-02-OSK" sudah dipakai produk lain — pilih kode lain.'),
    );
    await expect(
      updateBatch({ ...basePayload, kode: "D-02-OSK" } as never, [], {} as never),
    ).rejects.toThrow("sudah dipakai produk lain");
    expect(createJahitCardsForBatch).not.toHaveBeenCalled();
    expect(renameJahitCardsForBatch).not.toHaveBeenCalled();
  });

  it("sinkron kartu Jahit pakai batch_id yang sudah ada (permintaan Denny 2026-09)", async () => {
    invoke.mockResolvedValue(null);
    const sizes = [
      {
        size: "Midi",
        warna: [
          { warna: "HITAM", qty: 5 },
          { warna: "PUTIH", qty: 2 },
        ],
      },
    ];
    await updateBatch({ ...basePayload, sizes } as never, [], {} as never);
    await Promise.resolve();
    expect(createJahitCardsForBatch).toHaveBeenCalledWith({
      batchId: "b1",
      kode: "D-01-OSK",
      nama: "Gamis",
      sizes,
    });
  });

  it("kode TIDAK berubah -> tidak memanggil renameJahitCardsForBatch", async () => {
    invoke.mockResolvedValue(null);
    await updateBatch(basePayload as never, [], {} as never);
    await Promise.resolve();
    expect(renameJahitCardsForBatch).not.toHaveBeenCalled();
  });

  it("kartu jahit gagal dibuat saat edit -> batch TETAP ter-update, jahitCardsError dikembalikan", async () => {
    invoke.mockResolvedValue({ id: "batch-x" });
    vi.mocked(createJahitCardsForBatch).mockRejectedValueOnce(new Error("RLS violation"));
    const sizes = [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }];
    const payload = {
      initial: {
        id: "b1",
        kode_produk: "D-01-OSK",
        batch_no: "PROD-OLD",
        tanggal_produksi: "2024-01-01",
        total_kain: 10,
      },
      kode: "D-01-OSK",
      nama: "Gamis",
      tanggal: "2024-01-15",
      totalKain: 12,
      sizes,
      bahanDipakai: [],
      batchNo: "PROD-NEW",
      catatan: "",
    };
    const { jahitCardsError } = await updateBatch(payload as never, [], {} as never);
    expect(jahitCardsError).toBeInstanceOf(Error);
    expect((jahitCardsError as Error).message).toBe("RLS violation");
    expect(invoke).toHaveBeenCalledWith("admin-produksi", "batch-update", expect.anything());
  });

  it("kartu jahit berhasil saat edit -> jahitCardsError null", async () => {
    invoke.mockResolvedValue({ id: "batch-x" });
    const payload = {
      initial: {
        id: "b1",
        kode_produk: "D-01-OSK",
        batch_no: "PROD-OLD",
        tanggal_produksi: "2024-01-01",
        total_kain: 10,
      },
      kode: "D-01-OSK",
      nama: "Gamis",
      tanggal: "2024-01-15",
      totalKain: 12,
      sizes: [],
      bahanDipakai: [],
      batchNo: "PROD-NEW",
      catatan: "",
    };
    const { jahitCardsError } = await updateBatch(payload as never, [], {} as never);
    expect(jahitCardsError).toBeNull();
  });

  describe("extraEntries (bug fix — sebelumnya diterima tapi tidak pernah disimpan)", () => {
    const payload = {
      initial: {
        id: "b1",
        kode_produk: "D-01-OSK",
        batch_no: "PROD-OLD",
        tanggal_produksi: "2024-01-01",
        total_kain: 10,
      },
      kode: "D-01-OSK",
      nama: "Gamis",
      tanggal: "2024-01-15",
      totalKain: 12,
      sizes: [],
      bahanDipakai: [],
      batchNo: "PROD-NEW",
      catatan: "",
    };
    function makeExtraEntry(kode) {
      return {
        kode,
        nama: "Produk Tambahan",
        bahan: "OSK",
        activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
        warnaList: ["HITAM"],
        sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 3 }] }],
        totalKain: 3,
        template: null,
      };
    }

    it("produk tambahan ikut disimpan ke produksi_batch (bukan di-drop diam-diam)", async () => {
      invoke.mockResolvedValue({ id: "batch-x" });
      await updateBatch(payload as never, [makeExtraEntry("D-09-OSK")], {
        batchNo: "PROD-NEW",
        tanggal: "2024-01-15",
      });
      expect(invoke).toHaveBeenCalledWith(
        "admin-produksi",
        "batch-create",
        expect.objectContaining({ kode: "D-09-OSK", batchNo: "PROD-NEW" }),
      );
    });

    it("mengembalikan extraFailures saat kartu jahit produk tambahan gagal dibuat", async () => {
      invoke.mockResolvedValue({ id: "batch-x" });
      vi.mocked(createJahitCardsForBatch)
        .mockResolvedValueOnce([])
        .mockRejectedValueOnce(new Error("RLS violation"));
      const { extraFailures } = await updateBatch(payload as never, [makeExtraEntry("D-09-OSK")], {
        batchNo: "PROD-NEW",
        tanggal: "2024-01-15",
      });
      expect(extraFailures).toEqual(["D-09-OSK"]);
    });

    it("extraFailures kosong saat tidak ada produk tambahan", async () => {
      invoke.mockResolvedValue({ id: "batch-x" });
      const { extraFailures } = await updateBatch(payload as never, [], {} as never);
      expect(extraFailures).toEqual([]);
    });

    it("meneruskan shared.bahanList ke seedHppTemplateBahan untuk setiap produk tambahan", async () => {
      invoke.mockResolvedValue({ id: "batch-x" });
      const bahanList = [
        {
          id: "b1",
          nama_bahan: "Wolfis",
          kode_bahan: "WLF",
          satuan: "yard",
          harga_satuan: 25000,
          _type: "beli",
        },
      ];
      await updateBatch(payload as never, [makeExtraEntry("D-09-OSK")], {
        batchNo: "PROD-NEW",
        tanggal: "2024-01-15",
        bahanList: bahanList as never,
      });
      expect(seedHppTemplateBahan).toHaveBeenCalledWith("D-09-OSK", bahanList);
    });
  });

  it("kode BERUBAH -> memanggil renameJahitCardsForBatch dengan kode baru", async () => {
    invoke.mockResolvedValue(null);
    await updateBatch({ ...basePayload, kode: "D-02-OSK" } as never, [], {} as never);
    await Promise.resolve();
    expect(renameJahitCardsForBatch).toHaveBeenCalledWith({
      batchId: "b1",
      kode: "D-02-OSK",
      nama: "Gamis",
    });
  });
});
