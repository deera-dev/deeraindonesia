import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import { kolasePilihan, productPhotos } from "./foto.ts";

describe("productPhotos", () => {
  it("reads the photo columns for the given codes", async () => {
    const { db, calls } = fakeDb([{ data: [{ kode: "D-01" }] }]);
    expect(await productPhotos(db, { kodes: ["D-01", ""] })).toEqual([{ kode: "D-01" }]);
    expect(opArgs(calls[0], "select")).toEqual([["kode, nama, image, seri_warna"]]);
    expect(opArgs(calls[0], "in")).toEqual([["kode", ["D-01"]]]);
  });

  it("skips the database for an empty list and refuses a bad list", async () => {
    const { db, calls } = fakeDb([]);
    expect(await productPhotos(db, { kodes: [] })).toEqual([]);
    expect(calls).toHaveLength(0);
    await expect(productPhotos(db, { kodes: "D-01" })).rejects.toThrow("Daftar kode tidak valid.");
  });
});

describe("kolasePilihan", () => {
  it("picks the newest chosen collage per code, thumbnail first", async () => {
    const { db, calls } = fakeDb([
      {
        data: [
          { id: "set-1", product_kode: "D-01" },
          { id: "set-2", product_kode: "D-02" },
        ],
      },
      {
        data: [
          { generation_set_id: "set-1", output_image_url: "a.png", output_thumb_url: "a.jpg" },
          { generation_set_id: "set-1", output_image_url: "old.png", output_thumb_url: "old.jpg" },
          { generation_set_id: "set-2", output_image_url: "b.png", output_thumb_url: null },
        ],
      },
    ]);
    expect(await kolasePilihan(db, { kodes: ["D-01", "D-02", "D-03"] })).toEqual({
      "D-01": "a.jpg",
      "D-02": "b.png",
    });
    expect(opArgs(calls[1], "eq")).toEqual([
      ["image_role", "kolase_pilihan"],
      ["status", "completed"],
    ]);
    expect(opArgs(calls[1], "order")).toEqual([["created_at", { ascending: false }]]);
  });

  it("stops after the first read when no collage set exists", async () => {
    const { db, calls } = fakeDb([{ data: [] }]);
    expect(await kolasePilihan(db, { kodes: ["D-01"] })).toEqual({});
    expect(calls).toHaveLength(1);
  });

  it("passes either database error on", async () => {
    const first = fakeDb([{ error: { message: "boom" } }]);
    await expect(kolasePilihan(first.db, { kodes: ["D-01"] })).rejects.toEqual({ message: "boom" });
    const second = fakeDb([
      { data: [{ id: "set-1", product_kode: "D-01" }] },
      { error: { message: "gagal" } },
    ]);
    await expect(kolasePilihan(second.db, { kodes: ["D-01"] })).rejects.toEqual({
      message: "gagal",
    });
  });
});
