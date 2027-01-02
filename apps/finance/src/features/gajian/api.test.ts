import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => {
  const chain = {};
  for (const m of [
    "select",
    "eq",
    "order",
    "update",
    "insert",
    "delete",
    "in",
    "is",
    "gt",
    "single",
    "maybeSingle",
  ]) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  (chain as any).then = (resolve) => resolve({ data: null, error: null });
  return { supabase: { from: vi.fn().mockReturnValue(chain), rpc: vi.fn(), _chain: chain } };
});

vi.mock("../../shared/lib/edgeFunction", () => ({ invokeAction: vi.fn() }));

import { supabase } from "@deera/shared/lib/supabase";
import { invokeAction } from "../../shared/lib/edgeFunction";
import {
  createGajianPeriode,
  deleteCmt,
  deleteFinishing,
  deleteGajianPeriode,
  deleteJahit,
  deleteKreatif,
  deletePotong,
  deleteQC,
  fetchCmt,
  fetchCmtVendorNames,
  fetchFinishing,
  fetchFinishingForRincian,
  fetchFinishingStatus,
  fetchFinishingStock,
  fetchGajianDetail,
  fetchGajianList,
  fetchGajianTotals,
  fetchJahit,
  fetchJahitCardById,
  fetchJahitSetoran,
  fetchKancingHppByKode,
  fetchKaryawanIdsInGajian,
  fetchKreatif,
  fetchPendingCmtSetoran,
  fetchPotong,
  fetchProdukList,
  fetchProduksiTotalByKode,
  fetchQC,
  fetchUnlockPreview,
  fetchUnpaidFinishing,
  fetchUpahJahitByKode,
  fetchUpahJahitHistoryByKode,
  finalizeGajian,
  saveCmt,
  saveFinishing,
  saveGajianRequest,
  saveJahit,
  saveKreatif,
  savePotong,
  saveQC,
  settleFinishingStock,
  syncKancingHppFromFinishing,
  syncPendingCmtIntoGajian,
  unlockGajian,
} from "./api";

beforeEach(() => {
  vi.clearAllMocks();
});

function serverReturns({ data, error }) {
  if (error) vi.mocked(invokeAction).mockRejectedValue(error);
  else vi.mocked(invokeAction).mockResolvedValue(data);
}

function serverFails(error) {
  vi.mocked(invokeAction).mockRejectedValue(error);
}

describe("fetchGajianList", () => {
  it("returns list data", async () => {
    serverReturns({ data: [{ id: "g1" }], error: null });
    const res = await fetchGajianList();
    expect(res).toHaveLength(1);
    expect(vi.mocked(invokeAction).mock.calls[0].slice(0, 2)).toEqual([
      "finance-gajian",
      "list-periode",
    ]);
  });
  it("returns empty array when the server has none", async () => {
    serverReturns({ data: [], error: null });
    expect(await fetchGajianList()).toEqual([]);
  });
});

describe("fetchGajianDetail", () => {
  it("returns single gajian data", async () => {
    serverReturns({ data: { id: "g1" }, error: null });
    const res = await fetchGajianDetail("g1");
    expect(res.id).toBe("g1");
  });
  it("throws on error", async () => {
    serverFails(new Error("not found"));
    await expect(fetchGajianDetail("xxx")).rejects.toThrow();
  });
});

describe("saveGajianRequest", () => {
  it("sends the request to finance-gajian", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ ok: true });
    await saveGajianRequest("g1", {
      pettycash: 10000,
      tambahan: [],
      kasbonDeductions: [],
      totalRequest: 10000,
    });
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-gajian",
      "save-request",
      { gajianId: "g1", pettycash: 10000, tambahan: [], kasbonDeductions: [], totalRequest: 10000 },
      "Tambahan dan kas belum tersimpan.",
    );
    expect(supabase.from).not.toHaveBeenCalled();
  });
});

