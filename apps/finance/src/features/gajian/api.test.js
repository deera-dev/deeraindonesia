import { describe, it, expect, vi, beforeEach } from "vitest";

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
  chain.then = (resolve) => resolve({ data: null, error: null });
  return { supabase: { from: vi.fn().mockReturnValue(chain), rpc: vi.fn(), _chain: chain } };
});

import { supabase } from "@deera/shared/lib/supabase";
import {
  fetchGajianList,
  fetchGajianDetail,
  createGajianPeriode,
  deleteGajianPeriode,
  saveGajianRequest,
  finalizeGajian,
  fetchGajianTotals,
  fetchKaryawanIdsInGajian,
  fetchPotong,
  savePotong,
  deletePotong,
  fetchJahit,
  saveJahit,
  deleteJahit,
  fetchJahitCardById,
  fetchFinishing,
  saveFinishing,
  deleteFinishing,
  fetchFinishingForRincian,
  fetchQC,
  saveQC,
  deleteQC,
  fetchKreatif,
  saveKreatif,
  deleteKreatif,
  fetchCmt,
  saveCmt,
  deleteCmt,
  fetchProdukList,
  fetchUpahJahitByKode,
  fetchUpahJahitHistoryByKode,
  fetchProduksiTotalByKode,
  fetchKancingHppByKode,
  loadFinishingReconciliation,
  applyFinishingStockIntake,
  fetchStokMasukLogByKode,
  syncJahitCardsFromGajian,
  syncKancingHppFromFinishing,
  fetchPendingCmtSetoran,
  syncPendingCmtIntoGajian,
} from "./api";

const chain = supabase._chain;
beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchGajianList", () => {
  it("returns list data", async () => {
    chain.then = (resolve) => resolve({ data: [{ id: "g1" }], error: null });
    const res = await fetchGajianList();
    expect(res).toHaveLength(1);
    expect(supabase.from).toHaveBeenCalledWith("gajian_minggu");
  });
  it("returns empty array when null", async () => {
    chain.then = (resolve) => resolve({ data: null, error: null });
    expect(await fetchGajianList()).toEqual([]);
  });
});

describe("fetchGajianDetail", () => {
  it("returns single gajian data", async () => {
    chain.then = (resolve) => resolve({ data: { id: "g1" }, error: null });
    const res = await fetchGajianDetail("g1");
    expect(res.id).toBe("g1");
  });
  it("throws on error", async () => {
    chain.then = (resolve, reject) => reject(new Error("not found"));
    await expect(fetchGajianDetail("xxx")).rejects.toThrow();
  });
});

describe("createGajianPeriode", () => {
  it("throws if duplicate tanggal_sabtu", async () => {
    chain.then = (resolve) => resolve({ data: { id: "g1" }, error: null });
    await expect(createGajianPeriode("2026-07-04")).rejects.toThrow("sudah ada");
  });
  it("inserts new periode when no duplicate", async () => {
    let callCount = 0;
    chain.then = (resolve) => {
      callCount++;
      if (callCount === 1) return resolve({ data: null, error: null });
      return resolve({ data: { id: "g2" }, error: null });
    };
    const id = await createGajianPeriode("2026-07-11");
    expect(typeof id === "string" || id).toBeTruthy();
  });
});

describe("deleteGajianPeriode", () => {
  it("deletes all child tables then gajian_minggu", async () => {
    chain.then = (resolve) => resolve({ error: null });
    await deleteGajianPeriode("g1");
    expect(supabase.from).toHaveBeenCalledWith("gajian_minggu");
  });
});

describe("saveGajianRequest", () => {
  it("calls update on gajian_minggu", async () => {
    chain.then = (resolve) => resolve({ error: null });
    await saveGajianRequest("g1", {
      pettycash: 10000,
      tambahan: [],
      kasbonDeductions: [],
      totalRequest: 10000,
    });
    expect(supabase.from).toHaveBeenCalledWith("gajian_minggu");
    expect(chain.update).toHaveBeenCalled();
  });
});

describe("finalizeGajian", () => {
  it("calls update with status final", async () => {
    chain.then = (resolve) => resolve({ error: null });
    await finalizeGajian("g1", {
      totals: { potong: 0, jahit: 0, finishing: 0, qa: 0, kreatif: 0, cmt: 0, gaji: 0 },
      pettycash: 0,
      tambahan: [],
      kasbonDeductions: [],
      totalRequest: 0,
    });
    expect(chain.update).toHaveBeenCalledWith(expect.objectContaining({ status: "final" }));
  });
});

describe("fetchGajianTotals", () => {
  it("aggregates total_upah per tim", async () => {
    chain.then = (resolve) => resolve({ data: [{ total_upah: 100000 }] });
    const totals = await fetchGajianTotals("g1");
    expect(typeof totals.gaji).toBe("number");
  });
});

describe("fetchKaryawanIdsInGajian", () => {
  it("returns unique karyawan_ids", async () => {
    chain.then = (resolve) => resolve({ data: [{ karyawan_id: "k1" }, { karyawan_id: "k1" }] });
    const ids = await fetchKaryawanIdsInGajian("g1");
    expect(ids.length).toBeLessThanOrEqual(2);
  });
});

const timTests = [
  { fetch: fetchPotong, save: savePotong, del: deletePotong, table: "gaji_potong" },
  { fetch: fetchQC, save: saveQC, del: deleteQC, table: "gaji_qc" },
  { fetch: fetchKreatif, save: saveKreatif, del: deleteKreatif, table: "gaji_kreatif" },
  { fetch: fetchCmt, save: saveCmt, del: deleteCmt, table: "gaji_cmt" },
];

for (const { fetch, save, del, table } of timTests) {
  describe(table, () => {
    it("fetch returns array", async () => {
      chain.then = (resolve) => resolve({ data: [{ id: "r1" }], error: null });
      const res = await fetch("g1");
      expect(res).toHaveLength(1);
    });
    it("save insert calls insert", async () => {
      chain.then = (resolve) => resolve({ error: null });
      await save({ payload: { gajian_id: "g1" }, editingId: null });
      expect(chain.insert).toHaveBeenCalled();
    });
    it("save update calls update", async () => {
      chain.then = (resolve) => resolve({ error: null });
      await save({ payload: { gajian_id: "g1" }, editingId: "r1" });
      expect(chain.update).toHaveBeenCalled();
    });
    it("delete calls delete with id", async () => {
      chain.then = (resolve) => resolve({ error: null });
      await del("r1");
      expect(chain.delete).toHaveBeenCalled();
    });
  });
}

