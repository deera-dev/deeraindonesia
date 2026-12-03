import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({ supabase: { from: vi.fn() } }));
vi.mock("../history/api", () => ({ logHistory: vi.fn().mockResolvedValue(undefined) }));
vi.mock("../produksi-jahit/api", () => ({
  createJahitCardsForBatch: vi.fn().mockResolvedValue([]),
  renameJahitCardsForBatch: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../produksi-hpp/api", () => ({
  seedHppTemplateBahan: vi.fn().mockResolvedValue(undefined),
}));

import { supabase } from "@deera/shared/lib/supabase";
import { createJahitCardsForBatch, renameJahitCardsForBatch } from "../produksi-jahit/api";
import { seedHppTemplateBahan } from "../produksi-hpp/api";
import { fetchBatches, fetchHppTemplate, deleteBatchAndProduct, createBatches, updateBatch, resyncBahanDipakai } from "./api";

function makeBase() {
  return {
    select: vi.fn().mockReturnThis(),
    order:  vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq:     vi.fn().mockReturnThis(),
    upsert: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockReturnThis(),
    gte:    vi.fn().mockReturnThis(),
    lte:    vi.fn().mockReturnThis(),
    in:     vi.fn().mockReturnThis(),
    throwOnError: vi.fn().mockReturnThis(),
  };
}

function makeOrderChain(data = [], error = null) {
  const c = makeBase();
  c.order.mockResolvedValue({ data, error });
  return c;
}

function makeSingleChain(data, error = null) {
  const c = makeBase();
  c.single.mockResolvedValue({ data, error });
  return c;
}

function makeEqChain(data = null, error = null) {
  const c = makeBase();
  c.eq.mockResolvedValue({ data, error });
  return c;
}

function makeMaybeSingleChain(data = null, error = null) {
  const c = makeBase();
  c.maybeSingle.mockResolvedValue({ data, error });
  return c;
}

function makeUpsertChain(data = null, error = null, insertedBatch = { id: "b1" }) {
  const c = makeBase();
  c.upsert.mockResolvedValue({ data, error });
  c.single.mockResolvedValue({ data: error ? null : insertedBatch, error: null });
  return c;
}

beforeEach(() => vi.clearAllMocks());

describe("fetchBatches", () => {
  it("returns data", async () => {
    supabase.from.mockReturnValue(makeOrderChain([{ id: "b1" }]));
    expect(await fetchBatches()).toEqual([{ id: "b1" }]);
  });
  it("returns [] on null", async () => {
    supabase.from.mockReturnValue(makeOrderChain(null));
    expect(await fetchBatches()).toEqual([]);
  });
});

describe("fetchHppTemplate", () => {
  it("returns null for null kode", async () => {
    expect(await fetchHppTemplate(null)).toBeNull();
  });
  it("fetches by kode_produk", async () => {
    supabase.from.mockReturnValue(makeSingleChain({ id: "t1" }));
    expect(await fetchHppTemplate("D-01-OSK")).toEqual({ id: "t1" });
  });
  it("returns null when data null", async () => {
    supabase.from.mockReturnValue(makeSingleChain(null));
    expect(await fetchHppTemplate("D-01-OSK")).toBeNull();
  });
});

describe("deleteBatchAndProduct", () => {
  it("calls delete on multiple tables", async () => {
    const chain = makeEqChain();
    supabase.from.mockReturnValue(chain);
    await deleteBatchAndProduct({ kode_produk: "D-01-OSK", nama_produk: "Gamis" });
    expect(supabase.from).toHaveBeenCalledWith("produksi_batch");
    expect(supabase.from).toHaveBeenCalledWith("products");
    expect(chain.delete).toHaveBeenCalled();
  });
});

