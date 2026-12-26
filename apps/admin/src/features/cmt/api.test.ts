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

const call = (n = 0) => invoke.mock.calls[n];

describe("generateKirimNo", () => {
  it("format CMT-YYYYMMDD-xxx", () => {
    expect(api.generateKirimNo()).toMatch(/^CMT-\d{8}-\d{3}$/);
  });
});

describe("cmt lewat admin-cmt", () => {
  it.each([
    ["fetchCmtJahitKirim", [], "jahit-kirim", undefined],
    ["fetchAvailablePotonganByKode", ["D-01"], "available-potongan", { kode: "D-01" }],
    [
      "updateHargaUpahKirim",
      [{ kirimNo: "CMT-1", hargaUpah: 9000 }],
      "update-harga-upah",
      { kirimNo: "CMT-1", hargaUpah: 9000 },
    ],
    [
      "setorKirimCmtJahit",
      [{ kirimNo: "CMT-1", tanggalSetor: "2026-12-26", itemsSetor: [{ id: "r1", qtySetor: 2 }] }],
      "setor-kirim",
      {
        kirimNo: "CMT-1",
        tanggalSetor: "2026-12-26",
        itemsSetor: [{ id: "r1", qtySetor: 2 }],
        catatan: undefined,
      },
    ],
    [
      "updateQtyKirimCmtJahitRows",
      [{ kirimNo: "CMT-1", items: [{ id: "r1", qty: 3 }] }],
      "update-qty",
      { kirimNo: "CMT-1", items: [{ id: "r1", qty: 3 }] },
    ],
    ["resyncKirimQtyFromCards", [["k1", "k1", "k2"]], "resync-qty", { kirimIds: ["k1", "k2"] }],
    [
      "batalKirimCmtJahit",
      [{ kirimNo: "CMT-1", ids: ["r1"] }],
      "batal-kirim",
      { kirimNo: "CMT-1", ids: ["r1"] },
    ],
    ["fetchCmtSetoranFull", [], "setoran-full", undefined],
    ["fetchCmtFullKirim", [], "full-kirim", undefined],
    ["deleteCmtFullKirim", ["f1"], "delete-full-kirim", { id: "f1" }],
    ["fetchCmtKasbon", [], "kasbon", undefined],
    ["deleteCmtKasbon", ["k1"], "delete-kasbon", { id: "k1" }],
    ["fetchGajiCmtFinalizedIds", [], "gaji-finalized-ids", undefined],
    ["saveCmtVendor", [{ nama: "Sri" }], "save-vendor", { nama: "Sri" }],
    [
      "saveCmtVendor",
      [{ nama: "Sri", lokasi: "Tegal" }],
      "save-vendor",
      { nama: "Sri", lokasi: "Tegal" },
    ],
    [
      "updateKirimCmtJahit",
      [{ kirimNo: "CMT-1", namaVendor: "Sri", tanggalKirim: "2026-12-26" }],
      "update-kirim",
      {
        kirimNo: "CMT-1",
        namaVendor: "Sri",
        tanggalKirim: "2026-12-26",
        estimasiSelesai: undefined,
        catatan: undefined,
      },
    ],
  ])("%s -> %s", async (fn, args, action, input) => {
    await api[fn](...args);
    expect(invoke).toHaveBeenCalledWith("admin-cmt", action, input);
  });

  it("tanpa target tidak memanggil server", async () => {
    expect(await api.fetchAvailablePotonganByKode("")).toEqual([]);
    await api.updateQtyKirimCmtJahitRows({ kirimNo: "CMT-1", items: [] });
    await api.batalKirimCmtJahit({ kirimNo: "CMT-1", ids: [] });
    await api.saveCmtVendor({ nama: "  " });
    expect(invoke).not.toHaveBeenCalled();
  });

  it("meneruskan error dari server", async () => {
    invoke.mockRejectedValueOnce(new Error("gagal"));
    await expect(api.fetchCmtKasbon()).rejects.toThrow("gagal");
  });
});

describe("createKirimCmtJahit", () => {
  const cards = [
    { id: "c1", kode_produk: "D-01", nama_produk: "G", size: "Midi", warna: "HITAM", qty: 2 },
    { id: "c2", kode_produk: "D-01", nama_produk: "G", size: "Midi", warna: "HITAM", qty: "3" },
  ];

  it("cek isian di browser dulu", async () => {
    await expect(
      api.createKirimCmtJahit({ namaVendor: " ", cards: cards as never } as never),
    ).rejects.toThrow("Nama vendor wajib diisi.");
    await expect(
      api.createKirimCmtJahit({ namaVendor: "Sri", cards: [] } as never),
    ).rejects.toThrow("Tambahkan minimal 1 produk.");
    expect(invoke).not.toHaveBeenCalled();
  });

  it("mengirim nomor baru dan kartu yang sudah dikelompokkan", async () => {
    invoke.mockResolvedValueOnce({ kirim_no: "CMT-X" });
    const out = await api.createKirimCmtJahit({
      namaVendor: "Sri",
      tanggalKirim: "2026-12-26",
      cards: cards as never,
    });
    expect(out).toEqual({ kirim_no: "CMT-X" });
    const [fn, action, input] = call();
    expect([fn, action]).toEqual(["admin-cmt", "create-kirim"]);
    expect(input.kirimNo).toMatch(/^CMT-\d{8}-\d{3}$/);
    expect(input.groups).toEqual([
      {
        kode_produk: "D-01",
        nama_produk: "G",
        size: "Midi",
        warna: "HITAM",
        qty: 5,
        cardIds: ["c1", "c2"],
      },
    ]);
  });
});

