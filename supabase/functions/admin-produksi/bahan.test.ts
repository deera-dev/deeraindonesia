import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  bahanItems,
  deleteBahan,
  detectDupes,
  mergeDupes,
  saveBahan,
  toggleLunas,
} from "./bahan.ts";

describe("bahan", () => {
  it("only allows the two bahan tables", async () => {
    const { db } = fakeDb([]);
    await expect(bahanItems(db, { table: "products" })).rejects.toThrow("tidak dikenal");
  });

  it("bulk-inserts with meta and logs a bulk count", async () => {
    const { db, raw, calls } = fakeDb([{}, {}]);
    await saveBahan(db, {
      table: "bahan_pembelian",
      payload: [{ nama_bahan: "C", kode_bahan: "C1" }, { nama_bahan: "D" }],
      meta: { created_by: "x" },
      activeTab: "beli",
    });
    expect(opArgs(calls[0], "insert")[0]![0]).toEqual([
      { nama_bahan: "C", kode_bahan: "C1", created_by: "x" },
      { nama_bahan: "D", created_by: "x" },
    ]);
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "bahan-beli", p_kode: "C1", p_snapshot: { bulk: 2 } }),
    );
  });

  it("updates when editing and logs the before state", async () => {
    const { db, raw, calls } = fakeDb([{}, {}]);
    await saveBahan(db, {
      table: "bahan_pinjam",
      payload: { jumlah: 3 },
      editing: { id: 7, nama_bahan: "C" },
      activeTab: "pinjam",
    });
    expect(opArgs(calls[0], "eq")).toEqual([["id", 7]]);
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({
        p_action: "bahan-pinjam",
        p_nama: "C",
        p_before: { id: 7, nama_bahan: "C" },
      }),
    );
  });

  it("fails when the write fails", async () => {
    const { db } = fakeDb([{ error: { message: "x" } }]);
    await expect(saveBahan(db, { table: "bahan_pinjam", payload: {} })).rejects.toEqual({
      message: "x",
    });
  });

  it("toggles lunas and deletes with history", async () => {
    const { db, raw } = fakeDb([{}, {}, {}]);
    expect(
      await toggleLunas(db, { table: "bahan_pinjam", item: { id: 1, status_bayar: "lunas" } }),
    ).toBe("belum");
    await deleteBahan(db, {
      table: "bahan_pinjam",
      item: { id: 1, nama_bahan: "C" },
      activeTab: "pinjam",
    });
    expect(raw.rpc).toHaveBeenCalledWith(
      "log_history",
      expect.objectContaining({ p_action: "bahan-hapus" }),
    );
  });

  it("groups duplicates by nama, kode, satuan and tanggal", async () => {
    const { db } = fakeDb([
      {
        data: [
          { id: 1, nama_bahan: "Ceruti ", satuan: "M", tanggal: "2026-12-01" },
          { id: 2, nama_bahan: "ceruti", satuan: "m", tanggal: "2026-12-01" },
          { id: 3, nama_bahan: "ceruti", satuan: "m", tanggal: "2026-12-02" },
        ],
      },
    ]);
    const groups = await detectDupes(db, { table: "bahan_pembelian" });
    expect(groups.map((g) => g.map((r) => r.id))).toEqual([[1, 2]]);
  });

  it("merges each group into its lowest id and counts errors", async () => {
    const { db, raw } = fakeDb([{}, { error: { message: "x" } }]);
    const errors = await mergeDupes(db, {
      table: "bahan_pembelian",
      groups: [
        [
          { id: "b", jumlah: 2, total_harga: 20 },
          { id: "a", jumlah: 1, total_harga: 10 },
        ],
        [{ id: "c" }, { id: "d" }],
      ],
    });
    expect(errors).toBe(1);
    expect(raw.rpc).toHaveBeenNthCalledWith(1, "merge_bahan_dupe_group", {
      p_table: "bahan_pembelian",
      p_master_id: "a",
      p_dupe_ids: ["b"],
      p_jumlah: 3,
      p_total_harga: 30,
    });
  });
});