describe("fetchGajianTotals", () => {
  it("adds the per-team totals from the server into gaji", async () => {
    serverReturns({
      data: { potong: 100000, jahit: 50000, finishing: 0, qa: 25000, kreatif: 0, cmt: 10000 },
      error: null,
    });
    const totals = await fetchGajianTotals("g1");
    expect(vi.mocked(invokeAction).mock.calls[0].slice(1, 3)).toEqual([
      "totals",
      { gajianId: "g1" },
    ]);
    expect(totals).toEqual({
      potong: 100000,
      jahit: 50000,
      finishing: 0,
      qa: 25000,
      kreatif: 0,
      cmt: 10000,
      gaji: 185000,
    });
  });

  it("passes on a load error instead of showing zero", async () => {
    serverFails(new Error("Total gaji belum bisa dihitung."));
    await expect(fetchGajianTotals("g1")).rejects.toThrow("Total gaji belum bisa dihitung.");
  });
});

describe("fetchKaryawanIdsInGajian", () => {
  it("returns the karyawan ids from the server", async () => {
    serverReturns({ data: ["k1", "k2"], error: null });
    expect(await fetchKaryawanIdsInGajian("g1")).toEqual(["k1", "k2"]);
    expect(vi.mocked(invokeAction).mock.calls[0].slice(1, 3)).toEqual([
      "karyawan-ids",
      { gajianId: "g1" },
    ]);
  });
});

const timTests = [
  { fetch: fetchPotong, save: savePotong, del: deletePotong, table: "gaji_potong", team: "potong" },
  { fetch: fetchQC, save: saveQC, del: deleteQC, table: "gaji_qc", team: "qc" },
  {
    fetch: fetchKreatif,
    save: saveKreatif,
    del: deleteKreatif,
    table: "gaji_kreatif",
    team: "kreatif",
  },
  { fetch: fetchCmt, save: saveCmt, del: deleteCmt, table: "gaji_cmt", team: "cmt" },
];

for (const { fetch, save, del, table, team } of timTests) {
  describe(table, () => {
    it("fetch returns the team rows from finance-gajian", async () => {
      serverReturns({ data: [{ id: "r1" }], error: null });
      const res = await fetch("g1");
      expect(res).toHaveLength(1);
      expect(vi.mocked(invokeAction).mock.calls[0].slice(1, 3)).toEqual([
        "team-rows",
        { team, gajianId: "g1" },
      ]);
    });
    it("save new row goes through finance-gajian", async () => {
      vi.mocked(invokeAction).mockResolvedValue({ id: "r9" });
      await save({ payload: { gajian_id: "g1" }, editingId: null });
      expect(invokeAction).toHaveBeenCalledWith(
        "finance-gajian",
        "save-team",
        { team, id: null, payload: { gajian_id: "g1" } },
        expect.any(String),
      );
      expect(supabase.from).not.toHaveBeenCalled();
    });
    it("save edit sends the row id", async () => {
      vi.mocked(invokeAction).mockResolvedValue({ id: "r1" });
      await save({ payload: { gajian_id: "g1" }, editingId: "r1" });
      expect(vi.mocked(invokeAction).mock.calls[0][2]).toEqual({
        team,
        id: "r1",
        payload: { gajian_id: "g1" },
      });
    });
    it("delete goes through finance-gajian", async () => {
      vi.mocked(invokeAction).mockResolvedValue({ ok: true });
      await del("r1");
      expect(invokeAction).toHaveBeenCalledWith(
        "finance-gajian",
        "remove-team",
        { team, id: "r1" },
        expect.any(String),
      );
    });
    it("save passes on the function's error", async () => {
      vi.mocked(invokeAction).mockRejectedValue(
        new Error("Angka harus bulat dan tidak boleh minus."),
      );
      await expect(save({ payload: { gajian_id: "g1" }, editingId: null })).rejects.toThrow(
        "Angka harus bulat dan tidak boleh minus.",
      );
    });
  });
}

describe("fetchJahit", () => {
  it("returns array", async () => {
    serverReturns({ data: [{ id: "r1" }], error: null });
    const res = await fetchJahit("g1");
    expect(res).toHaveLength(1);
    expect(vi.mocked(invokeAction).mock.calls[0][2]).toEqual({ team: "jahit", gajianId: "g1" });
  });
});