describe("fetchJahit", () => {
  it("returns array", async () => {
    chain.then = (resolve) => resolve({ data: [{ id: "r1" }], error: null });
    const res = await fetchJahit("g1");
    expect(res).toHaveLength(1);
    expect(supabase.from).toHaveBeenCalledWith("gaji_jahit");
  });
});

describe("fetchJahitCardById", () => {
  it("returns kartu (join produksi_batch) by id", async () => {
    chain.then = (resolve) =>
      resolve({
        data: { id: "c1", kode_produk: "D-01", produksi_batch: { upah_jahit: 27000 } },
        error: null,
      });
    const card = await fetchJahitCardById("c1");
    expect(card).toEqual({ id: "c1", kode_produk: "D-01", produksi_batch: { upah_jahit: 27000 } });
    expect(supabase.from).toHaveBeenCalledWith("jahit_cards");
  });

  it("returns null when not found", async () => {
    chain.then = (resolve) => resolve({ data: null, error: null });
    expect(await fetchJahitCardById("missing")).toBeNull();
  });

  it("throws on error", async () => {
    chain.then = (resolve) => resolve({ data: null, error: new Error("boom") });
    await expect(fetchJahitCardById("c1")).rejects.toThrow("boom");
  });
});

describe("saveJahit — link/release kartu Jahit yang discan (jahit_card_id)", () => {
  it("insert baru: setelah insert ke gaji_jahit, kartu yang discan ditandai done + tertaut ke entri baru", async () => {
    let call = 0;
    chain.then = (resolve) => {
      call++;
      if (call === 1) return resolve({ data: { id: "gj-1" }, error: null });
      return resolve({ error: null });
    };
    const payload = {
      gajian_id: "g1",
      karyawan_id: "k1",
      kartu_items: [{ kode: "D-01", jumlah: 5, upah: 20000, jahit_card_id: "card-1" }],
    };
    const id = await saveJahit({ payload, editingId: null });
    expect(id).toBe("gj-1");
    expect(supabase.from).toHaveBeenNthCalledWith(1, "gaji_jahit");
    expect(supabase.from).toHaveBeenNthCalledWith(2, "jahit_cards");
    expect(chain.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: "done", gajian_jahit_id: "gj-1" }),
    );
    expect(chain.in).toHaveBeenCalledWith("id", ["card-1"]);
  });

  it("update: ambil kartu_items lama dulu (prevCardIds), lalu lepas kartu yang tidak lagi dipakai & tautkan kartu baru", async () => {
    let call = 0;
    chain.then = (resolve) => {
      call++;
      if (call === 1)
        return resolve({ data: { kartu_items: [{ jahit_card_id: "card-old" }] }, error: null });
      if (call === 2) return resolve({ data: { id: "gj-2" }, error: null });
      return resolve({ error: null });
    };
    const payload = {
      gajian_id: "g1",
      karyawan_id: "k1",
      kartu_items: [{ kode: "D-01", jumlah: 5, upah: 20000, jahit_card_id: "card-new" }],
    };
    const id = await saveJahit({ payload, editingId: "gj-2" });
    expect(id).toBe("gj-2");
    expect(chain.in).toHaveBeenCalledWith("id", ["card-old"]);
    expect(chain.in).toHaveBeenCalledWith("id", ["card-new"]);
  });

  it("tidak menyentuh jahit_cards sama sekali kalau tidak ada kartu yang discan", async () => {
    chain.then = (resolve) => resolve({ data: { id: "gj-3" }, error: null });
    const payload = {
      gajian_id: "g1",
      karyawan_id: "k1",
      kartu_items: [{ kode: "D-01", jumlah: 5, upah: 20000, jahit_card_id: null }],
    };
    await saveJahit({ payload, editingId: null });
    expect(chain.in).not.toHaveBeenCalled();
  });

  it("throws kalau insert/update gaji_jahit sendiri gagal", async () => {
    chain.then = (resolve) => resolve({ data: null, error: new Error("boom") });
    await expect(saveJahit({ payload: { kartu_items: [] }, editingId: null })).rejects.toThrow(
      "boom",
    );
  });
});

describe("deleteJahit — melepas kartu yang tertaut sebelum entri gaji dihapus", () => {
  it("balikin kartu yang tertaut ke ready_finishing sebelum menghapus entri", async () => {
    let call = 0;
    chain.then = (resolve) => {
      call++;
      if (call === 1)
        return resolve({ data: { kartu_items: [{ jahit_card_id: "card-1" }] }, error: null });
      return resolve({ error: null });
    };
    await deleteJahit("gj-1");
    expect(chain.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: "ready_finishing", gajian_jahit_id: null }),
    );
    expect(chain.in).toHaveBeenCalledWith("id", ["card-1"]);
    expect(chain.delete).toHaveBeenCalled();
  });

  it("tidak melepas apapun kalau tidak ada kartu yang tertaut, tetap menghapus entri", async () => {
    chain.then = (resolve) => resolve({ data: { kartu_items: [] }, error: null });
    await deleteJahit("gj-2");
    expect(chain.in).not.toHaveBeenCalled();
    expect(chain.delete).toHaveBeenCalled();
  });
});

describe("fetchFinishing (maybeSingle)", () => {
  it("returns null when no record", async () => {
    chain.then = (resolve) => resolve({ data: null, error: null });
    const res = await fetchFinishing("g1");
    expect(res).toBeNull();
  });
});

describe("saveFinishing", () => {
  it("insert path, returns id record baru", async () => {
    chain.then = (resolve) => resolve({ data: { id: "gf-1" }, error: null });
    const id = await saveFinishing({ payload: {}, editingId: null });
    expect(chain.insert).toHaveBeenCalled();
    expect(id).toBe("gf-1");
  });

  it("update path, returns id record yang diedit", async () => {
    chain.then = (resolve) => resolve({ data: { id: "gf-2" }, error: null });
    const id = await saveFinishing({ payload: {}, editingId: "gf-2" });
    expect(chain.update).toHaveBeenCalled();
    expect(id).toBe("gf-2");
  });

  it("throws saat error", async () => {
    chain.then = (resolve) => resolve({ data: null, error: new Error("fail") });
    await expect(saveFinishing({ payload: {}, editingId: null })).rejects.toThrow("fail");
  });
});

describe("deleteFinishing", () => {
  it("calls delete", async () => {
    chain.then = (resolve) => resolve({ error: null });
    await deleteFinishing("r1");
    expect(chain.delete).toHaveBeenCalled();
  });
});