describe("createBatches", () => {
  it("upserts products and inserts batch for each entry", async () => {
    const chain = makeUpsertChain();
    supabase.from.mockReturnValue(chain);
    const entry = {
      kode: "D-01-OSK", nama: "Gamis", bahan: "OSK",
      activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
      warnaList: ["HITAM"],
      sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }],
      totalKain: 5, template: null, batchNo: "PROD-20240101-123",
      tanggal: "2024-01-01", catatan: "",
    };
    await createBatches([entry], {});
    expect(chain.upsert).toHaveBeenCalled();
  });

  it("throws when products upsert errors", async () => {
    const chain = makeUpsertChain(null, null);
    chain.upsert.mockResolvedValue({ error: new Error("upsert fail") });
    supabase.from.mockReturnValue(chain);
    const entry = {
      kode: "D-01-OSK", nama: "Gamis", bahan: "OSK",
      activeVariants: [], warnaList: [],
      sizes: [], totalKain: 0, template: null,
      batchNo: "PROD-X", tanggal: "2024-01-01", catatan: "",
    };
    await expect(createBatches([entry], {})).rejects.toThrow("upsert fail");
  });

  it("inserts upah_jahit into produksi_batch", async () => {
    const chain = makeUpsertChain();
    supabase.from.mockReturnValue(chain);
    const entry = {
      kode: "D-01-OSK", nama: "Gamis", bahan: "OSK",
      activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
      warnaList: ["HITAM"],
      sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }],
      totalKain: 5, template: null, batchNo: "PROD-20240101-123",
      tanggal: "2024-01-01", catatan: "", upahJahit: 25000,
    };
    await createBatches([entry], {});
    expect(chain.insert).toHaveBeenCalledWith(
      expect.objectContaining({ upah_jahit: 25000 }),
    );
  });

  it("defaults upah_jahit to 0 when not provided", async () => {
    const chain = makeUpsertChain();
    supabase.from.mockReturnValue(chain);
    const entry = {
      kode: "D-01-OSK", nama: "Gamis", bahan: "OSK",
      activeVariants: [], warnaList: [],
      sizes: [], totalKain: 0, template: null,
      batchNo: "PROD-X", tanggal: "2024-01-01", catatan: "",
    };
    await createBatches([entry], {});
    expect(chain.insert).toHaveBeenCalledWith(
      expect.objectContaining({ upah_jahit: 0 }),
    );
  });

  it("membuat kartu Jahit dari batch yang baru diinsert (permintaan Denny 2026-09)", async () => {
    const chain = makeUpsertChain(null, null, { id: "batch-new-1" });
    supabase.from.mockReturnValue(chain);
    const sizes = [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }];
    const entry = {
      kode: "D-01-OSK", nama: "Gamis", bahan: "OSK",
      activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
      warnaList: ["HITAM"],
      sizes, totalKain: 5, template: null, batchNo: "PROD-20240101-123",
      tanggal: "2024-01-01", catatan: "",
    };
    await createBatches([entry], {});
    await Promise.resolve();
    expect(createJahitCardsForBatch).toHaveBeenCalledWith({
      batchId: "batch-new-1", kode: "D-01-OSK", nama: "Gamis", sizes,
    });
  });

  // BUG FIX (Desember 2026, laporan admin: "kode 108 ga ada di Kanban
  // Jahit padahal di produksi ada") — sebelumnya fire-and-forget, gagal
  // cuma console.warn jadi tidak ketahuan. Batch & produk tetap harus
  // berhasil disimpan (bagian yang penting), tapi kegagalan kartu jahit
  // sekarang dikembalikan ke caller lewat `failures` supaya UI bisa
  // kasih tahu admin saat itu juga.
  it("kartu jahit gagal dibuat -> batch TETAP tersimpan, kode masuk ke failures", async () => {
    const chain = makeUpsertChain(null, null, { id: "batch-new-1" });
    supabase.from.mockReturnValue(chain);
    createJahitCardsForBatch.mockRejectedValueOnce(new Error("RLS violation"));
    const entry = {
      kode: "D-01-OSK", nama: "Gamis", bahan: "OSK",
      activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
      warnaList: ["HITAM"],
      sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }],
      totalKain: 5, template: null, batchNo: "PROD-20240101-123",
      tanggal: "2024-01-01", catatan: "",
    };
    const { failures } = await createBatches([entry], {});
    expect(failures).toEqual(["D-01-OSK"]);
    expect(chain.insert).toHaveBeenCalled(); // batch tetap kesimpan
  });

  it("kartu jahit berhasil -> failures kosong", async () => {
    const chain = makeUpsertChain(null, null, { id: "batch-new-1" });
    supabase.from.mockReturnValue(chain);
    const entry = {
      kode: "D-01-OSK", nama: "Gamis", bahan: "OSK",
      activeVariants: [], warnaList: [],
      sizes: [], totalKain: 5, template: null, batchNo: "PROD-X",
      tanggal: "2024-01-01", catatan: "",
    };
    const { failures } = await createBatches([entry], {});
    expect(failures).toEqual([]);
  });

  it("calls seedHppTemplateBahan with kode & shared bahanList when provided", async () => {
    const chain = makeUpsertChain(null, null, { id: "batch-new-1" });
    supabase.from.mockReturnValue(chain);
    const bahanList = [{ id: "b1", nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", harga_satuan: 25000, _type: "beli" }];
    const entry = {
      kode: "D-01-OSK", nama: "Gamis", bahan: "OSK",
      activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
      warnaList: ["HITAM"],
      sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }],
      totalKain: 5, template: null, batchNo: "PROD-20240101-123",
      tanggal: "2024-01-01", catatan: "",
    };
    await createBatches([entry], { bahanList });
    expect(seedHppTemplateBahan).toHaveBeenCalledWith("D-01-OSK", bahanList);
  });

  it("does not call seedHppTemplateBahan when bahanList is empty/missing", async () => {
    const chain = makeUpsertChain(null, null, { id: "batch-new-1" });
    supabase.from.mockReturnValue(chain);
    const entry = {
      kode: "D-01-OSK", nama: "Gamis", bahan: "OSK",
      activeVariants: [], warnaList: [], sizes: [], totalKain: 5, template: null,
      batchNo: "PROD-X", tanggal: "2024-01-01", catatan: "",
    };
    await createBatches([entry], {});
    expect(seedHppTemplateBahan).not.toHaveBeenCalled();
  });

  it("batch tetap tersimpan meski seedHppTemplateBahan gagal", async () => {
    const chain = makeUpsertChain(null, null, { id: "batch-new-1" });
    supabase.from.mockReturnValue(chain);
    seedHppTemplateBahan.mockRejectedValueOnce(new Error("insert gagal"));
    const bahanList = [{ id: "b1", nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", harga_satuan: 25000, _type: "beli" }];
    const entry = {
      kode: "D-01-OSK", nama: "Gamis", bahan: "OSK",
      activeVariants: [], warnaList: [], sizes: [], totalKain: 5, template: null,
      batchNo: "PROD-X", tanggal: "2024-01-01", catatan: "",
    };
    await expect(createBatches([entry], { bahanList })).resolves.toEqual({ failures: [] });
  });
});