describe("fetchJahitCardById", () => {
  it("returns kartu (join produksi_batch) by id", async () => {
    serverReturns({
      data: { id: "c1", kode_produk: "D-01", produksi_batch: { upah_jahit: 27000 } },
      error: null,
    });
    const card = await fetchJahitCardById("c1");
    expect(card).toEqual({ id: "c1", kode_produk: "D-01", produksi_batch: { upah_jahit: 27000 } });
    expect(vi.mocked(invokeAction).mock.calls[0].slice(1, 3)).toEqual(["jahit-card", { id: "c1" }]);
  });

  it("returns null when not found", async () => {
    serverReturns({ data: null, error: null });
    expect(await fetchJahitCardById("missing")).toBeNull();
  });

  it("throws on error", async () => {
    serverReturns({ data: null, error: new Error("boom") });
    await expect(fetchJahitCardById("c1")).rejects.toThrow("boom");
  });
});

describe("fetchJahitSetoran", () => {
  it("meminta setoran penjahit ke server", async () => {
    serverReturns({ data: [{ id: "c1" }], error: null });
    expect(await fetchJahitSetoran("k1")).toEqual([{ id: "c1" }]);
    expect(vi.mocked(invokeAction).mock.calls[0].slice(1, 3)).toEqual([
      "jahit-setoran",
      { karyawanId: "k1" },
    ]);
  });

  it("mengembalikan daftar kosong kalau server tidak mengirim apa-apa", async () => {
    serverReturns({ data: null, error: null });
    expect(await fetchJahitSetoran("k1")).toEqual([]);
  });
});

describe("fetchFinishing (maybeSingle)", () => {
  it("returns null when no record", async () => {
    serverReturns({ data: null, error: null });
    const res = await fetchFinishing("g1");
    expect(res).toBeNull();
  });
});

describe("saveFinishing", () => {
  it("insert path, returns id record baru", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ id: "gf-1" });
    const id = await saveFinishing({ payload: { gajian_id: "g1" }, editingId: null });
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-gajian",
      "save-team",
      { team: "finishing", id: null, payload: { gajian_id: "g1" } },
      "Data gaji finishing belum tersimpan.",
    );
    expect(id).toBe("gf-1");
  });

  it("update path, returns id record yang diedit", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ id: "gf-2" });
    const id = await saveFinishing({ payload: {}, editingId: "gf-2" });
    expect((vi.mocked(invokeAction).mock.calls[0]![2] as any).id).toBe("gf-2");
    expect(id).toBe("gf-2");
  });

  it("falls back to the edited id when the function returns none", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ id: null });
    expect(await saveFinishing({ payload: {}, editingId: "gf-3" })).toBe("gf-3");
  });

  it("throws saat error", async () => {
    vi.mocked(invokeAction).mockRejectedValue(new Error("fail"));
    await expect(saveFinishing({ payload: {}, editingId: null })).rejects.toThrow("fail");
  });
});

describe("deleteFinishing", () => {
  it("goes through finance-gajian", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ ok: true });
    await deleteFinishing("r1");
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-gajian",
      "remove-team",
      { team: "finishing", id: "r1" },
      "Data gaji finishing belum terhapus.",
    );
  });
});

describe("fetchFinishingForRincian", () => {
  it("returns array of finishing rows", async () => {
    serverReturns({
      data: [{ karyawan: { nama: "OM RUDI" }, total_upah: 100000, items: [] }],
      error: null,
    });
    const res = await fetchFinishingForRincian("g1");
    expect(res).toHaveLength(1);
    expect(vi.mocked(invokeAction).mock.calls[0].slice(1, 3)).toEqual([
      "rincian-rows",
      { team: "finishing", gajianId: "g1" },
    ]);
  });
  it("returns empty array when the server has none", async () => {
    serverReturns({ data: [], error: null });
    expect(await fetchFinishingForRincian("g1")).toEqual([]);
  });
});

describe("fetchProdukList", () => {
  it("returns products", async () => {
    serverReturns({ data: [{ kode: "D-01-OSK" }], error: null });
    const res = await fetchProdukList();
    expect(res).toHaveLength(1);
  });
});

