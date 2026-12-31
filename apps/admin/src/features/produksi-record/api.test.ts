import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
vi.mock("@deera/shared/lib/edgeFunction", () => ({
  invokeEdgeFunction: (...a: any[]) => (invoke as any)(...a),
}));
const table = vi.hoisted(() => ({ read: vi.fn(), update: vi.fn() }));
vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: {
    from: (name: string) => ({
      select: (columns: string) => ({
        eq: (_: string, kode: string) => ({ maybeSingle: () => table.read(name, columns, kode) }),
      }),
      update: (values: unknown) => ({
        eq: (_: string, kode: string) => ({ select: () => table.update(name, values, kode) }),
      }),
    }),
  },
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
import { batchErrorText, PartialBatchError } from "./utils";

beforeEach(() => {
  vi.clearAllMocks();
  invoke.mockReset();
  table.read.mockReset().mockResolvedValue({ data: null, error: null });
  table.update.mockReset().mockResolvedValue({ data: [{ kode: "x" }], error: null });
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
    await deleteBatchAndProduct({ kode_produk: "D-01-OSK" } as never);
    expect(deleteProductCascade).toHaveBeenCalledWith("D-01-OSK", "produksi");
  });
});

describe("createBatches", () => {
  it("mengirim sampelId kalau batch dibuat dari rencana", async () => {
    invoke.mockResolvedValue({ id: "batch-1" });
    const entry = {
      kode: "D-01-OSK",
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

  it("memanggil create_produksi_batch dengan field yang benar, tanpa nama produk", async () => {
    invoke.mockResolvedValue({ id: "batch-1" });
    const entry = {
      kode: "D-01-OSK",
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
    expect(invoke.mock.calls[0]![2]).not.toHaveProperty("nama");
  });

  it("throw kalau RPC gagal", async () => {
    invoke.mockRejectedValue(new Error("gagal simpan batch"));
    const entry = {
      kode: "D-01-OSK",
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
      sizes,
    });
  });

  it("kartu jahit gagal dibuat -> batch TETAP tersimpan, kode masuk ke failures", async () => {
    invoke.mockResolvedValue({ id: "batch-new-1" });
    vi.mocked(createJahitCardsForBatch).mockRejectedValueOnce(new Error("RLS violation"));
    const entry = {
      kode: "D-01-OSK",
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

  it("adds a new size and color to the product, and leaves its prices alone", async () => {
    invoke.mockResolvedValue(null);
    table.read.mockResolvedValue({
      data: {
        bahan: "Katun",
        hpp: 90000,
        variants: [{ size: "Midi", harga: 150000 }],
        warna: ["HITAM"],
      },
      error: null,
    });
    const sizes = [
      { size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] },
      {
        size: "Gamis",
        warna: [
          { warna: "PUTIH", qty: 2 },
          { warna: "BIRU", qty: 0 },
        ],
      },
    ];
    await updateBatch({ ...basePayload, sizes } as never, [], {} as never);
    expect(table.update).toHaveBeenCalledTimes(1);
    expect(table.update).toHaveBeenCalledWith(
      "products",
      {
        variants: [
          { size: "Midi", harga: 150000 },
          { size: "Gamis", harga: 0, ld: 110, pb: 140 },
        ],
        warna: ["HITAM", "PUTIH"],
      },
      "D-01-OSK",
    );
  });

  it("a product that has it all is not written, and a failed read never blocks the batch", async () => {
    invoke.mockResolvedValue(null);
    const sizes = [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }];
    table.read.mockResolvedValueOnce({
      data: { bahan: null, hpp: 0, variants: [{ size: "Midi", harga: 1 }], warna: ["HITAM"] },
      error: null,
    });
    await updateBatch({ ...basePayload, sizes } as never, [], {} as never);
    expect(table.update).not.toHaveBeenCalled();
    table.read.mockResolvedValueOnce({ data: null, error: { message: "offline" } });
    await updateBatch({ ...basePayload, sizes } as never, [], {} as never);
    expect(createJahitCardsForBatch).toHaveBeenCalledTimes(2);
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
    });
  });
});

describe("cutting a code that already exists", () => {
  const cut = (o = {}) => ({
    kode: "D-01-OSK",
    bahan: "",
    activeVariants: [
      { size: "Midi", ld: 110, pb: 130 },
      { size: "Gamis", ld: 110, pb: 140 },
    ],
    warnaList: ["HITAM", "NAVY"],
    sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }],
    totalKain: 5,
    template: null as never,
    upahJahit: 25000,
    ...o,
  });
  const shared = { batchNo: "PROD-1", tanggal: "2026-12-29" };
  const product = {
    bahan: "Oskelin",
    hpp: 85000,
    variants: [
      { size: "Super Jumbo", harga: 300000, ld: 130, pb: 140 },
      { size: "Midi", harga: 250000, ld: 111, pb: 131 },
    ],
    warna: ["MERAH", "HITAM"],
  };
  const variants = [
    { size: "Midi", harga: 250000, ld: 111, pb: 131 },
    { size: "Gamis", harga: 0, ld: 110, pb: 140 },
    { size: "Super Jumbo", harga: 300000, ld: 130, pb: 140 },
  ];
  const sent = (n = 0) =>
    invoke.mock.calls.filter((c) => c[1] === "batch-create")[n]?.[2] as Record<string, unknown>;

  beforeEach(() => {
    invoke.mockResolvedValue({ id: "b1" });
    table.read.mockResolvedValue({ data: product, error: null });
  });

  it("keeps its prices, sizes, colors, fabric and HPP", async () => {
    const result = await createBatches([cut()], shared);
    expect(table.read).toHaveBeenCalledWith("products", expect.any(String), "D-01-OSK");
    expect(sent()).toMatchObject({
      bahan: "Oskelin",
      activeVariants: variants,
      warnaList: ["MERAH", "HITAM", "NAVY"],
      totalKain: 5,
      upahJahit: 25000,
      sizes: cut().sizes,
      template: null,
    });
    expect(table.update).toHaveBeenCalledTimes(1);
    expect(table.update).toHaveBeenCalledWith(
      "products",
      { bahan: "Oskelin", hpp: 85000, variants, warna: ["MERAH", "HITAM", "NAVY"] },
      "D-01-OSK",
    );
    expect(result).toEqual({ failures: [] });
  });

  it("reads the product right before the batch is saved, for every code again", async () => {
    await createBatches([cut(), cut({ kode: "D-02-OSK" })], shared);
    const [firstRead, secondRead] = table.read.mock.invocationCallOrder as [number, number];
    const saves = invoke.mock.calls.flatMap((c, i) =>
      c[1] === "batch-create" ? [invoke.mock.invocationCallOrder[i]!] : [],
    );
    expect(firstRead).toBeLessThan(saves[0]!);
    expect(secondRead).toBeGreaterThan(saves[0]!);
    expect(secondRead).toBeLessThan(saves[1]!);
  });

  it("a new fabric and a filled HPP replace the old ones", async () => {
    const template = { total_hpp: 90000, bahan_items: [] };
    await createBatches([cut({ bahan: "Rayon", template })], shared);
    expect(table.update.mock.calls[0]![1]).toMatchObject({ bahan: "Rayon", hpp: 90000, variants });
  });

  it("an HPP with only fabrics recorded does not wipe the known HPP", async () => {
    await createBatches([cut({ template: { total_hpp: 0, bahan_items: [] } })], shared);
    expect(table.update.mock.calls[0]![1]).toMatchObject({ hpp: 85000 });
  });

  it("writes nothing extra when there was no price or HPP yet", async () => {
    table.read.mockResolvedValue({
      data: { bahan: null, hpp: 0, variants: [], warna: null },
      error: null,
    });
    await createBatches([cut()], shared);
    expect(sent()).toMatchObject({ warnaList: ["HITAM", "NAVY"] });
    expect(table.update).not.toHaveBeenCalled();
  });

  it("a new code sends exactly what it always sent", async () => {
    table.read.mockResolvedValue({ data: null, error: null });
    await createBatches([cut()], shared);
    expect(sent()).toEqual({ ...cut(), ...shared });
    expect(sent().activeVariants).toEqual(cut().activeVariants);
    expect(table.update).not.toHaveBeenCalled();
  });

  it("saves nothing when the product can't be read", async () => {
    table.read.mockResolvedValue({ data: null, error: new Error("Failed to fetch") });
    const err = await createBatches([cut()], shared).catch((e: unknown) => e);
    expect(batchErrorText("menyimpan batch", err)).toMatch(/Data D-01-OSK .* belum disimpan/);
    expect(invoke).not.toHaveBeenCalled();
    expect(table.update).not.toHaveBeenCalled();
  });

  it("tries again to put prices back, then says which ones are lost", async () => {
    vi.useFakeTimers();
    try {
      table.update.mockResolvedValueOnce({ data: null, error: new Error("offline") });
      const ok = createBatches([cut()], shared);
      await vi.runAllTimersAsync();
      expect(await ok).toEqual({ failures: [] });
      expect(table.update).toHaveBeenCalledTimes(2);

      table.update.mockResolvedValue({ data: [], error: null });
      const lost = createBatches([cut()], shared);
      await vi.runAllTimersAsync();
      expect(await lost).toEqual({
        failures: [],
        lostPrices: [
          expect.stringMatching(/^D-01-OSK: Midi Rp\s250\.000, Super Jumbo Rp\s300\.000, HPP/),
        ],
      });
      expect(table.update).toHaveBeenCalledTimes(5);
    } finally {
      vi.useRealTimers();
    }
  });

  it("codes added while editing a batch are kept the same way", async () => {
    const payload = { initial: { id: "b9", kode_produk: "D-09-OSK" }, kode: "D-09-OSK", sizes: [] };
    await updateBatch(payload as never, [cut()], shared);
    expect(table.update.mock.calls[0]![1]).toMatchObject({ variants, hpp: 85000 });
  });

  it("says how many codes were saved when a later one fails", async () => {
    invoke.mockResolvedValueOnce({ id: "b1" }).mockRejectedValueOnce(new Error("Failed to fetch"));
    const err = await createBatches([cut(), cut({ kode: "D-02-OSK" })], shared).catch((e) => e);
    expect(err).toBeInstanceOf(PartialBatchError);
    expect(err).toMatchObject({ saved: 1, result: { failures: [] } });
    expect(batchErrorText("menyimpan batch", err)).toContain("Periksa internet");
  });
});
