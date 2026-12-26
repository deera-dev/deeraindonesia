import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  availablePotongan,
  batalKirim,
  createFullKirim,
  createKasbon,
  createKirim,
  createSetoranFull,
  dibayarLangsung,
  gajiFinalizedIds,
  resyncKirimQty,
  saveVendor,
  updateHargaUpah,
  updateKirim,
  updateQtyRows,
  vendorSources,
} from "./cmt.ts";

const user = { email: "budi@deera.id", user_metadata: {} };

describe("kiriman CMT jahit", () => {
  it("skips potongan lookup without a kode", async () => {
    const { db, calls } = fakeDb([]);
    expect(await availablePotongan(db, {})).toEqual([]);
    expect(calls).toEqual([]);
  });

  it("lists free potongan for a kode", async () => {
    const { db, calls } = fakeDb([{ data: [{ id: "c1" }] }]);
    expect(await availablePotongan(db, { kode: "D-01" })).toEqual([{ id: "c1" }]);
    expect(opArgs(calls[0], "is")).toEqual([["cmt_jahit_kirim_id", null]]);
  });

  it("updates harga upah and logs history", async () => {
    const { db, raw, calls } = fakeDb([{}, {}]);
    await updateHargaUpah(db, { kirimNo: "CMT-1", hargaUpah: "9000" });
    expect(opArgs(calls[0], "update")[0]![0]).toMatchObject({ harga_upah: 9000 });
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "cmt-jahit-upah", p_kode: "CMT-1" }),
    );
  });

  it("creates a kiriman from groups", async () => {
    const { db, raw, calls } = fakeDb([{ data: [{ id: "c1", status: "belum_assign" }] }, {}]);
    const groups = [{ kode_produk: "D-01", cardIds: ["c1"] }];
    expect(
      await createKirim(db, {
        kirimNo: "CMT-1",
        namaVendor: " Bu Sri ",
        tanggalKirim: "2026-12-26",
        groups,
      }),
    ).toEqual({ kirim_no: "CMT-1" });
    expect(raw.rpc).toHaveBeenCalledWith(
      "create_kirim_cmt_jahit",
      expect.objectContaining({
        p_nama_vendor: "Bu Sri",
        p_groups: groups,
        p_estimasi_selesai: null,
      }),
    );
    expect(opArgs(calls[0], "in")).toEqual([["id", ["c1"]]]);
  });

  it.each([
    { status: "ready_finishing", cmt_jahit_kirim_id: null },
    { status: "belum_assign", cmt_jahit_kirim_id: "k9" },
  ])("rejects potongan sudah diterima atau sudah dikirim (%o)", async (card) => {
    const { db, raw } = fakeDb([{ data: [{ id: "c1", ...card }] }]);
    await expect(
      createKirim(db, {
        kirimNo: "CMT-1",
        namaVendor: "Bu Sri",
        tanggalKirim: "2026-12-26",
        groups: [{ kode_produk: "D-01", cardIds: ["c1"] }],
      }),
    ).rejects.toThrow("sudah diterima tim jahit sendiri");
    expect(raw.rpc).not.toHaveBeenCalled();
  });

  it("rejects a kiriman without vendor or groups", async () => {
    const { db } = fakeDb([]);
    await expect(createKirim(db, { kirimNo: "CMT-1", groups: [] })).rejects.toThrow("minimal 1");
    await expect(
      createKirim(db, { kirimNo: "CMT-1", groups: [{}], tanggalKirim: "2026-12-26" }),
    ).rejects.toThrow("Nama vendor");
  });

  it("updates qty per row and logs once", async () => {
    const { db, raw, calls } = fakeDb([{}, {}, {}]);
    await updateQtyRows(db, {
      kirimNo: "CMT-1",
      items: [
        { id: "r1", qty: "3" },
        { id: "r2", qty: 4 },
      ],
    });
    expect(opArgs(calls[1], "update")[0]![0]).toMatchObject({ qty: 4 });
    expect(raw.rpc).toHaveBeenCalledTimes(1);
  });

  it("resyncs only dikirim rows whose card total changed", async () => {
    const { db, calls } = fakeDb([
      { data: { id: "k1", qty: 5, status: "dikirim" } },
      { data: [{ qty: 3 }, { qty: "4" }] },
      {},
      { data: { id: "k2", qty: 2, status: "selesai" } },
    ]);
    await resyncKirimQty(db, { kirimIds: ["k1", "k1", "k2"] });
    expect(opArgs(calls[2], "update")[0]![0]).toMatchObject({ qty: 7 });
    expect(calls).toHaveLength(4);
  });

  it("skips batal without ids", async () => {
    const { db, raw } = fakeDb([]);
    await batalKirim(db, { kirimNo: "CMT-1", ids: [] });
    expect(raw.rpc).not.toHaveBeenCalled();
  });

  it("updates kiriman details", async () => {
    const { db, calls } = fakeDb([{}, {}]);
    await updateKirim(db, {
      kirimNo: "CMT-1",
      namaVendor: "Sri",
      tanggalKirim: "2026-12-26",
      catatan: "  ",
    });
    expect(opArgs(calls[0], "update")[0]![0]).toMatchObject({
      catatan: null,
      estimasi_selesai: null,
    });
    await expect(updateKirim(db, { kirimNo: "CMT-1", namaVendor: "Sri" })).rejects.toThrow(
      "Tanggal",
    );
  });
});