describe("fetchCmtVendorNames", () => {
  it("returns trimmed vendor names and drops empty ones", async () => {
    serverReturns({ data: [{ nama: " CMT BUDI " }, { nama: "" }, { nama: null }], error: null });
    expect(await fetchCmtVendorNames()).toEqual(["CMT BUDI"]);
  });
});

describe("fetchUpahJahitByKode", () => {
  it("builds map keyed by kode_produk, keeping first (latest) row per kode", async () => {
    serverReturns({
      data: [
        {
          kode_produk: "D-01-OSK",
          upah_jahit: 27000,
          tanggal_produksi: "2026-07-01",
          created_at: "2026-07-01T10:00:00Z",
        },
        {
          kode_produk: "D-01-OSK",
          upah_jahit: 20000,
          tanggal_produksi: "2026-06-01",
          created_at: "2026-06-01T10:00:00Z",
        },
        {
          kode_produk: "D-02-SFN",
          upah_jahit: 25000,
          tanggal_produksi: "2026-07-02",
          created_at: "2026-07-02T10:00:00Z",
        },
      ],
      error: null,
    });
    const map = await fetchUpahJahitByKode();
    expect(map).toEqual({ "D-01-OSK": 27000, "D-02-SFN": 25000 });
    expect(vi.mocked(invokeAction).mock.calls[0][2]).toEqual({ name: "upah-jahit-batch" });
  });

  it("skips rows without kode_produk and defaults missing upah_jahit to 0", async () => {
    serverReturns({
      data: [
        { kode_produk: null, upah_jahit: 10000 },
        { kode_produk: "D-03-OSK", upah_jahit: null },
      ],
      error: null,
    });
    const map = await fetchUpahJahitByKode();
    expect(map).toEqual({ "D-03-OSK": 0 });
  });

  it("returns empty object when no data", async () => {
    serverReturns({ data: null, error: null });
    expect(await fetchUpahJahitByKode()).toEqual({});
  });

  it("throws on error", async () => {
    serverFails(new Error("db error"));
    await expect(fetchUpahJahitByKode()).rejects.toThrow();
  });
});

describe("fetchUpahJahitHistoryByKode", () => {
  it("builds map keyed by kode dari kartu_items, ambil upah TERBARU per kode (row created_at desc)", async () => {
    serverReturns({
      data: [
        {
          created_at: "2026-08-01T10:00:00Z",
          kartu_items: [
            { kode: "D-01-OSK", upah: 27000 },
            { kode: "D-02-SFN", upah: 25000 },
          ],
        },
        {
          created_at: "2026-07-01T10:00:00Z",
          kartu_items: [{ kode: "D-01-OSK", upah: 20000 }],
        },
      ],
      error: null,
    });
    const map = await fetchUpahJahitHistoryByKode();
    expect(map).toEqual({ "D-01-OSK": 27000, "D-02-SFN": 25000 });
    expect(vi.mocked(invokeAction).mock.calls[0][2]).toEqual({ name: "upah-jahit-history" });
  });

  it("mengabaikan item tanpa kode & upah 0/kosong (tidak menimpa histori valid)", async () => {
    serverReturns({
      data: [
        {
          created_at: "2026-08-01T10:00:00Z",
          kartu_items: [
            { kode: null, upah: 10000 },
            { kode: "D-03-OSK", upah: 0 },
            { kode: "D-03-OSK", upah: "" },
          ],
        },
      ],
      error: null,
    });
    const map = await fetchUpahJahitHistoryByKode();
    expect(map).toEqual({});
  });

  it("kartu_items null/undefined per row tidak error (dianggap kosong)", async () => {
    serverReturns({
      data: [{ created_at: "2026-08-01T10:00:00Z", kartu_items: null }],
      error: null,
    });
    expect(await fetchUpahJahitHistoryByKode()).toEqual({});
  });

  it("returns empty object when no data", async () => {
    serverReturns({ data: null, error: null });
    expect(await fetchUpahJahitHistoryByKode()).toEqual({});
  });

  it("throws on error", async () => {
    serverFails(new Error("db error"));
    await expect(fetchUpahJahitHistoryByKode()).rejects.toThrow();
  });
});