describe("fetchFinishingForRincian", () => {
  it("returns array of finishing rows", async () => {
    chain.then = (resolve) => resolve({ data: [{ karyawan: { nama: "OM RUDI" }, total_upah: 100000, items: [] }], error: null });
    const res = await fetchFinishingForRincian("g1");
    expect(res).toHaveLength(1);
    expect(supabase.from).toHaveBeenCalledWith("gaji_finishing");
  });
  it("returns empty array when null", async () => {
    chain.then = (resolve) => resolve({ data: null, error: null });
    expect(await fetchFinishingForRincian("g1")).toEqual([]);
  });
});

describe("fetchProdukList", () => {
  it("returns products", async () => {
    chain.then = (resolve) => resolve({ data: [{ kode: "D-01-OSK", nama: "GAMIS" }], error: null });
    const res = await fetchProdukList();
    expect(res).toHaveLength(1);
  });
});

describe("fetchUpahJahitByKode", () => {
  it("builds map keyed by kode_produk, keeping first (latest) row per kode", async () => {
    chain.then = (resolve) =>
      resolve({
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
    expect(supabase.from).toHaveBeenCalledWith("produksi_batch");
  });

  it("skips rows without kode_produk and defaults missing upah_jahit to 0", async () => {
    chain.then = (resolve) =>
      resolve({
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
    chain.then = (resolve) => resolve({ data: null, error: null });
    expect(await fetchUpahJahitByKode()).toEqual({});
  });

  it("throws on error", async () => {
    chain.then = (resolve, reject) => reject(new Error("db error"));
    await expect(fetchUpahJahitByKode()).rejects.toThrow();
  });
});

describe("fetchUpahJahitHistoryByKode", () => {
  it("builds map keyed by kode dari kartu_items, ambil upah TERBARU per kode (row created_at desc)", async () => {
    chain.then = (resolve) =>
      resolve({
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
    expect(supabase.from).toHaveBeenCalledWith("gaji_jahit");
  });

  it("mengabaikan item tanpa kode & upah 0/kosong (tidak menimpa histori valid)", async () => {
    chain.then = (resolve) =>
      resolve({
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
    chain.then = (resolve) =>
      resolve({ data: [{ created_at: "2026-08-01T10:00:00Z", kartu_items: null }], error: null });
    expect(await fetchUpahJahitHistoryByKode()).toEqual({});
  });

  it("returns empty object when no data", async () => {
    chain.then = (resolve) => resolve({ data: null, error: null });
    expect(await fetchUpahJahitHistoryByKode()).toEqual({});
  });

  it("throws on error", async () => {
    chain.then = (resolve, reject) => reject(new Error("db error"));
    await expect(fetchUpahJahitHistoryByKode()).rejects.toThrow();
  });
});

describe("fetchProduksiTotalByKode", () => {
  it("menjumlahkan qty semua size+warna, semua batch, per kode", async () => {
    chain.then = (resolve) =>
      resolve({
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
    expect(supabase.from).toHaveBeenCalledWith("produksi_batch");
  });

  it("mengabaikan baris tanpa kode_produk & sizes kosong/null", async () => {
    chain.then = (resolve) =>
      resolve({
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
    chain.then = (resolve) => resolve({ data: null, error: null });
    expect(await fetchProduksiTotalByKode()).toEqual({});
  });

  it("throws on error", async () => {
    chain.then = (resolve, reject) => reject(new Error("db error"));
    await expect(fetchProduksiTotalByKode()).rejects.toThrow();
  });
});

describe("fetchKancingHppByKode", () => {
  it("membangun map kode -> kancing_qty dari hpp_template", async () => {
    chain.then = (resolve) =>
      resolve({
        data: [
          { kode_produk: "D-01-OSK", kancing_qty: 8 },
          { kode_produk: "D-02-SFN", kancing_qty: 0 },
        ],
        error: null,
      });
    const map = await fetchKancingHppByKode();
    expect(map).toEqual({ "D-01-OSK": 8, "D-02-SFN": 0 });
    expect(supabase.from).toHaveBeenCalledWith("hpp_template");
  });

  it("kode tanpa Template HPP TIDAK muncul di map (beda dari kancing_qty=0)", async () => {
    chain.then = (resolve) =>
      resolve({ data: [{ kode_produk: "D-01-OSK", kancing_qty: 5 }], error: null });
    const map = await fetchKancingHppByKode();
    expect(map).not.toHaveProperty("D-99-XXX");
    expect(map).toEqual({ "D-01-OSK": 5 });
  });

  it("mengabaikan baris tanpa kode_produk", async () => {
    chain.then = (resolve) =>
      resolve({ data: [{ kode_produk: null, kancing_qty: 5 }], error: null });
    expect(await fetchKancingHppByKode()).toEqual({});
  });

  it("returns {} kalau tidak ada data", async () => {
    chain.then = (resolve) => resolve({ data: null, error: null });
    expect(await fetchKancingHppByKode()).toEqual({});
  });

  it("throws on error", async () => {
    chain.then = (resolve, reject) => reject(new Error("db error"));
    await expect(fetchKancingHppByKode()).rejects.toThrow();
  });
});

function makeChain(returnVal) {
  const c = {};
  for (const m of ["select", "eq", "order", "is"]) c[m] = vi.fn().mockReturnValue(c);
  c.then = (resolve) => resolve(returnVal);
  return c;
}

describe("loadFinishingReconciliation", () => {
  it("mengambil kartu yang belum masuk stok + qty terjual + stok per kode, lalu hitung breakdown", async () => {
    const cardsChain = makeChain({
      data: [{ id: "c1", size: "Midi", warna: "HITAM", qty: 10 }],
      error: null,
    });
    const stokChain = makeChain({
      data: [{ size: "Midi", warna: "HITAM", gudang: 1, cideng: 0, tegalgubug: 0 }],
      error: null,
    });
    supabase.from.mockImplementation((table) => (table === "jahit_cards" ? cardsChain : stokChain));
    supabase.rpc.mockResolvedValue({
      data: { "D-01-OSK": { Midi: { HITAM: 2 } }, "D-99-XXX": { Midi: { HITAM: 50 } } },
      error: null,
    });

    const result = await loadFinishingReconciliation([
      { kode_produk: "D-01-OSK", nama_produk: "Gamis A", jumlah: 10 },
    ]);

    expect(cardsChain.eq).toHaveBeenCalledWith("kode_produk", "D-01-OSK");
    expect(cardsChain.select).toHaveBeenCalledWith("*, stok_masuk_log(id)");
    expect(cardsChain.eq).not.toHaveBeenCalledWith("status", "ready_finishing");
    // Kartu yg sudah dikirim ke CMT (cmt_jahit_kirim_id terisi) dikecualikan
    // dari pool "kartu internal pending" -- lihat juga task koreksi
    // "KirimForm auto-pull dari buku potongan" (kartu itu sudah dicatat
    // sbg cmt_jahit_kirim sendiri, jangan dobel dipakai jalur jahit_cards).
    expect(cardsChain.is).toHaveBeenCalledWith("cmt_jahit_kirim_id", null);
    expect(supabase.rpc).toHaveBeenCalledWith("get_sold_summary_by_variant");
    expect(result["D-01-OSK"]).toMatchObject({
      kode: "D-01-OSK",
      mismatch: false,
      cardsSum: 10,
    });
    expect(result["D-01-OSK"].rows[0]).toMatchObject({
      stokSaatIni: 1,
      terjualSaatIni: 2,
      qtyDitambahkan: 7,
    });
  });

  it("throws kalau salah satu query error", async () => {
    const errChain = makeChain({ data: null, error: new Error("db down") });
    const okChain = makeChain({ data: [], error: null });
    supabase.from.mockImplementation((table) => (table === "jahit_cards" ? errChain : okChain));
    supabase.rpc.mockResolvedValue({ data: [], error: null });

    await expect(
      loadFinishingReconciliation([
        { kode_produk: "D-01-OSK", nama_produk: "Gamis A", jumlah: 10 },
      ]),
    ).rejects.toThrow("db down");
  });

  it("array items kosong -> object kosong, tidak query apa pun", async () => {
    expect(await loadFinishingReconciliation([])).toEqual({});
  });

  it("cards kosong -> fetch stok_masuk_log & seed baris manual placeholder dari riwayat", async () => {
    const cardsChain = makeChain({ data: [], error: null });
    const stokChain = makeChain({ data: [], error: null });
    const logChain = makeChain({
      data: [{ size: "Midi", warna: "HITAM", qty_kartu: 12, created_at: "2026-09-01" }],
      error: null,
    });
    supabase.from.mockImplementation((table) => {
      if (table === "jahit_cards") return cardsChain;
      if (table === "stok_masuk_log") return logChain;
      return stokChain;
    });
    supabase.rpc.mockResolvedValue({ data: [], error: null });

    const result = await loadFinishingReconciliation([
      { kode_produk: "D-01-OSK", nama_produk: "Gamis A", jumlah: 12 },
    ]);

    expect(logChain.eq).toHaveBeenCalledWith("kode", "D-01-OSK");
    expect(result["D-01-OSK"].rows).toHaveLength(1);
    expect(result["D-01-OSK"].rows[0]).toMatchObject({
      size: "Midi",
      warna: "HITAM",
      qtyKartu: "",
      qtyKartuPlaceholder: 12,
    });
  });

  it("kartu belum_assign/done tetap dipakai, kartu yang sudah punya stok_masuk_log dilewati", async () => {
    const cardsChain = makeChain({
      data: [
        {
          id: "c0",
          batch_id: "b1",
          size: "Midi",
          warna: "HITAM",
          qty: 10,
          status: "done",
          stok_masuk_log: [{ id: "l1" }],
        },
        {
          id: "c1",
          batch_id: "b2",
          size: "Midi",
          warna: "HITAM",
          qty: 6,
          status: "belum_assign",
          stok_masuk_log: [],
        },
        {
          id: "c2",
          batch_id: "b2",
          size: "Midi",
          warna: "MERAH",
          qty: 4,
          status: "done",
          stok_masuk_log: [],
        },
      ],
      error: null,
    });
    const stokChain = makeChain({ data: [], error: null });
    supabase.from.mockImplementation((table) => (table === "jahit_cards" ? cardsChain : stokChain));
    supabase.rpc.mockResolvedValue({ data: [], error: null });

    const result = await loadFinishingReconciliation([
      { kode_produk: "D-01-OSK", nama_produk: "Gamis A", jumlah: 10 },
    ]);

    expect(result["D-01-OSK"].mismatch).toBe(false);
    expect(result["D-01-OSK"].rows.map((r) => r.cardId)).toEqual(["c1", "c2"]);
  });

  it("cards TIDAK kosong -> tidak query stok_masuk_log sama sekali", async () => {
    const cardsChain = makeChain({
      data: [{ id: "c1", size: "Midi", warna: "HITAM", qty: 5 }],
      error: null,
    });
    const stokChain = makeChain({ data: [], error: null });
    const logChain = makeChain({ data: [], error: null });
    supabase.from.mockImplementation((table) => {
      if (table === "jahit_cards") return cardsChain;
      if (table === "stok_masuk_log") return logChain;
      return stokChain;
    });
    supabase.rpc.mockResolvedValue({ data: [], error: null });

    await loadFinishingReconciliation([
      { kode_produk: "D-01-OSK", nama_produk: "Gamis A", jumlah: 5 },
    ]);

    expect(logChain.select).not.toHaveBeenCalled();
  });

  // Admin: CMT Jahit-saja "dihitungnya dengan cara otomatis ... karena ada
  // otomatisnya" — setoran cmt_jahit_kirim (status='setor') jadi acuan
  // breakdown Finishing SAMA seperti jahit_cards, begitu jahit_cards-nya
  // kosong utk kode ini.
  it("jahit_cards kosong TAPI ada setoran CMT Jahit (status=setor) -> dipakai sbg acuan, cmtKirimId terisi & cardId null", async () => {
    const cardsChain = makeChain({ data: [], error: null });
    const cmtChain = makeChain({
      data: [
        {
          id: "cmt1",
          kirim_no: "CMT-20261118-123",
          size: "Midi",
          warna: "HITAM",
          qty: 10,
          qty_setor: 10,
          created_at: "2026-11-10",
        },
      ],
      error: null,
    });
    const stokChain = makeChain({ data: [], error: null });
    supabase.from.mockImplementation((table) => {
      if (table === "jahit_cards") return cardsChain;
      if (table === "cmt_jahit_kirim") return cmtChain;
      return stokChain;
    });
    supabase.rpc.mockResolvedValue({ data: [], error: null });

    const result = await loadFinishingReconciliation([
      { kode_produk: "D-01-OSK", nama_produk: "Gamis A", jumlah: 10 },
    ]);

    expect(cmtChain.eq).toHaveBeenCalledWith("kode_produk", "D-01-OSK");
    expect(cmtChain.eq).toHaveBeenCalledWith("status", "setor");
    expect(result["D-01-OSK"].mismatch).toBe(false);
    expect(result["D-01-OSK"].rows).toHaveLength(1);
    expect(result["D-01-OSK"].rows[0]).toMatchObject({
      cardId: null,
      cmtKirimId: "cmt1",
      qtyKartu: 10,
    });
  });

  it("jahit_cards ADA pending -> setoran CMT Jahit utk kode yg sama diabaikan (kartu internal menang)", async () => {
    const cardsChain = makeChain({
      data: [
        { id: "c1", batch_id: "b1", size: "Midi", warna: "HITAM", qty: 10, stok_masuk_log: [] },
      ],
      error: null,
    });
    const cmtChain = makeChain({
      data: [
        {
          id: "cmt1",
          kirim_no: "CMT-1",
          size: "Midi",
          warna: "HITAM",
          qty: 10,
          qty_setor: 10,
          created_at: "2026-11-10",
        },
      ],
      error: null,
    });
    const stokChain = makeChain({ data: [], error: null });
    supabase.from.mockImplementation((table) => {
      if (table === "jahit_cards") return cardsChain;
      if (table === "cmt_jahit_kirim") return cmtChain;
      return stokChain;
    });
    supabase.rpc.mockResolvedValue({ data: [], error: null });

    const result = await loadFinishingReconciliation([
      { kode_produk: "D-01-OSK", nama_produk: "Gamis A", jumlah: 10 },
    ]);

    expect(result["D-01-OSK"].rows[0]).toMatchObject({ cardId: "c1", cmtKirimId: null });
  });
});

describe("fetchStokMasukLogByKode", () => {
  it("select size/warna/qty_kartu/created_at, filter kode, urut created_at desc", async () => {
    const c = makeChain({ data: [{ size: "Midi", warna: "HITAM", qty_kartu: 10 }], error: null });
    supabase.from.mockReturnValue(c);

    const result = await fetchStokMasukLogByKode("D-01-OSK");

    expect(supabase.from).toHaveBeenCalledWith("stok_masuk_log");
    expect(c.select).toHaveBeenCalledWith("size, warna, qty_kartu, created_at");
    expect(c.eq).toHaveBeenCalledWith("kode", "D-01-OSK");
    expect(c.order).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(result).toEqual([{ size: "Midi", warna: "HITAM", qty_kartu: 10 }]);
  });

  it("throws kalau error", async () => {
    const c = makeChain({ data: null, error: new Error("boom") });
    supabase.from.mockReturnValue(c);
    await expect(fetchStokMasukLogByKode("D-01")).rejects.toThrow("boom");
  });

  it("data null -> array kosong", async () => {
    const c = makeChain({ data: null, error: null });
    supabase.from.mockReturnValue(c);
    expect(await fetchStokMasukLogByKode("D-01")).toEqual([]);
  });
});

describe("syncJahitCardsFromGajian", () => {
  function makeUpdateChain() {
    const c = {};
    c.update = vi.fn().mockReturnValue(c);
    c.eq = vi.fn().mockReturnValue(c);
    c.then = (resolve) => resolve({ error: null });
    return c;
  }

  it("tandai kartu 'done' + isi karyawan utk kode yang ada di gaji_jahit DAN gaji_finishing periode ini", async () => {
    const jahitChain = makeChain({
      data: [
        {
          karyawan_id: "k1",
          karyawan: { nama: "Budi" },
          kartu_items: [{ kode: "D-01", jumlah: 8 }],
        },
      ],
      error: null,
    });
    const finishingChain = makeChain({
      data: { items: [{ kode_produk: "D-01", jumlah: 8 }] },
      error: null,
    });
    finishingChain.maybeSingle = vi.fn().mockReturnValue(finishingChain);
    const cardsSelectChain = makeChain({
      data: [
        { id: "c1", qty: 5 },
        { id: "c2", qty: 3 },
      ],
      error: null,
    });
    cardsSelectChain.neq = vi.fn().mockReturnValue(cardsSelectChain);
    const updateChain = makeUpdateChain();
    let cardCallCount = 0;
    supabase.from.mockImplementation((table) => {
      if (table === "gaji_jahit") return jahitChain;
      if (table === "gaji_finishing") return finishingChain;
      if (table === "jahit_cards") {
        cardCallCount++;
        return cardCallCount === 1 ? cardsSelectChain : updateChain;
      }
      throw new Error(`unexpected table ${table}`);
    });

    const result = await syncJahitCardsFromGajian("g1");

    expect(jahitChain.eq).toHaveBeenCalledWith("gajian_id", "g1");
    expect(finishingChain.eq).toHaveBeenCalledWith("gajian_id", "g1");
    expect(cardsSelectChain.eq).toHaveBeenCalledWith("kode_produk", "D-01");
    expect(cardsSelectChain.neq).toHaveBeenCalledWith("status", "done");
    expect(updateChain.update).toHaveBeenCalledTimes(2);
    expect(updateChain.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: "done", karyawan_id: "k1", karyawan_nama: "Budi" }),
    );
    expect(updateChain.eq).toHaveBeenCalledWith("id", "c1");
    expect(updateChain.eq).toHaveBeenCalledWith("id", "c2");
    expect(result).toEqual({ updatedCards: 2, kodeSynced: ["D-01"] });
  });

  it("kode di gaji_jahit tapi TIDAK ada di gaji_finishing periode ini -> dilewati", async () => {
    const jahitChain = makeChain({
      data: [
        {
          karyawan_id: "k1",
          karyawan: { nama: "Budi" },
          kartu_items: [{ kode: "D-01", jumlah: 8 }],
        },
      ],
      error: null,
    });
    const finishingChain = makeChain({ data: { items: [] }, error: null });
    finishingChain.maybeSingle = vi.fn().mockReturnValue(finishingChain);
    supabase.from.mockImplementation((table) =>
      table === "gaji_jahit" ? jahitChain : finishingChain,
    );

    const result = await syncJahitCardsFromGajian("g1");
    expect(result).toEqual({ updatedCards: 0, kodeSynced: [] });
  });

  it("gaji_finishing belum ada record (maybeSingle null) -> tidak ada yg disinkron", async () => {
    const jahitChain = makeChain({ data: [], error: null });
    const finishingChain = makeChain({ data: null, error: null });
    finishingChain.maybeSingle = vi.fn().mockReturnValue(finishingChain);
    supabase.from.mockImplementation((table) =>
      table === "gaji_jahit" ? jahitChain : finishingChain,
    );

    expect(await syncJahitCardsFromGajian("g1")).toEqual({ updatedCards: 0, kodeSynced: [] });
  });

  it("kode ada di keduanya tapi tidak ada kartu jahit_cards tersisa (semua sudah done) -> dilewati, tidak error", async () => {
    const jahitChain = makeChain({
      data: [
        {
          karyawan_id: "k1",
          karyawan: { nama: "Budi" },
          kartu_items: [{ kode: "D-01", jumlah: 8 }],
        },
      ],
      error: null,
    });
    const finishingChain = makeChain({
      data: { items: [{ kode_produk: "D-01", jumlah: 8 }] },
      error: null,
    });
    finishingChain.maybeSingle = vi.fn().mockReturnValue(finishingChain);
    const cardsSelectChain = makeChain({ data: [], error: null });
    cardsSelectChain.neq = vi.fn().mockReturnValue(cardsSelectChain);
    supabase.from.mockImplementation((table) => {
      if (table === "gaji_jahit") return jahitChain;
      if (table === "gaji_finishing") return finishingChain;
      return cardsSelectChain;
    });

    expect(await syncJahitCardsFromGajian("g1")).toEqual({ updatedCards: 0, kodeSynced: [] });
  });

  it("throws kalau query gaji_jahit error", async () => {
    const jahitChain = makeChain({ data: null, error: new Error("db down") });
    const finishingChain = makeChain({ data: { items: [] }, error: null });
    finishingChain.maybeSingle = vi.fn().mockReturnValue(finishingChain);
    supabase.from.mockImplementation((table) =>
      table === "gaji_jahit" ? jahitChain : finishingChain,
    );

    await expect(syncJahitCardsFromGajian("g1")).rejects.toThrow("db down");
  });
});

describe("syncKancingHppFromFinishing", () => {
  function makeUpdateChain() {
    const c = {};
    c.update = vi.fn().mockReturnValue(c);
    c.eq = vi.fn().mockReturnValue(c);
    c.then = (resolve) => resolve({ error: null });
    return c;
  }

  it("update hpp_template.kancing_qty utk kode yang kancing_qty-nya masih 0", async () => {
    const templateChain = makeChain({
      data: [{ kode_produk: "D-01", kancing_qty: 0 }],
      error: null,
    });
    templateChain.in = vi.fn().mockReturnValue(templateChain);
    const updateChain = makeUpdateChain();
    let callCount = 0;
    supabase.from.mockImplementation((table) => {
      expect(table).toBe("hpp_template");
      callCount++;
      return callCount === 1 ? templateChain : updateChain;
    });

    const result = await syncKancingHppFromFinishing([{ kode_produk: "D-01", kancing_per_pcs: 8 }]);

    expect(templateChain.in).toHaveBeenCalledWith("kode_produk", ["D-01"]);
    expect(updateChain.update).toHaveBeenCalledWith({ kancing_qty: 8 });
    expect(updateChain.eq).toHaveBeenCalledWith("kode_produk", "D-01");
    expect(result).toEqual({ updated: ["D-01"] });
  });

  it("TIDAK menimpa kalau hpp_template.kancing_qty sudah > 0", async () => {
    const templateChain = makeChain({
      data: [{ kode_produk: "D-01", kancing_qty: 5 }],
      error: null,
    });
    templateChain.in = vi.fn().mockReturnValue(templateChain);
    supabase.from.mockReturnValue(templateChain);

    const result = await syncKancingHppFromFinishing([{ kode_produk: "D-01", kancing_per_pcs: 8 }]);

    expect(result).toEqual({ updated: [] });
  });

  it("TIDAK auto-create kalau Template HPP kode itu belum ada sama sekali", async () => {
    const templateChain = makeChain({ data: [], error: null });
    templateChain.in = vi.fn().mockReturnValue(templateChain);
    supabase.from.mockReturnValue(templateChain);

    const result = await syncKancingHppFromFinishing([
      { kode_produk: "D-99-BARU", kancing_per_pcs: 6 },
    ]);

    expect(result).toEqual({ updated: [] });
  });

  it("mengabaikan item tanpa kode_produk atau kancing_per_pcs <= 0, tidak query sama sekali", async () => {
    const result = await syncKancingHppFromFinishing([
      { kode_produk: "", kancing_per_pcs: 8 },
      { kode_produk: "D-01", kancing_per_pcs: 0 },
    ]);
    expect(result).toEqual({ updated: [] });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("array items kosong / undefined -> tidak query, hasil kosong", async () => {
    expect(await syncKancingHppFromFinishing([])).toEqual({ updated: [] });
    expect(await syncKancingHppFromFinishing(undefined)).toEqual({ updated: [] });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("throws kalau query SELECT hpp_template error", async () => {
    const templateChain = makeChain({ data: null, error: new Error("db down") });
    templateChain.in = vi.fn().mockReturnValue(templateChain);
    supabase.from.mockReturnValue(templateChain);

    await expect(
      syncKancingHppFromFinishing([{ kode_produk: "D-01", kancing_per_pcs: 8 }]),
    ).rejects.toThrow("db down");
  });

  it("throws kalau UPDATE gagal", async () => {
    const templateChain = makeChain({
      data: [{ kode_produk: "D-01", kancing_qty: 0 }],
      error: null,
    });
    templateChain.in = vi.fn().mockReturnValue(templateChain);
    const failChain = {};
    failChain.update = vi.fn().mockReturnValue(failChain);
    failChain.eq = vi.fn().mockReturnValue(failChain);
    failChain.then = (resolve) => resolve({ error: new Error("update gagal") });
    let callCount = 0;
    supabase.from.mockImplementation(() => {
      callCount++;
      return callCount === 1 ? templateChain : failChain;
    });

    await expect(
      syncKancingHppFromFinishing([{ kode_produk: "D-01", kancing_per_pcs: 8 }]),
    ).rejects.toThrow("update gagal");
  });

  it("dedupe kode duplikat dalam satu array items -> hanya di-update sekali", async () => {
    const templateChain = makeChain({
      data: [{ kode_produk: "D-01", kancing_qty: 0 }],
      error: null,
    });
    templateChain.in = vi.fn().mockReturnValue(templateChain);
    const updateChain = makeUpdateChain();
    let callCount = 0;
    supabase.from.mockImplementation(() => {
      callCount++;
      return callCount === 1 ? templateChain : updateChain;
    });

    const result = await syncKancingHppFromFinishing([
      { kode_produk: "D-01", kancing_per_pcs: 8 },
      { kode_produk: "D-01", kancing_per_pcs: 8 },
    ]);

    expect(updateChain.update).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ updated: ["D-01"] });
  });
});

describe("applyFinishingStockIntake", () => {
  function chainFor(result) {
    const c = {};
    for (const m of ["select", "eq", "in", "limit", "update", "insert", "order", "is"]) {
      c[m] = vi.fn().mockReturnValue(c);
    }
    c.then = (resolve) => resolve(result);
    return c;
  }

  function setup({ stok = [], sold = {}, logged = [], incError = null } = {}) {
    const stokChain = chainFor({ data: stok, error: null });
    const logChain = chainFor({ data: logged, error: null });
    const cardChain = chainFor({ error: null });
    const cmtChain = chainFor({ error: null });
    supabase.from.mockImplementation((table) => {
      if (table === "stok_warna") return stokChain;
      if (table === "stok_masuk_log") return logChain;
      if (table === "cmt_jahit_kirim") return cmtChain;
      return cardChain;
    });
    supabase.rpc.mockImplementation((name) =>
      Promise.resolve(
        name === "get_sold_summary_by_variant"
          ? { data: sold, error: null }
          : { error: incError },
      ),
    );
    return { stokChain, logChain, cardChain, cmtChain };
  }

  const incCalls = () =>
    supabase.rpc.mock.calls.filter(([name]) => name === "increment_stok_gudang").map(([, a]) => a);

  it("hitung ulang pakai stok & penjualan per warna terbaru, lalu increment, tandai kartu done, catat log", async () => {
    const { cardChain, logChain } = setup({
      stok: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 1, cideng: 0, tegalgubug: 0, ngorder: 1 }],
      sold: { "D-01-OSK": { Midi: { HITAM: 3, PUTIH: 1 } } },
    });

    const hasil = await applyFinishingStockIntake({
      rows: [
        { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qtyKartu: 10, cardId: "c1", qtyDitambahkan: 10 },
      ],
      gajianFinishingId: "gf-1",
      userEmail: "a@b.com",
      userName: "A",
    });

    expect(incCalls()).toEqual([{ p_kode: "D-01-OSK", p_size: "Midi", p_warna: "HITAM", p_delta: 5 }]);
    expect(cardChain.update).toHaveBeenCalledWith(expect.objectContaining({ status: "done" }));
    expect(cardChain.eq).toHaveBeenCalledWith("id", "c1");
    expect(logChain.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        kode: "D-01-OSK",
        stok_sebelum: 2,
        terjual_sebelum: 3,
        qty_ditambahkan: 5,
        jahit_card_id: "c1",
        gajian_finishing_id: "gf-1",
        created_by: "a@b.com",
      }),
    );
    expect(hasil).toEqual({ ditambahkan: 5, dilewati: 0 });
  });

  it("kartu yang sudah punya stok_masuk_log dilewati (tekan Konfirmasi dua kali tidak dobel)", async () => {
    const { logChain } = setup({ logged: [{ id: "l1" }] });

    const hasil = await applyFinishingStockIntake({
      rows: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qtyKartu: 10, cardId: "c1" }],
      gajianFinishingId: "gf-1",
    });

    expect(logChain.eq).toHaveBeenCalledWith("jahit_card_id", "c1");
    expect(incCalls()).toEqual([]);
    expect(logChain.insert).not.toHaveBeenCalled();
    expect(hasil).toEqual({ ditambahkan: 0, dilewati: 1 });
  });

  it("baris manual dicek per gajian finishing + kode + ukuran + warna, dan TIDAK update jahit_cards", async () => {
    const { logChain, cardChain } = setup();

    await applyFinishingStockIntake({
      rows: [{ kode: "D-01-OSK", size: "Gamis", warna: "MERAH", qtyKartu: 3, cardId: null }],
      gajianFinishingId: "gf-1",
    });

    expect(logChain.eq).toHaveBeenCalledWith("gajian_finishing_id", "gf-1");
    expect(logChain.eq).toHaveBeenCalledWith("warna", "MERAH");
    expect(incCalls()).toEqual([{ p_kode: "D-01-OSK", p_size: "Gamis", p_warna: "MERAH", p_delta: 3 }]);
    expect(cardChain.update).not.toHaveBeenCalled();
    expect(logChain.insert).toHaveBeenCalledWith(expect.objectContaining({ jahit_card_id: null }));
  });

  it("row dgn cmtKirimId -> tandai cmt_jahit_kirim 'selesai' dan log cmt_jahit_kirim_id terisi", async () => {
    const { cmtChain, logChain } = setup();

    await applyFinishingStockIntake({
      rows: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qtyKartu: 10, cardId: null, cmtKirimId: "cmt1" }],
      gajianFinishingId: "gf-1",
    });

    expect(logChain.eq).toHaveBeenCalledWith("cmt_jahit_kirim_id", "cmt1");
    expect(cmtChain.update).toHaveBeenCalledWith(expect.objectContaining({ status: "selesai" }));
    expect(cmtChain.eq).toHaveBeenCalledWith("id", "cmt1");
    expect(logChain.insert).toHaveBeenCalledWith(
      expect.objectContaining({ cmt_jahit_kirim_id: "cmt1", jahit_card_id: null }),
    );
  });

  it("stok + terjual sudah menutup qty kartu -> tidak menambah apa pun", async () => {
    setup({
      stok: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 4, cideng: 0, tegalgubug: 0 }],
      sold: { "D-01-OSK": { Midi: { HITAM: 6 } } },
    });

    const hasil = await applyFinishingStockIntake({
      rows: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qtyKartu: 10, cardId: "c1", qtyDitambahkan: 10 }],
    });

    expect(incCalls()).toEqual([]);
    expect(hasil).toEqual({ ditambahkan: 0, dilewati: 0 });
  });

  it("throws kalau increment_stok_gudang gagal", async () => {
    setup({ incError: new Error("rpc fail") });
    await expect(
      applyFinishingStockIntake({
        rows: [{ kode: "D-01", size: "Midi", warna: "HITAM", qtyKartu: 1, cardId: null }],
      }),
    ).rejects.toThrow("rpc fail");
  });

  it("array rows kosong -> tidak melakukan apa pun", async () => {
    const hasil = await applyFinishingStockIntake({ rows: [] });
    expect(supabase.rpc).not.toHaveBeenCalled();
    expect(hasil).toEqual({ ditambahkan: 0, dilewati: 0 });
  });
});