describe("updateBatch", () => {
  function mockFromForUnchangedKode({ productExists = true } = {}) {
    const productsChain = makeMaybeSingleChain(productExists ? { kode: "D-01-OSK" } : null);
    const otherChain = makeEqChain();
    supabase.from.mockImplementation((table) => (table === "products" ? productsChain : otherChain));
    return { productsChain, otherChain };
  }

  it("calls update on produksi_batch", async () => {
    const { otherChain } = mockFromForUnchangedKode();
    const payload = {
      initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
      kode: "D-01-OSK", nama: "Gamis", tanggal: "2024-01-15",
      totalKain: 12, sizes: [], bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
    };
    await updateBatch(payload, [], {});
    expect(otherChain.update).toHaveBeenCalled();
  });

  it("persists upah_jahit in the update payload", async () => {
    const { otherChain } = mockFromForUnchangedKode();
    const payload = {
      initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
      kode: "D-01-OSK", nama: "Gamis", tanggal: "2024-01-15",
      totalKain: 12, sizes: [], bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
      upahJahit: 30000,
    };
    await updateBatch(payload, [], {});
    expect(otherChain.update).toHaveBeenCalledWith(
      expect.objectContaining({ upah_jahit: 30000 }),
    );
  });

  it("defaults upah_jahit to 0 when not provided", async () => {
    const { otherChain } = mockFromForUnchangedKode();
    const payload = {
      initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
      kode: "D-01-OSK", nama: "Gamis", tanggal: "2024-01-15",
      totalKain: 12, sizes: [], bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
    };
    await updateBatch(payload, [], {});
    expect(otherChain.update).toHaveBeenCalledWith(
      expect.objectContaining({ upah_jahit: 0 }),
    );
  });

  it("sinkron kartu Jahit pakai batch_id yang sudah ada (permintaan Denny 2026-09)", async () => {
    mockFromForUnchangedKode();
    const sizes = [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }, { warna: "PUTIH", qty: 2 }] }];
    const payload = {
      initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
      kode: "D-01-OSK", nama: "Gamis", tanggal: "2024-01-15",
      totalKain: 12, sizes, bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
    };
    await updateBatch(payload, [], {});
    await Promise.resolve();
    expect(createJahitCardsForBatch).toHaveBeenCalledWith({
      batchId: "b1", kode: "D-01-OSK", nama: "Gamis", sizes,
    });
  });

  // BUG FIX (Desember 2026) — lihat catatan sama di describe("createBatches").
  it("kartu jahit gagal dibuat saat edit -> batch TETAP ter-update, jahitCardsError dikembalikan", async () => {
    const { otherChain } = mockFromForUnchangedKode();
    createJahitCardsForBatch.mockRejectedValueOnce(new Error("RLS violation"));
    const sizes = [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }];
    const payload = {
      initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
      kode: "D-01-OSK", nama: "Gamis", tanggal: "2024-01-15",
      totalKain: 12, sizes, bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
    };
    const { jahitCardsError } = await updateBatch(payload, [], {});
    expect(jahitCardsError).toBeInstanceOf(Error);
    expect(jahitCardsError.message).toBe("RLS violation");
    expect(otherChain.update).toHaveBeenCalled(); // batch tetap ter-update
  });

  it("kartu jahit berhasil saat edit -> jahitCardsError null", async () => {
    mockFromForUnchangedKode();
    const payload = {
      initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
      kode: "D-01-OSK", nama: "Gamis", tanggal: "2024-01-15",
      totalKain: 12, sizes: [], bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
    };
    const { jahitCardsError } = await updateBatch(payload, [], {});
    expect(jahitCardsError).toBeNull();
  });

  describe("extraEntries (bug fix — sebelumnya diterima tapi tidak pernah disimpan)", () => {
    const payload = {
      initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
      kode: "D-01-OSK", nama: "Gamis", tanggal: "2024-01-15",
      totalKain: 12, sizes: [], bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
    };
    function makeExtraEntry(kode) {
      return {
        kode, nama: "Produk Tambahan", bahan: "OSK",
        activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
        warnaList: ["HITAM"],
        sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 3 }] }],
        totalKain: 3, template: null,
      };
    }

    it("produk tambahan ikut disimpan ke produksi_batch (bukan di-drop diam-diam)", async () => {
      const { otherChain } = mockFromForUnchangedKode();
      await updateBatch(payload, [makeExtraEntry("D-09-OSK")], { batchNo: "PROD-NEW", tanggal: "2024-01-15" });
      expect(otherChain.insert).toHaveBeenCalledWith(
        expect.objectContaining({ kode_produk: "D-09-OSK" }),
      );
    });

    it("mengembalikan extraFailures saat kartu jahit produk tambahan gagal dibuat", async () => {
      mockFromForUnchangedKode();
      createJahitCardsForBatch.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error("RLS violation"));
      const { extraFailures } = await updateBatch(
        payload,
        [makeExtraEntry("D-09-OSK")],
        { batchNo: "PROD-NEW", tanggal: "2024-01-15" },
      );
      expect(extraFailures).toEqual(["D-09-OSK"]);
    });

    it("extraFailures kosong saat tidak ada produk tambahan", async () => {
      mockFromForUnchangedKode();
      const { extraFailures } = await updateBatch(payload, [], {});
      expect(extraFailures).toEqual([]);
    });

    it("meneruskan shared.bahanList ke seedHppTemplateBahan untuk setiap produk tambahan", async () => {
      mockFromForUnchangedKode();
      const bahanList = [{ id: "b1", nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", harga_satuan: 25000, _type: "beli" }];
      await updateBatch(payload, [makeExtraEntry("D-09-OSK")], { batchNo: "PROD-NEW", tanggal: "2024-01-15", bahanList });
      expect(seedHppTemplateBahan).toHaveBeenCalledWith("D-09-OSK", bahanList);
    });
  });

  describe("ensureProductForKode (bugfix FK saat edit batch)", () => {
    it("kode TIDAK berubah & baris products sudah ada -> tidak upsert/insert products lagi", async () => {
      const { productsChain, otherChain } = mockFromForUnchangedKode({ productExists: true });
      const payload = {
        initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
        kode: "D-01-OSK", nama: "Gamis", tanggal: "2024-01-15",
        totalKain: 12, sizes: [], bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
      };
      await updateBatch(payload, [], {});
      expect(productsChain.maybeSingle).toHaveBeenCalled();
      expect(productsChain.upsert).not.toHaveBeenCalled();
      expect(otherChain.update).toHaveBeenCalled();
      expect(renameJahitCardsForBatch).not.toHaveBeenCalled();
    });

    it("kode TIDAK berubah tapi baris products HILANG (anomali) -> self-heal via upsert sebelum update produksi_batch", async () => {
      const { productsChain, otherChain } = mockFromForUnchangedKode({ productExists: false });
      const sizes = [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }];
      const payload = {
        initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
        kode: "D-01-OSK", nama: "Gamis", tanggal: "2024-01-15",
        totalKain: 12, sizes, bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
      };
      await updateBatch(payload, [], {});
      expect(productsChain.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ kode: "D-01-OSK", nama: "Gamis" }),
        { onConflict: "kode" },
      );
      expect(otherChain.update).toHaveBeenCalled();
    });

    it("kode BERUBAH & kode baru belum dipakai -> rename baris products lama ke kode baru", async () => {
      const productsChain = makeBase();
      productsChain.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
      productsChain.select.mockReturnValueOnce(productsChain).mockResolvedValueOnce({
        data: [{ kode: "D-02-OSK" }],
        error: null,
      });
      const otherChain = makeEqChain();
      supabase.from.mockImplementation((table) => (table === "products" ? productsChain : otherChain));

      const payload = {
        initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
        kode: "D-02-OSK", nama: "Gamis", tanggal: "2024-01-15",
        totalKain: 12, sizes: [], bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
      };
      await updateBatch(payload, [], {});
      await Promise.resolve();

      expect(productsChain.update).toHaveBeenCalledWith({ kode: "D-02-OSK" });
      expect(productsChain.insert).not.toHaveBeenCalled();
      expect(otherChain.update).toHaveBeenCalledWith(
        expect.objectContaining({ kode_produk: "D-02-OSK" }),
      );
      expect(otherChain.delete).toHaveBeenCalled();
      expect(renameJahitCardsForBatch).toHaveBeenCalledWith({
        batchId: "b1", kode: "D-02-OSK", nama: "Gamis",
      });
    });

    it("kode BERUBAH tapi baris products lama sudah tidak ada -> insert baris baru dari data batch", async () => {
      const productsChain = makeBase();
      productsChain.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
      productsChain.select.mockReturnValueOnce(productsChain).mockResolvedValueOnce({
        data: [],
        error: null,
      });
      const otherChain = makeEqChain();
      supabase.from.mockImplementation((table) => (table === "products" ? productsChain : otherChain));

      const sizes = [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }];
      const payload = {
        initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
        kode: "D-02-OSK", nama: "Gamis", tanggal: "2024-01-15",
        totalKain: 12, sizes, bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
      };
      await updateBatch(payload, [], {});
      await Promise.resolve();

      expect(productsChain.insert).toHaveBeenCalledWith(
        expect.objectContaining({ kode: "D-02-OSK", nama: "Gamis" }),
      );
      expect(otherChain.update).toHaveBeenCalledWith(
        expect.objectContaining({ kode_produk: "D-02-OSK" }),
      );
      expect(renameJahitCardsForBatch).toHaveBeenCalledWith({
        batchId: "b1", kode: "D-02-OSK", nama: "Gamis",
      });
    });

    it("kode BERUBAH ke kode yang sudah dipakai produk lain -> throw, TIDAK menyentuh produksi_batch", async () => {
      const productsChain = makeMaybeSingleChain({ kode: "D-02-OSK" });
      const otherChain = makeEqChain();
      supabase.from.mockImplementation((table) => (table === "products" ? productsChain : otherChain));

      const payload = {
        initial: { id: "b1", kode_produk: "D-01-OSK", batch_no: "PROD-OLD", tanggal_produksi: "2024-01-01", total_kain: 10 },
        kode: "D-02-OSK", nama: "Gamis", tanggal: "2024-01-15",
        totalKain: 12, sizes: [], bahanDipakai: [], batchNo: "PROD-NEW", catatan: "",
      };
      await expect(updateBatch(payload, [], {})).rejects.toThrow("sudah dipakai produk lain");
      expect(otherChain.update).not.toHaveBeenCalled();
      expect(renameJahitCardsForBatch).not.toHaveBeenCalled();
    });
  });
});