describe("fetchProduksiTotalByKode", () => {
  it("menjumlahkan qty semua size+warna, semua batch, per kode", async () => {
    serverReturns({
      data: [
        {
          kode_produk: "D-01-OSK",
          sizes: [
            {
              size: "Midi",
              warna: [
                { warna: "HITAM", qty: 10 },
                { warna: "PUTIH", qty: 5 },
              ],
            },
          ],
        },
        {
          kode_produk: "D-01-OSK",
          sizes: [{ size: "Gamis", warna: [{ warna: "HITAM", qty: 7 }] }],
        },
        { kode_produk: "D-02-SFN", sizes: [{ size: "Midi", warna: [{ warna: "_", qty: 20 }] }] },
      ],
      error: null,
    });
    const map = await fetchProduksiTotalByKode();
    expect(map).toEqual({ "D-01-OSK": 22, "D-02-SFN": 20 });
    expect(vi.mocked(invokeAction).mock.calls[0][2]).toEqual({ name: "produksi-sizes" });
  });

  it("mengabaikan baris tanpa kode_produk & sizes kosong/null", async () => {
    serverReturns({
      data: [
        { kode_produk: null, sizes: [{ size: "Midi", warna: [{ warna: "_", qty: 10 }] }] },
        { kode_produk: "D-03-OSK", sizes: null },
      ],
      error: null,
    });
    const map = await fetchProduksiTotalByKode();
    expect(map).toEqual({ "D-03-OSK": 0 });
  });

  it("returns {} kalau tidak ada data", async () => {
    serverReturns({ data: null, error: null });
    expect(await fetchProduksiTotalByKode()).toEqual({});
  });

  it("throws on error", async () => {
    serverFails(new Error("db error"));
    await expect(fetchProduksiTotalByKode()).rejects.toThrow();
  });
});

describe("fetchKancingHppByKode", () => {
  it("membangun map kode -> kancing_qty dari hpp_template", async () => {
    serverReturns({
      data: [
        { kode_produk: "D-01-OSK", kancing_qty: 8 },
        { kode_produk: "D-02-SFN", kancing_qty: 0 },
      ],
      error: null,
    });
    const map = await fetchKancingHppByKode();
    expect(map).toEqual({ "D-01-OSK": 8, "D-02-SFN": 0 });
    expect(vi.mocked(invokeAction).mock.calls[0][2]).toEqual({ name: "kancing-hpp" });
  });

  it("kode tanpa Template HPP TIDAK muncul di map (beda dari kancing_qty=0)", async () => {
    serverReturns({ data: [{ kode_produk: "D-01-OSK", kancing_qty: 5 }], error: null });
    const map = await fetchKancingHppByKode();
    expect(map).not.toHaveProperty("D-99-XXX");
    expect(map).toEqual({ "D-01-OSK": 5 });
  });

  it("mengabaikan baris tanpa kode_produk", async () => {
    serverReturns({ data: [{ kode_produk: null, kancing_qty: 5 }], error: null });
    expect(await fetchKancingHppByKode()).toEqual({});
  });

  it("returns {} kalau tidak ada data", async () => {
    serverReturns({ data: null, error: null });
    expect(await fetchKancingHppByKode()).toEqual({});
  });

  it("throws on error", async () => {
    serverFails(new Error("db error"));
    await expect(fetchKancingHppByKode()).rejects.toThrow();
  });
});