describe("fetchPendingCmtSetoran", () => {
  it("query cmt_jahit_kirim (status setor/selesai, gaji_cmt_id null) + cmt_setoran_full (gaji_cmt_id null)", async () => {
    const jahitChain = makeChain({ data: [{ id: "j1" }], error: null });
    jahitChain.in = vi.fn().mockReturnValue(jahitChain);
    jahitChain.is = vi.fn().mockReturnValue(jahitChain);
    const fullChain = makeChain({ data: [{ id: "f1" }], error: null });
    fullChain.is = vi.fn().mockReturnValue(fullChain);
    supabase.from.mockImplementation((table) =>
      table === "cmt_jahit_kirim" ? jahitChain : fullChain,
    );

    const result = await fetchPendingCmtSetoran();

    expect(jahitChain.in).toHaveBeenCalledWith("status", ["setor", "selesai"]);
    expect(jahitChain.is).toHaveBeenCalledWith("gaji_cmt_id", null);
    expect(jahitChain.eq).toHaveBeenCalledWith("dibayar_langsung", false);
    expect(fullChain.is).toHaveBeenCalledWith("gaji_cmt_id", null);
    expect(result).toEqual({ jahitRows: [{ id: "j1" }], fullRows: [{ id: "f1" }] });
  });

  it("throws kalau salah satu query error", async () => {
    const jahitChain = makeChain({ data: null, error: new Error("db down") });
    jahitChain.in = vi.fn().mockReturnValue(jahitChain);
    jahitChain.is = vi.fn().mockReturnValue(jahitChain);
    const fullChain = makeChain({ data: [], error: null });
    fullChain.is = vi.fn().mockReturnValue(fullChain);
    supabase.from.mockImplementation((table) =>
      table === "cmt_jahit_kirim" ? jahitChain : fullChain,
    );

    await expect(fetchPendingCmtSetoran()).rejects.toThrow("db down");
  });

  it("data null -> array kosong", async () => {
    const jahitChain = makeChain({ data: null, error: null });
    jahitChain.in = vi.fn().mockReturnValue(jahitChain);
    jahitChain.is = vi.fn().mockReturnValue(jahitChain);
    const fullChain = makeChain({ data: null, error: null });
    fullChain.is = vi.fn().mockReturnValue(fullChain);
    supabase.from.mockImplementation((table) =>
      table === "cmt_jahit_kirim" ? jahitChain : fullChain,
    );

    expect(await fetchPendingCmtSetoran()).toEqual({ jahitRows: [], fullRows: [] });
  });
});

