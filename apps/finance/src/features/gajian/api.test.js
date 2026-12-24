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
  chain.then = (resolve) => resolve({ data: null, error: null });
  return { supabase: { from: vi.fn().mockReturnValue(chain), rpc: vi.fn(), _chain: chain } };
});

import { supabase } from "@deera/shared/lib/supabase";
import {
  applyFinishingStockIntake,
  createGajianPeriode,
  deleteCmt,
  deleteFinishing,
  deleteGajianPeriode,
  deleteJahit,
  deleteKreatif,
  deletePotong,
  deleteQC,
  fetchCmt,
  fetchFinishing,
  fetchFinishingForRincian,
  fetchGajianDetail,
  fetchGajianList,
  fetchGajianTotals,
  fetchJahit,
  fetchJahitCardById,
  fetchKancingHppByKode,
  fetchKaryawanIdsInGajian,
  fetchKreatif,
  fetchPendingCmtSetoran,
  fetchPotong,
  fetchProdukList,
  fetchProduksiTotalByKode,
  fetchQC,
  fetchStokMasukLogByKode,
  fetchUpahJahitByKode,
  fetchUpahJahitHistoryByKode,
  finalizeGajian,
  loadFinishingReconciliation,
  saveCmt,
  saveFinishing,
  saveGajianRequest,
  saveJahit,
  saveKreatif,
  savePotong,
  saveQC,
  syncKancingHppFromFinishing,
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
    chain.then = (resolve) =>
      resolve({
        data: [{ karyawan: { nama: "OM RUDI" }, total_upah: 100000, items: [] }],
        error: null,
      });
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

  function setup({ stok = [], sold = {}, logged = [], rpcError = null } = {}) {
    const stokChain = chainFor({ data: stok, error: null });
    const logChain = chainFor({ data: logged, error: null });
    supabase.from.mockImplementation((table) => (table === "stok_warna" ? stokChain : logChain));
    supabase.rpc.mockImplementation((name) =>
      Promise.resolve(
        name === "get_sold_summary_by_variant"
          ? { data: sold, error: null }
          : { data: 1, error: rpcError },
      ),
    );
    return { stokChain, logChain };
  }

  const intakeRows = () =>
    supabase.rpc.mock.calls
      .filter(([name]) => name === "apply_finishing_stock_intake")
      .flatMap(([, a]) => a.p_rows);

  it("hitung ulang pakai stok & penjualan per warna terbaru sebelum dikirim ke RPC", async () => {
    setup({
      stok: [
        {
          kode: "D-01-OSK",
          size: "Midi",
          warna: "HITAM",
          gudang: 1,
          cideng: 0,
          tegalgubug: 0,
          ngorder: 1,
        },
      ],
      sold: { "D-01-OSK": { Midi: { HITAM: 3, PUTIH: 1 } } },
    });

    const hasil = await applyFinishingStockIntake({
      rows: [
        {
          kode: "D-01-OSK",
          size: "Midi",
          warna: "HITAM",
          qtyKartu: 10,
          cardId: "c1",
          qtyDitambahkan: 10,
        },
      ],
      gajianFinishingId: "gf-1",
    });

    expect(supabase.rpc).toHaveBeenCalledWith("apply_finishing_stock_intake", {
      p_gajian_finishing_id: "gf-1",
      p_rows: [
        expect.objectContaining({
          kode: "D-01-OSK",
          cardId: "c1",
          stokSaatIni: 2,
          terjualSaatIni: 3,
          qtyDitambahkan: 5,
        }),
      ],
    });
    expect(hasil).toEqual({ ditambahkan: 5, dilewati: 0 });
  });

  it("kartu yang sudah punya stok_masuk_log dilewati (tekan Konfirmasi dua kali tidak dobel)", async () => {
    const { logChain } = setup({ logged: [{ id: "l1" }] });

    const hasil = await applyFinishingStockIntake({
      rows: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qtyKartu: 10, cardId: "c1" }],
      gajianFinishingId: "gf-1",
    });

    expect(logChain.eq).toHaveBeenCalledWith("jahit_card_id", "c1");
    expect(intakeRows()).toEqual([]);
    expect(hasil).toEqual({ ditambahkan: 0, dilewati: 1 });
  });

  it("baris manual dicek per gajian finishing + kode + ukuran + warna", async () => {
    const { logChain } = setup();

    await applyFinishingStockIntake({
      rows: [{ kode: "D-01-OSK", size: "Gamis", warna: "MERAH", qtyKartu: 3, cardId: null }],
      gajianFinishingId: "gf-1",
    });

    expect(logChain.eq).toHaveBeenCalledWith("gajian_finishing_id", "gf-1");
    expect(logChain.eq).toHaveBeenCalledWith("warna", "MERAH");
    expect(intakeRows()).toEqual([expect.objectContaining({ size: "Gamis", qtyDitambahkan: 3 })]);
  });

  it("baris setoran CMT dicek lewat cmt_jahit_kirim_id", async () => {
    const { logChain } = setup();

    await applyFinishingStockIntake({
      rows: [
        {
          kode: "D-01-OSK",
          size: "Midi",
          warna: "HITAM",
          qtyKartu: 10,
          cardId: null,
          cmtKirimId: "cmt1",
        },
      ],
      gajianFinishingId: "gf-1",
    });

    expect(logChain.eq).toHaveBeenCalledWith("cmt_jahit_kirim_id", "cmt1");
    expect(intakeRows()).toEqual([expect.objectContaining({ cmtKirimId: "cmt1" })]);
  });

  it("stok + terjual sudah menutup qty kartu -> RPC tidak dipanggil", async () => {
    setup({
      stok: [
        { kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 4, cideng: 0, tegalgubug: 0 },
      ],
      sold: { "D-01-OSK": { Midi: { HITAM: 6 } } },
    });

    const hasil = await applyFinishingStockIntake({
      rows: [
        {
          kode: "D-01-OSK",
          size: "Midi",
          warna: "HITAM",
          qtyKartu: 10,
          cardId: "c1",
          qtyDitambahkan: 10,
        },
      ],
    });

    expect(intakeRows()).toEqual([]);
    expect(hasil).toEqual({ ditambahkan: 0, dilewati: 0 });
  });

  it("throws kalau RPC apply_finishing_stock_intake gagal", async () => {
    setup({ rpcError: new Error("rpc fail") });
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

describe("gajian writes go through atomic RPCs", () => {
  it("createGajianPeriode calls create_gajian_periode and returns the id", async () => {
    supabase.rpc.mockResolvedValue({ data: "g1", error: null });
    expect(await createGajianPeriode("2026-07-04")).toBe("g1");
    expect(supabase.rpc).toHaveBeenCalledWith("create_gajian_periode", {
      p_tanggal_sabtu: "2026-07-04",
    });
  });

  it("shows the server's own message for a raised exception", async () => {
    supabase.rpc.mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "Periode dengan tanggal Sabtu ini sudah ada." },
    });
    await expect(createGajianPeriode("2026-07-04")).rejects.toThrow(
      "Periode dengan tanggal Sabtu ini sudah ada.",
    );
  });

  it("passes other errors on unchanged", async () => {
    const err = { code: "42501", message: "permission denied" };
    supabase.rpc.mockResolvedValue({ data: null, error: err });
    await expect(deleteGajianPeriode("g1")).rejects.toBe(err);
  });

  it("deleteGajianPeriode calls delete_gajian_periode", async () => {
    supabase.rpc.mockResolvedValue({ data: null, error: null });
    await deleteGajianPeriode("g1");
    expect(supabase.rpc).toHaveBeenCalledWith("delete_gajian_periode", { p_gajian_id: "g1" });
  });

  it("finalizeGajian sends the request with today's local date", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 4, 3, 0, 0));
    supabase.rpc.mockResolvedValue({ data: {}, error: null });
    await finalizeGajian("g1", {
      totals: { gaji: 100 },
      pettycash: 5000,
      tambahan: [{ label: "x", jumlah: 1 }],
      kasbonDeductions: [{ kasbon_id: "kb1", jumlah: 10 }],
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
    supabase.rpc.mockResolvedValue({ data: {}, error: null });
    await finalizeGajian("g1", {
      totals: {},
      pettycash: "",
      tambahan: null,
      kasbonDeductions: null,
    });
    const args = supabase.rpc.mock.calls[0][1];
    expect(args.p_pettycash).toBe(0);
    expect(args.p_tambahan).toEqual([]);
    expect(args.p_kasbon_deductions).toEqual([]);
    expect(args.p_total_request).toBe(0);
  });

  it("saveJahit calls save_gaji_jahit with the editing id", async () => {
    supabase.rpc.mockResolvedValue({ data: "j1", error: null });
    const payload = { gajian_id: "g1", kartu_items: [{ jahit_card_id: "c1" }] };
    expect(await saveJahit({ payload, editingId: "j1" })).toBe("j1");
    expect(supabase.rpc).toHaveBeenCalledWith("save_gaji_jahit", {
      p_id: "j1",
      p_payload: payload,
    });
  });

  it("saveJahit sends null id for a new entry", async () => {
    supabase.rpc.mockResolvedValue({ data: "j2", error: null });
    await saveJahit({ payload: { gajian_id: "g1" } });
    expect(supabase.rpc.mock.calls[0][1].p_id).toBeNull();
  });

  it("deleteJahit calls delete_gaji_jahit", async () => {
    supabase.rpc.mockResolvedValue({ data: null, error: null });
    await deleteJahit("j1");
    expect(supabase.rpc).toHaveBeenCalledWith("delete_gaji_jahit", { p_id: "j1" });
  });

  it("syncPendingCmtIntoGajian calls sync_pending_cmt_into_gajian with the group", async () => {
    supabase.rpc.mockResolvedValue({ data: "cmt1", error: null });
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