describe("syncKancingHppFromFinishing", () => {
  it("sends only items with kode and kancing to finance-gajian", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ updated: ["D-01"] });
    const result = await syncKancingHppFromFinishing([
      { kode_produk: "D-01", kancing_per_pcs: 8, jumlah: 3 },
      { kode_produk: "", kancing_per_pcs: 8 },
      { kode_produk: "D-02", kancing_per_pcs: 0 },
    ]);
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-gajian",
      "sync-kancing-hpp",
      { items: [{ kode_produk: "D-01", kancing_per_pcs: 8 }] },
      "Jumlah kancing di Template HPP belum diperbarui.",
    );
    expect(result).toEqual({ updated: ["D-01"] });
  });

  it("does not call the server when no item qualifies", async () => {
    expect(await syncKancingHppFromFinishing([])).toEqual({ updated: [] });
    expect(await syncKancingHppFromFinishing(undefined)).toEqual({ updated: [] });
    expect(
      await syncKancingHppFromFinishing([{ kode_produk: "D-01", kancing_per_pcs: 0 }]),
    ).toEqual({ updated: [] });
    expect(invokeAction).not.toHaveBeenCalled();
  });

  it("passes on the function's error", async () => {
    vi.mocked(invokeAction).mockRejectedValue(new Error("db down"));
    await expect(
      syncKancingHppFromFinishing([{ kode_produk: "D-01", kancing_per_pcs: 8 }]),
    ).rejects.toThrow("db down");
  });
});

describe("fetchPendingCmtSetoran", () => {
  it("returns the pending CMT setoran from finance-gajian", async () => {
    serverReturns({ data: { jahitRows: [{ id: "j1" }], fullRows: [{ id: "f1" }] }, error: null });
    const result = await fetchPendingCmtSetoran();
    expect(vi.mocked(invokeAction).mock.calls[0].slice(1, 3)).toEqual(["pending-cmt", {}]);
    expect(result).toEqual({ jahitRows: [{ id: "j1" }], fullRows: [{ id: "f1" }] });
  });

  it("throws kalau server gagal", async () => {
    serverFails(new Error("db down"));
    await expect(fetchPendingCmtSetoran()).rejects.toThrow("db down");
  });
});