describe("resyncBahanDipakai", () => {
  const batch = {
    id: "b1",
    kode_produk: "D-01-OSK",
    nama_produk: "Gamis",
    batch_no: "PROD-20240101-111",
    total_kain: 10,
    hpp_per_item: 0,
    hpp_snapshot: null,
  };

  it("throws when template tidak ditemukan (bahan_items kosong/null)", async () => {
    supabase.from.mockReturnValue(makeSingleChain(null));
    await expect(resyncBahanDipakai(batch)).rejects.toThrow("belum punya Template HPP");
  });

  it("throws when template ada tapi bahan_items kosong", async () => {
    supabase.from.mockReturnValue(makeSingleChain({ bahan_items: [] }));
    await expect(resyncBahanDipakai(batch)).rejects.toThrow("belum punya Template HPP");
  });

  it("menghitung bahan_dipakai dari template.bahan_items x total_kain, lalu update batch", async () => {
    const tplChain = makeSingleChain({
      total_hpp: 50000,
      bahan_items: [
        { nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", qty_per_baju: 1.5 },
      ],
    });
    const updateChain = makeEqChain();
    supabase.from.mockImplementation((table) =>
      table === "hpp_template" ? tplChain : updateChain,
    );

    const result = await resyncBahanDipakai(batch);

    expect(result).toEqual([
      { nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", jumlah: 15 },
    ]);
    expect(updateChain.update).toHaveBeenCalledWith(
      expect.objectContaining({
        bahan_dipakai: [{ nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", jumlah: 15 }],
      }),
    );
    expect(updateChain.eq).toHaveBeenCalledWith("id", "b1");
  });

  it("tidak menimpa hpp_snapshot yang sudah ada", async () => {
    const existingSnapshot = { total_hpp: 40000, bahan_items: [] };
    const batchWithSnapshot = { ...batch, hpp_snapshot: existingSnapshot };
    const tplChain = makeSingleChain({
      total_hpp: 50000,
      bahan_items: [{ nama_bahan: "Wolfis", satuan: "yard", qty_per_baju: 1 }],
    });
    const updateChain = makeEqChain();
    supabase.from.mockImplementation((table) =>
      table === "hpp_template" ? tplChain : updateChain,
    );

    await resyncBahanDipakai(batchWithSnapshot);

    expect(updateChain.update).toHaveBeenCalledWith(
      expect.objectContaining({ hpp_snapshot: existingSnapshot }),
    );
  });

  it("mempertahankan hpp_per_item yang sudah > 0, tidak menimpa dengan template.total_hpp", async () => {
    const batchWithHpp = { ...batch, hpp_per_item: 75000 };
    const tplChain = makeSingleChain({
      total_hpp: 50000,
      bahan_items: [{ nama_bahan: "Wolfis", satuan: "yard", qty_per_baju: 1 }],
    });
    const updateChain = makeEqChain();
    supabase.from.mockImplementation((table) =>
      table === "hpp_template" ? tplChain : updateChain,
    );

    await resyncBahanDipakai(batchWithHpp);

    expect(updateChain.update).toHaveBeenCalledWith(
      expect.objectContaining({ hpp_per_item: 75000 }),
    );
  });

  it("throws saat update produksi_batch gagal", async () => {
    const tplChain = makeSingleChain({
      total_hpp: 50000,
      bahan_items: [{ nama_bahan: "Wolfis", satuan: "yard", qty_per_baju: 1 }],
    });
    const updateChain = makeEqChain(null, new Error("update gagal"));
    supabase.from.mockImplementation((table) =>
      table === "hpp_template" ? tplChain : updateChain,
    );

    await expect(resyncBahanDipakai(batch)).rejects.toThrow("update gagal");
  });
});