describe("validasi di browser", () => {
  it("setor tanpa baris", async () => {
    await expect(api.setorKirimCmtJahit({ kirimNo: "C", itemsSetor: [] } as never)).rejects.toThrow(
      "Tidak ada baris untuk disetor.",
    );
  });

  it("setoran full: vendor, kode, dan baris berisi; baris kosong tidak dikirim", async () => {
    const base = { namaVendor: "Sri", kodeProduk: "D-01", tanggalSetor: "2026-12-26" };
    await expect(api.createSetoranFull({ ...base, namaVendor: "" } as never)).rejects.toThrow(
      "Nama vendor",
    );
    await expect(api.createSetoranFull({ ...base, kodeProduk: "" } as never)).rejects.toThrow(
      "Kode produk",
    );
    await expect(
      api.createSetoranFull({ ...base, items: [{ size: "Midi", qty: 0 } as never] }),
    ).rejects.toThrow("minimal 1 baris");
    await api.createSetoranFull({
      ...base,
      items: [{ size: "Midi", qty: 2 } as never, { size: "Gamis", qty: 0 } as never],
    });
    expect(call()[2].items).toEqual([{ size: "Midi", qty: 2 }]);
  });

  it("full kirim butuh bahan berjumlah", async () => {
    await expect(
      api.createCmtFullKirim({
        namaVendor: "Sri",
        bahan: [{ nama_bahan: "C", jumlah: 0 } as never],
      } as never),
    ).rejects.toThrow("minimal 1 bahan");
    await api.createCmtFullKirim({
      namaVendor: "Sri",
      tanggalKirim: "2026-12-26",
      bahan: [{ nama_bahan: "C", jumlah: 2 } as never],
    });
    expect(call()[1]).toBe("create-full-kirim");
  });

  it("kasbon: vendor dan jumlah, tanpa mengirim data user", async () => {
    await expect(api.createCmtKasbon({ namaVendor: "Sri", jumlah: 0 })).rejects.toThrow(
      "lebih dari 0",
    );
    await api.createCmtKasbon({
      namaVendor: "Sri",
      jumlah: 5000,
      user: { email: "x@deera.id" } as never,
    });
    expect(invoke).toHaveBeenCalledWith("admin-cmt", "create-kasbon", {
      namaVendor: "Sri",
      tanggal: undefined,
      jumlah: 5000,
      keterangan: undefined,
    });
  });

  it("dibayar langsung butuh baris dan mengembalikan hasil server", async () => {
    await expect(
      api.tandaiCmtJahitDibayarLangsung({ kirimNo: "C", namaVendor: "S", ids: [] } as never),
    ).rejects.toThrow("Tidak ada baris");
    invoke.mockResolvedValueOnce({ kasbonDipakai: 1000, totalBersih: 9000 });
    await expect(
      api.tandaiCmtJahitDibayarLangsung({
        kirimNo: "C",
        namaVendor: "S",
        ids: ["r1"],
        totalModal: 10000,
        user: {} as never,
      }),
    ).resolves.toEqual({ kasbonDipakai: 1000, totalBersih: 9000 });
    expect(call()[2]).toEqual({ kirimNo: "C", namaVendor: "S", ids: ["r1"], totalModal: 10000 });
  });

  it("edit kiriman butuh no kirim, vendor, dan tanggal", async () => {
    await expect(
      api.updateKirimCmtJahit({ namaVendor: "S", tanggalKirim: "x" } as never),
    ).rejects.toThrow("No kirim");
    await expect(
      api.updateKirimCmtJahit({ kirimNo: "C", tanggalKirim: "x" } as never),
    ).rejects.toThrow("Nama vendor");
    await expect(
      api.updateKirimCmtJahit({ kirimNo: "C", namaVendor: "S" } as never),
    ).rejects.toThrow("Tanggal kirim");
  });
});

describe("fetchCmtVendors", () => {
  it("menggabungkan vendor tersimpan dan nama dari semua tabel", async () => {
    invoke.mockResolvedValueOnce({
      saved: [{ nama: "Sri", lokasi: "Tegal" }],
      rows: [{ nama_vendor: "Ani", harga_upah: 5000, created_at: "2026-12-01" }],
    });
    const vendors = await api.fetchCmtVendors();
    expect(invoke).toHaveBeenCalledWith("admin-cmt", "vendor-sources", undefined);
    expect(vendors.map((v) => v.nama).sort()).toEqual(["Ani", "Sri"]);
  });
});