describe("gajian writes go through atomic RPCs", () => {
  it("createGajianPeriode calls create_gajian_periode and returns the id", async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: "g1", error: null } as never);
    expect(await createGajianPeriode("2026-07-04")).toBe("g1");
    expect(supabase.rpc).toHaveBeenCalledWith("create_gajian_periode", {
      p_tanggal_sabtu: "2026-07-04",
    });
  });

  it("shows the server's own message for a raised exception", async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "Periode dengan tanggal Sabtu ini sudah ada." } as never,
    } as never);
    await expect(createGajianPeriode("2026-07-04")).rejects.toThrow(
      "Periode dengan tanggal Sabtu ini sudah ada.",
    );
  });

  it("passes other errors on unchanged", async () => {
    const err = { code: "42501", message: "permission denied" };
    vi.mocked(supabase.rpc).mockResolvedValue({ data: null, error: err as never } as never);
    await expect(deleteGajianPeriode("g1")).rejects.toBe(err);
  });

  it("deleteGajianPeriode calls delete_gajian_periode", async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: null, error: null } as never);
    await deleteGajianPeriode("g1");
    expect(supabase.rpc).toHaveBeenCalledWith("delete_gajian_periode", { p_gajian_id: "g1" });
  });

  it("fetchUnlockPreview only looks, unlockGajian does it", async () => {
    const preview = { kasbon: [], kas: null, problems: [] };
    vi.mocked(supabase.rpc).mockResolvedValue({ data: preview, error: null } as never);
    expect(await fetchUnlockPreview("g1")).toEqual(preview);
    expect(supabase.rpc).toHaveBeenLastCalledWith("unlock_gajian", {
      p_gajian_id: "g1",
      p_apply: false,
    });
    await unlockGajian("g1");
    expect(supabase.rpc).toHaveBeenLastCalledWith("unlock_gajian", {
      p_gajian_id: "g1",
      p_apply: true,
    });
  });

  it("finalizeGajian sends the request with today's local date", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 4, 3, 0, 0));
    vi.mocked(supabase.rpc).mockResolvedValue({ data: {}, error: null } as never);
    await finalizeGajian("g1", {
      totals: { gaji: 100 } as never,
      pettycash: 5000,
      tambahan: [{ label: "x", jumlah: 1 }],
      kasbonDeductions: [{ kasbon_id: "kb1", jumlah: 10 } as never],
      totalRequest: 105000,
    });
    vi.useRealTimers();
    expect(supabase.rpc).toHaveBeenCalledWith("finalize_gajian", {
      p_gajian_id: "g1",
      p_pettycash: 5000,
      p_tambahan: [{ label: "x", jumlah: 1 }],
      p_kasbon_deductions: [{ kasbon_id: "kb1", jumlah: 10 }],
      p_total_request: 105000,
      p_tanggal: "2026-07-04",
    });
  });

  it("finalizeGajian fills empty values", async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: {}, error: null } as never);
    await finalizeGajian("g1", {
      totals: {},
      pettycash: "",
      tambahan: null,
      kasbonDeductions: null,
    } as never);
    const args = vi.mocked(supabase.rpc).mock.calls[0][1];
    expect(args.p_pettycash).toBe(0);
    expect(args.p_tambahan).toEqual([]);
    expect(args.p_kasbon_deductions).toEqual([]);
    expect(args.p_total_request).toBe(0);
  });

  it("saveJahit calls save_gaji_jahit with the editing id", async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: "j1", error: null } as never);
    const payload = { gajian_id: "g1", kartu_items: [{ jahit_card_id: "c1" }] };
    expect(await saveJahit({ payload, editingId: "j1" })).toBe("j1");
    expect(supabase.rpc).toHaveBeenCalledWith("save_gaji_jahit", {
      p_id: "j1",
      p_payload: payload,
    });
  });

  it("saveJahit sends null id for a new entry", async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: "j2", error: null } as never);
    await saveJahit({ payload: { gajian_id: "g1" } });
    expect(vi.mocked(supabase.rpc).mock.calls[0][1].p_id).toBeNull();
  });

  it("deleteJahit calls delete_gaji_jahit", async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: null, error: null } as never);
    await deleteJahit("j1");
    expect(supabase.rpc).toHaveBeenCalledWith("delete_gaji_jahit", { p_id: "j1" });
  });

  it("syncPendingCmtIntoGajian calls sync_pending_cmt_into_gajian with the group", async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: "cmt1", error: null } as never);
    const group = {
      namaVendor: "CMT A",
      hargaUpah: 10000,
      jahitIds: ["j1"],
      fullIds: [],
      jumlahKirim: 10,
      jumlahTerima: 10,
      totalUpah: 100000,
    };
    expect(await syncPendingCmtIntoGajian({ gajianId: "g1", group })).toBe("cmt1");
    expect(supabase.rpc).toHaveBeenCalledWith("sync_pending_cmt_into_gajian", {
      p_gajian_id: "g1",
      p_group: group,
    });
  });
});

describe("stock that follows finishing", () => {
  const rpcReturns = (data: unknown, error: unknown = null) =>
    vi.mocked(supabase.rpc).mockResolvedValue({ data, error } as never);

  it("reads the numbers of the entry that is open", async () => {
    rpcReturns({ "D-1": { finished: 20 } });
    expect(await fetchFinishingStock(["D-1"], "gf-1")).toEqual({ "D-1": { finished: 20 } });
    expect(supabase.rpc).toHaveBeenCalledWith("get_finishing_stock", {
      p_kodes: ["D-1"],
      p_gajian_finishing_id: "gf-1",
    });
  });

  it("names the file to run when the server does not know it yet", async () => {
    rpcReturns(null, { code: "PGRST202", message: "Could not find the function" });
    await expect(fetchFinishingStock(["D-1"], null)).rejects.toThrow("finishing-stok.sql");
    rpcReturns(null, { code: "500", message: "db down" });
    await expect(fetchFinishingStock(["D-1"], null)).rejects.toMatchObject({ code: "500" });
  });

  it("saves, and passes the server's reason on", async () => {
    rpcReturns({ ditambahkan: 1, dikurangi: 2 });
    const codes = [{ kode: "D-1", stamp: "s", reject: [], later: [], gudang: [] }];
    expect(await settleFinishingStock({ codes, gajianFinishingId: "gf-1" })).toEqual({
      ditambahkan: 1,
      dikurangi: 2,
    });
    expect(supabase.rpc).toHaveBeenCalledWith("settle_finishing_stock", {
      p_gajian_finishing_id: "gf-1",
      p_codes: codes,
    });
    rpcReturns(null, { code: "P0001", message: "D-1: angkanya baru saja berubah." });
    await expect(settleFinishingStock({ codes, gajianFinishingId: null })).rejects.toThrow(
      "D-1: angkanya baru saja berubah.",
    );
  });
});

