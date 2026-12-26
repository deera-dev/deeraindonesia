import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  bahanDipakai,
  createBatch,
  fallbackProductFields,
  hppTemplate,
  resyncBahan,
  updateBatch,
} from "./record.ts";

describe("helpers", () => {
  it("computes bahan used from qty per baju and total kain", () => {
    expect(bahanDipakai([{ nama_bahan: "Ceruti", satuan: "m", qty_per_baju: 1.234 }], 10)).toEqual([
      { nama_bahan: "Ceruti", kode_bahan: "", satuan: "m", jumlah: 12.34 },
    ]);
    expect(bahanDipakai(null, 10)).toEqual([]);
  });

  it("derives fallback variants and warna from sizes", () => {
    expect(
      fallbackProductFields([
        { size: "Gamis", warna: [{ warna: "HITAM" }, { warna: "_" }] },
        { size: "Lain", warna: [{ warna: "HITAM" }] },
      ]),
    ).toEqual({
      variants: [
        { size: "Gamis", harga: 0, ld: 110, pb: 140 },
        { size: "Lain", harga: 0, ld: 0, pb: 0 },
      ],
      warna: ["HITAM"],
    });
  });
});

describe("hppTemplate", () => {
  it("returns null without a kode", async () => {
    const { db, calls } = fakeDb([]);
    expect(await hppTemplate(db, {})).toBeNull();
    expect(calls).toEqual([]);
  });
});

describe("resyncBahan", () => {
  const batch = {
    id: "b1",
    kode_produk: "A",
    nama_produk: "Gamis",
    total_kain: 10,
    hpp_per_item: 0,
  };

  it("explains when there is no template with bahan", async () => {
    const { db } = fakeDb([{ data: { bahan_items: [] } }]);
    await expect(resyncBahan(db, { batch })).rejects.toThrow("belum punya Template HPP");
  });

  it("updates the batch from the template and logs history", async () => {
    const template = { total_hpp: 50000, bahan_items: [{ nama_bahan: "C", qty_per_baju: 2 }] };
    const { db, raw, calls } = fakeDb([{ data: template }, {}, {}]);
    expect(await resyncBahan(db, { batch })).toEqual([
      { nama_bahan: "C", kode_bahan: "", satuan: undefined, jumlah: 20 },
    ]);
    expect(opArgs(calls[1], "update")[0]![0]).toMatchObject({ hpp_per_item: 50000 });
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "batch-produksi" }),
    );
  });
});

describe("createBatch / updateBatch", () => {
  it("maps the entry to create_produksi_batch", async () => {
    const { db, raw } = fakeDb([{ data: { id: "b1" } }]);
    expect(
      await createBatch(db, {
        kode: "A",
        nama: "Gamis",
        activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
        warnaList: ["HITAM"],
        totalKain: 5,
        template: { total_hpp: 1000, bahan_items: [{ nama_bahan: "C", qty_per_baju: 1 }] },
        upahJahit: "8000",
      }),
    ).toEqual({ id: "b1" });
    expect(raw.rpc).toHaveBeenCalledWith(
      "create_produksi_batch",
      expect.objectContaining({
        p_kode: "A",
        p_variants: [{ size: "Midi", harga: 0, ld: 110, pb: 130 }],
        p_hpp: 1000,
        p_upah_jahit: 8000,
        p_bahan_dipakai: [{ nama_bahan: "C", kode_bahan: "", satuan: undefined, jumlah: 5 }],
        p_tukang_potong_id: null,
      }),
    );
  });

  it("sends every RPC argument, even when the form leaves catatan and batch no empty", async () => {
    const { db, raw } = fakeDb([{ data: { id: "b1" } }, {}]);
    await createBatch(db, { kode: "A", nama: "Gamis", tanggal: "2026-12-26", sizes: [] });
    const created = raw.rpc.mock.calls[0][1];
    expect(Object.values(created)).not.toContain(undefined);
    expect(created).toMatchObject({ p_catatan: null, p_batch_no: null });
    await updateBatch(db, { initial: { id: "b1", kode_produk: "A" }, kode: "A", sizes: [] });
    const updated = raw.rpc.mock.calls[1][1];
    expect(Object.values(updated)).not.toContain(undefined);
    expect(updated).toMatchObject({ p_catatan: null, p_bahan_dipakai: [], p_total_kain: 0 });
  });

  it("passes fallback product fields to update_produksi_batch and surfaces errors", async () => {
    const { db, raw } = fakeDb([{}, { error: { message: "gagal" } }]);
    await updateBatch(db, {
      initial: { id: "b1", kode_produk: "A" },
      kode: "B",
      sizes: [{ size: "Midi", warna: [{ warna: "MERAH" }] }],
    });
    expect(raw.rpc).toHaveBeenCalledWith(
      "update_produksi_batch",
      expect.objectContaining({ p_batch_id: "b1", p_kode: "B", p_fallback_warna: ["MERAH"] }),
    );
    await expect(updateBatch(db, { initial: { id: "b1" }, kode: "B", sizes: [] })).rejects.toThrow(
      "gagal",
    );
  });
});