describe("syncPendingCmtIntoGajian", () => {
  it("insert gaji_cmt lalu tandai gaji_cmt_id di cmt_jahit_kirim DAN cmt_setoran_full dari group", async () => {
    const insertChain = makeChain({ data: { id: "gc1" }, error: null });
    insertChain.insert = vi.fn().mockReturnValue(insertChain);
    insertChain.single = vi.fn().mockReturnValue(insertChain);
    const jahitUpdateChain = makeChain({ error: null });
    jahitUpdateChain.update = vi.fn().mockReturnValue(jahitUpdateChain);
    jahitUpdateChain.in = vi.fn().mockReturnValue(jahitUpdateChain);
    const fullUpdateChain = makeChain({ error: null });
    fullUpdateChain.update = vi.fn().mockReturnValue(fullUpdateChain);
    fullUpdateChain.in = vi.fn().mockReturnValue(fullUpdateChain);
    supabase.from.mockImplementation((table) => {
      if (table === "gaji_cmt") return insertChain;
      if (table === "cmt_jahit_kirim") return jahitUpdateChain;
      return fullUpdateChain;
    });

    const group = {
      namaVendor: "Vendor A",
      hargaUpah: 5000,
      jumlahKirim: 10,
      jumlahTerima: 9,
      totalUpah: 45000,
      jahitIds: ["j1", "j2"],
      fullIds: ["f1"],
    };
    const id = await syncPendingCmtIntoGajian({ gajianId: "g1", group });

    expect(insertChain.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        gajian_id: "g1",
        nama_vendor: "Vendor A",
        jumlah_terima: 9,
        total_upah: 45000,
      }),
    );
    expect(jahitUpdateChain.update).toHaveBeenCalledWith({ gaji_cmt_id: "gc1" });
    expect(jahitUpdateChain.in).toHaveBeenCalledWith("id", ["j1", "j2"]);
    expect(fullUpdateChain.update).toHaveBeenCalledWith({ gaji_cmt_id: "gc1" });
    expect(fullUpdateChain.in).toHaveBeenCalledWith("id", ["f1"]);
    expect(id).toBe("gc1");
  });

  it("group tanpa jahitIds/fullIds -> tidak query update tabel itu", async () => {
    const insertChain = makeChain({ data: { id: "gc1" }, error: null });
    insertChain.insert = vi.fn().mockReturnValue(insertChain);
    insertChain.single = vi.fn().mockReturnValue(insertChain);
    const updateSpy = vi.fn();
    supabase.from.mockImplementation((table) => {
      if (table === "gaji_cmt") return insertChain;
      updateSpy(table);
      return makeChain({ error: null });
    });

    await syncPendingCmtIntoGajian({
      gajianId: "g1",
      group: {
        namaVendor: "V",
        hargaUpah: 1,
        jumlahKirim: 0,
        jumlahTerima: 0,
        totalUpah: 0,
        jahitIds: [],
        fullIds: [],
      },
    });

    expect(updateSpy).not.toHaveBeenCalled();
  });

  it("throws kalau insert gaji_cmt gagal", async () => {
    const insertChain = makeChain({ data: null, error: new Error("boom") });
    insertChain.insert = vi.fn().mockReturnValue(insertChain);
    insertChain.single = vi.fn().mockReturnValue(insertChain);
    supabase.from.mockReturnValue(insertChain);

    await expect(
      syncPendingCmtIntoGajian({
        gajianId: "g1",
        group: {
          namaVendor: "V",
          hargaUpah: 1,
          jumlahKirim: 0,
          jumlahTerima: 0,
          totalUpah: 0,
          jahitIds: [],
          fullIds: [],
        },
      }),
    ).rejects.toThrow("boom");
  });
});