describe("finishing that is still to pay", () => {
  const day = (n: number) => `2027-01-0${n}`;
  const weeks = [
    { id: "w3", tanggal_sabtu: day(2) },
    { id: "w2", tanggal_sabtu: "2026-12-26" },
    { id: "old", tanggal_sabtu: "2026-08-01" },
  ];
  const batch = (kode: string, tanggal: string, qty: number) => ({
    kode_produk: kode,
    tanggal_produksi: tanggal,
    sizes: [{ warna: [{ qty }] }],
  });
  const batches = [
    batch("D-5", "2026-12-20", 40),
    batch("D-4", "2026-12-10", 30),
    batch("D-3", "2026-11-20", 20),
    batch("D-2", "2026-07-01", 50),
    batch("D-1", "2026-06-01", 50),
  ];
  const finishing = {
    w3: [{ items: [{ kode_produk: "D-4", jumlah: 30 }] }],
    w2: [{ items: [{ kode_produk: "D-5", jumlah: 10 }] }],
  };
  let asked: string[] = [];
  const rejects = (answer: unknown) =>
    vi
      .mocked(supabase.from)
      .mockReturnValueOnce({ select: () => ({ in: async () => answer }) } as never);

  beforeEach(() => {
    vi.mocked(invokeAction).mockImplementation(async (_fn, action, input: any) => {
      if (action === "list-periode") return weeks;
      if (action === "rincian-rows") return finishing[input.gajianId] ?? [];
      if (action === "lookup") return batches;
      if (action === "pending-cmt") return { jahitRows: [{ kode_produk: "D-1" }], fullRows: [] };
      if (action !== "reconciliation-data") throw new Error(action);
      asked = input.kodes;
      const src = (kode: string) => ({ cards: [], cmt: [], stok: [], finished: 7, cut: 40, kode });
      return { byKode: Object.fromEntries(input.kodes.map((k: string) => [k, src(k)])) };
    });
  });

  it("asks only for recent codes with something left, vendor goods and the ones given", async () => {
    const list = await fetchUnpaidFinishing("w3", ["D-9"]);
    expect(asked).toEqual(["D-9", "D-5", "D-3", "D-1"]);
    expect(list.map((s) => s.kode)).toEqual(asked);
    expect(list[0]).toMatchObject({ cut: 40, finished: 7 });
    expect(vi.mocked(invokeAction)).not.toHaveBeenCalledWith(
      expect.anything(),
      "rincian-rows",
      { team: "finishing", gajianId: "old" },
      expect.anything(),
    );
  });

  it("rejected pcs are not waiting for pay", async () => {
    rejects({
      data: [
        { kode: "D-5", qty: 2 },
        { kode: "D-5", qty: 1 },
      ],
      error: null,
    });
    const [s] = await fetchFinishingStatus(["D-5"]);
    expect(s).toMatchObject({ cut: 40, finished: 7, rejected: 3 });
  });

  it("works before the rejects exist on the server", async () => {
    rejects({ data: null, error: { code: "PGRST205" } });
    expect((await fetchFinishingStatus(["D-5"]))[0]).toMatchObject({ rejected: 0 });
    rejects({ data: null, error: { code: "500" } });
    await expect(fetchFinishingStatus(["D-5"])).rejects.toMatchObject({ code: "500" });
  });

  it("gives no number when the server does not say what was finished", async () => {
    vi.mocked(invokeAction).mockResolvedValue({
      byKode: { "D-1": { cards: [], cmt: [], stok: [] } },
    });
    await expect(fetchFinishingStatus(["D-1"])).rejects.toThrow("belum bisa dihitung");
  });
});