describe("dibayarLangsung", () => {
  it("uses kasbon oldest first and records the caller", async () => {
    const { db, calls } = fakeDb(
      [
        {
          data: [
            { id: "a", sisa: 30000, riwayat_potongan: [] },
            { id: "b", sisa: 50000 },
          ],
        },
        {},
        {},
        {},
        {},
      ],
      user,
    );
    expect(
      await dibayarLangsung(db, {
        kirimNo: "CMT-1",
        namaVendor: "Sri",
        ids: ["r1"],
        totalModal: 40000,
      }),
    ).toEqual({ kasbonDipakai: 40000, totalBersih: 0 });
    expect(opArgs(calls[1], "update")[0]![0]).toMatchObject({ sisa: 0, status: "lunas" });
    expect(opArgs(calls[2], "update")[0]![0]).toMatchObject({ sisa: 40000, status: "belum" });
    expect(opArgs(calls[3], "update")[0]![0]).toMatchObject({
      dibayar_langsung_jumlah: 0,
      dibayar_langsung_by: "budi@deera.id",
      dibayar_langsung_by_name: "BUDI",
    });
  });

  it("needs ids", async () => {
    const { db } = fakeDb([]);
    await expect(dibayarLangsung(db, { kirimNo: "C", namaVendor: "S" })).rejects.toThrow(
      "Tidak ada baris",
    );
  });
});

describe("setoran, full kirim, kasbon", () => {
  it("drops empty setoran rows and requires one", async () => {
    const { db, raw } = fakeDb([{ data: { id: "s1" } }]);
    await expect(
      createSetoranFull(db, {
        namaVendor: "Sri",
        kodeProduk: "D-01",
        tanggalSetor: "2026-12-26",
        items: [{ size: "", qty: 2 }],
      }),
    ).rejects.toThrow("minimal 1 baris");
    await createSetoranFull(db, {
      namaVendor: "Sri",
      kodeProduk: "D-01",
      tanggalSetor: "2026-12-26",
      items: [
        { size: "Midi", qty: 2 },
        { size: "Gamis", qty: 0 },
      ],
    });
    expect(raw.rpc).toHaveBeenCalledWith(
      "create_setoran_full",
      expect.objectContaining({ p_items: [{ size: "Midi", qty: 2 }] }),
    );
  });

  it("cleans bahan for a full kiriman", async () => {
    const { db, raw } = fakeDb([{ data: { id: "f1" } }]);
    await createFullKirim(db, {
      namaVendor: "Sri",
      tanggalKirim: "2026-12-26",
      bahan: [
        { nama_bahan: " Ceruti ", kode_bahan: " ", jumlah: "10" },
        { nama_bahan: "X", jumlah: 0 },
      ],
    });
    expect(raw.rpc).toHaveBeenCalledWith(
      "create_cmt_full_kirim",
      expect.objectContaining({
        p_bahan: [{ nama_bahan: "Ceruti", kode_bahan: null, satuan: "yard", jumlah: 10 }],
      }),
    );
  });

  it("creates kasbon with the caller as author", async () => {
    const { db, calls } = fakeDb([{ data: { id: "k1" } }, {}], user);
    expect(
      await createKasbon(db, { namaVendor: "Sri", jumlah: "50000", tanggal: "2026-12-26" }),
    ).toEqual({ id: "k1" });
    expect(opArgs(calls[0], "insert")[0]![0]).toMatchObject({
      sisa: 50000,
      created_by: "budi@deera.id",
      created_by_name: "BUDI",
    });
    await expect(createKasbon(db, { namaVendor: "Sri", jumlah: 0 })).rejects.toThrow(
      "lebih dari 0",
    );
  });

  it("keeps only finalized gaji ids", async () => {
    const { db } = fakeDb([
      {
        data: [
          { id: "g1", gajian_minggu: { status: "final" } },
          { id: "g2", gajian_minggu: null },
        ],
      },
    ]);
    expect(await gajiFinalizedIds(db)).toEqual(["g1"]);
  });
});

describe("vendor", () => {
  it("collects saved vendors and names from every table", async () => {
    const { db } = fakeDb([
      { error: { message: "no table" } },
      { data: [{ nama_vendor: "A", harga_upah: 1 }] },
      { data: null },
      { data: [{ nama_vendor: "B" }] },
      { data: [] },
    ]);
    expect(await vendorSources(db)).toEqual({
      saved: [],
      rows: [{ nama_vendor: "A", harga_upah: 1 }, { nama_vendor: "B" }],
    });
  });

  it("fails when a source table fails", async () => {
    const { db } = fakeDb([{ data: [] }, { error: { message: "x" } }, {}, {}, {}]);
    await expect(vendorSources(db)).rejects.toEqual({ message: "x" });
  });

  it("saves a vendor name only, or with lokasi", async () => {
    const { db, calls } = fakeDb([{}, {}]);
    await saveVendor(db, { nama: "  " });
    expect(calls).toHaveLength(0);
    await saveVendor(db, { nama: " Sri " });
    await saveVendor(db, { nama: "Sri", lokasi: "" });
    expect(opArgs(calls[0], "upsert")[0]).toEqual([
      { nama: "Sri" },
      { onConflict: "nama", ignoreDuplicates: true },
    ]);
    expect(opArgs(calls[1], "upsert")[0]![0]).toMatchObject({ nama: "Sri", lokasi: null });
  });
});
