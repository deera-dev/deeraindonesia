import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  bahanOptions,
  deleteTemplate,
  hppConfig,
  hppTemplates,
  saveConfigValue,
  saveTemplates,
  seedTemplateBahan,
} from "./hpp.ts";

describe("hpp reads", () => {
  it("lists templates and turns config rows into a map", async () => {
    const { db } = fakeDb([{ data: null }, { data: [{ key: "kancing", nilai: 500 }] }]);
    expect(await hppTemplates(db)).toEqual([]);
    expect(await hppConfig(db)).toEqual({ kancing: 500 });
  });

  it("labels beli and pinjam bahan", async () => {
    const { db } = fakeDb([
      { data: [{ id: 1, nama_bahan: "Ceruti", kode_bahan: "C1" }] },
      { data: [{ id: 2, nama_bahan: "Kancing", kode_bahan: null }] },
    ]);
    expect(await bahanOptions(db)).toEqual([
      {
        id: 1,
        nama_bahan: "Ceruti",
        kode_bahan: "C1",
        _type: "beli",
        _label: "[Beli] Ceruti (C1)",
      },
      {
        id: 2,
        nama_bahan: "Kancing",
        kode_bahan: null,
        _type: "pinjam",
        _label: "[Pinjam] Kancing",
      },
    ]);
  });
});

describe("saveTemplates", () => {
  it("saves each payload through save_hpp_template", async () => {
    const { db, raw } = fakeDb([{}, {}]);
    expect(
      await saveTemplates(db, { payloads: [{ kode_produk: "A" }, { kode_produk: "B" }] }),
    ).toBe(2);
    expect(raw.rpc).toHaveBeenCalledWith(
      "save_hpp_template",
      expect.objectContaining({ p_kode_produk: "B" }),
    );
  });

  it("stops on the first error and rejects bad input", async () => {
    const { db } = fakeDb([{ error: { message: "gagal" } }]);
    await expect(saveTemplates(db, { payloads: [{ kode_produk: "A" }] })).rejects.toThrow("gagal");
    await expect(saveTemplates(db, {})).rejects.toThrow("tidak valid");
  });
});

describe("deleteTemplate", () => {
  it("deletes and logs history", async () => {
    const { db, raw, calls } = fakeDb([{}, {}]);
    await deleteTemplate(db, { id: "t1", kode_produk: "A", total_hpp: 1000 });
    expect(opArgs(calls[0], "eq")).toEqual([["id", "t1"]]);
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "hpp-hapus", p_kode: "A" }),
    );
  });
});

describe("seedTemplateBahan", () => {
  it("skips without a kode or when a template exists", async () => {
    const empty = fakeDb([]);
    expect(await seedTemplateBahan(empty.db, { kodeProduk: "", bahanList: [{}] })).toEqual({
      seeded: false,
    });
    const exists = fakeDb([{ data: { id: "t1" } }]);
    expect(await seedTemplateBahan(exists.db, { kodeProduk: "A", bahanList: [{}] })).toEqual({
      seeded: false,
    });
  });

  it("inserts a template with the first bahan as motif", async () => {
    const { db, calls } = fakeDb([{ data: null }, {}]);
    await seedTemplateBahan(db, {
      kodeProduk: "A",
      bahanList: [
        { id: 1, _type: "beli", nama_bahan: "Ceruti", satuan: "m", harga_satuan: "20000" },
        { id: 2, _type: "pinjam", nama_bahan: "Kancing", satuan: "pcs" },
      ],
    });
    const row = opArgs(calls[1], "insert")[0]![0] as { bahan_items: Record<string, unknown>[] };
    expect(row.bahan_items.map((b) => b.jenis)).toEqual(["motif", "tambahan"]);
    expect(row.bahan_items[0]).toMatchObject({ harga_satuan: 20000, kode_bahan: "" });
  });
});

describe("saveConfigValue", () => {
  it("needs a numeric value", async () => {
    const { db, raw } = fakeDb([{}]);
    await expect(saveConfigValue(db, { key: "kancing", nilai: "5" })).rejects.toThrow("angka");
    await saveConfigValue(db, { key: "kancing", nilai: 5 });
    expect(raw.rpc).toHaveBeenCalledWith("save_hpp_config_value", { p_key: "kancing", p_nilai: 5 });
  });
});
