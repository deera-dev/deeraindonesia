import { describe, expect, it, vi } from "vitest";

vi.mock("../../shared/lib/format", () => ({
  fmtRp: (n) => `Rp${n}`,
  fmtTanggal: (s) => s,
}));

import {
  attachGasAtkToPerKaryawan,
  autoSelectIfSingle,
  BELI_GAS_AMOUNT,
  BELI_GAS_LABEL,
  buildKasbonDeductionsPayload,
  buildKodeReconciliation,
  buildManualRowsFromLog,
  buildPendingUnits,
  buildPerKaryawanMap,
  buildReconciliationRow,
  buildTambahanPayload,
  buildTimProgress,
  calcFinishingPerPcs,
  calcKancingQty,
  calcLubangQty,
  calcSavedManual,
  calcTotalRequest,
  calcUpahFinishing,
  calcUpahJahit,
  calcUpahKreatif,
  calcUpahPotong,
  checkIntake,
  cleanTambahan,
  cmtRates,
  deriveKancingPerPcs,
  findTambahanByLabel,
  generateWAText,
  groupPendingCmtByVendor,
  isReconciliationRowValid,
  JAHIT_MARKS,
  kartuDariCard,
  newKartu,
  newManualReconciliationRow,
  newPermak,
  newProduk,
  onlyMember,
  otherTambahan,
  PERSIAPAN_ATK_LABEL,
  pettycashTerpakaiFromSaldo,
  pickPendingCards,
  pickPendingCmtKirim,
  recalcReconciliationRow,
  resolveManual,
  resolveSizeOptions,
  resolveWarnaOptions,
  rincianFinishing,
  rincianJahit,
  rincianKreatif,
  rincianPotong,
  rincianQC,
  soldQtyFor,
  soldRowsForKode,
  stokTotalFor,
  sumCmtJumlahTerima,
  sumFinishingItemsJumlah,
  sumKasbonDeduction,
  summarizeFinishingItems,
  sumTambahan,
  TIM_LIST,
  tambahKartu,
} from "./utils";

const cfg = {
  tarif_pola: 10000,
  tarif_sampel: 5000,
  tarif_potongan: 4000,
  tarif_gosok: 500,
  tarif_lipat: 300,
  tarif_buang_benang: 200,
  tarif_pasang_pin: 100,
  tarif_hangtag: 150,
  tarif_seri: 250,
  tarif_kancing: 50,
  tarif_lubang: 75,
  tarif_video: 100000,
  tarif_foto: 20000,
  tarif_logo: 50000,
  tarif_qc: 500,
};

describe("TIM_LIST and constants", () => {
  it("TIM_LIST has the 6 teams in order", () => {
    expect(TIM_LIST).toEqual(["Potong", "Jahit", "Finishing", "QC", "Kreatif", "CMT"]);
  });
  it("JAHIT_MARKS is array with values", () => {
    expect(JAHIT_MARKS.length).toBeGreaterThan(0);
  });
});

describe("factory functions", () => {
  it("newKartu returns object with upah 20000", () => {
    expect(newKartu().upah).toBe(20000);
  });
  it("newPermak returns object with upah empty", () => {
    expect(newPermak().upah).toBe("");
  });
  it("newProduk returns object with kancing_per_pcs empty", () => {
    expect(newProduk().kancing_per_pcs).toBe("");
  });
  it("newProduk returns object with pakai_lubang false", () => {
    expect(newProduk().pakai_lubang).toBe(false);
  });
  it("newProduk returns object with lubang_per_pcs empty", () => {
    expect(newProduk().lubang_per_pcs).toBe("");
  });
  it("newProduk returns object with kode_produk empty", () => {
    expect(newProduk().kode_produk).toBe("");
  });
});

describe("calcUpahPotong", () => {
  it("sums pola + sampel + qty", () => {
    expect(
      calcUpahPotong(
        { jumlah_pola: 2, jumlah_sampel: 1, qty_potongan: 10, tarif_potongan: 4000 },
        cfg,
      ),
    ).toBe(2 * 10000 + 1 * 5000 + 10 * 4000);
  });
  it("handles zeros", () => {
    expect(calcUpahPotong({}, cfg)).toBe(0);
  });
});

describe("calcFinishingPerPcs", () => {
  it("sums all tarif components", () => {
    const total =
      cfg.tarif_gosok +
      cfg.tarif_lipat +
      cfg.tarif_buang_benang +
      cfg.tarif_pasang_pin +
      cfg.tarif_hangtag +
      cfg.tarif_seri;
    expect(calcFinishingPerPcs(cfg)).toBe(total);
  });
});

describe("calcUpahFinishing", () => {
  it("sums per-pcs + kancing", () => {
    const items = [{ jumlah: 10, kancing_qty: 5 }];
    const tarifPcs = calcFinishingPerPcs(cfg);
    expect(calcUpahFinishing(items, cfg)).toBe(10 * tarifPcs + 5 * cfg.tarif_kancing);
  });
  it("handles empty items", () => {
    expect(calcUpahFinishing([], cfg)).toBe(0);
  });
  it("sums per-pcs + kancing + lubang", () => {
    const items = [{ jumlah: 10, kancing_qty: 5, lubang_qty: 3 }];
    const tarifPcs = calcFinishingPerPcs(cfg);
    expect(calcUpahFinishing(items, cfg)).toBe(
      10 * tarifPcs + 5 * cfg.tarif_kancing + 3 * cfg.tarif_lubang,
    );
  });
  it("lubang_qty diabaikan (dianggap 0) kalau cfg.tarif_lubang belum ada (backward-compat)", () => {
    const items = [{ jumlah: 1, kancing_qty: 0, lubang_qty: 4 }];
    const { tarif_lubang, ...cfgNoLubang } = cfg;
    const tarifPcs = calcFinishingPerPcs(cfgNoLubang as never);
    expect(calcUpahFinishing(items, cfgNoLubang as never)).toBe(1 * tarifPcs);
  });
});

describe("calcKancingQty", () => {
  it("jumlah pcs x kancing per pcs", () => {
    expect(calcKancingQty(42, 8)).toBe(336);
  });
  it("handles kosong/NaN sbg 0", () => {
    expect(calcKancingQty("", "")).toBe(0);
    expect(calcKancingQty(10, "")).toBe(0);
  });
});

describe("deriveKancingPerPcs", () => {
  it("pakai kancing_per_pcs langsung kalau sudah ada (record baru)", () => {
    expect(deriveKancingPerPcs({ jumlah: 42, kancing_qty: 336, kancing_per_pcs: 8 })).toBe(8);
  });
  it("derive dari kancing_qty / jumlah kalau kancing_per_pcs belum ada (record lama)", () => {
    expect(deriveKancingPerPcs({ jumlah: 42, kancing_qty: 336 })).toBe(8);
  });
  it("return 0 kalau jumlah lama 0/tidak ada", () => {
    expect(deriveKancingPerPcs({ jumlah: 0, kancing_qty: 336 })).toBe(0);
    expect(deriveKancingPerPcs(null)).toBe(0);
  });
});

describe("calcLubangQty", () => {
  it("jumlah pcs x lubang per pcs, kalau pakaiLubang true", () => {
    expect(calcLubangQty(42, 8, true)).toBe(336);
  });
  it("0 kalau pakaiLubang false, walau lubang per pcs diisi", () => {
    expect(calcLubangQty(42, 8, false)).toBe(0);
  });
});

describe("summarizeFinishingItems", () => {
  it("breakdown total Finishing/Kancing/Lubang dari beberapa item", () => {
    const items = [
      { jumlah: 10, kancing_qty: 20, lubang_qty: 5 },
      { jumlah: 5, kancing_qty: 0, lubang_qty: 0 },
    ];
    const tarifPcs = calcFinishingPerPcs(cfg);
    const result = summarizeFinishingItems(items, cfg);
    expect(result.totalFinishingBiaya).toBe(15 * tarifPcs);
    expect(result.totalKancingQty).toBe(20);
    expect(result.totalKancingBiaya).toBe(20 * cfg.tarif_kancing);
    expect(result.totalLubangQty).toBe(5);
    expect(result.totalLubangBiaya).toBe(5 * cfg.tarif_lubang);
    expect(result.grandTotal).toBe(calcUpahFinishing(items, cfg));
  });
  it("handles array kosong", () => {
    const result = summarizeFinishingItems([], cfg);
    expect(result).toEqual({
      totalFinishingBiaya: 0,
      totalKancingQty: 0,
      totalKancingBiaya: 0,
      totalLubangQty: 0,
      totalLubangBiaya: 0,
      grandTotal: 0,
    });
  });
});

describe("Tambahan Manual helpers", () => {
  it("calcUpahJahit adds cards and permak, and copes with missing lists", () => {
    expect(
      calcUpahJahit({
        kartu_items: [{ jumlah: 10, upah: 22000 }],
        permak_items: [{ jumlah: "2", upah: "5000" }],
      }),
    ).toBe(230000);
    expect(calcUpahJahit({ kartu_items: null })).toBe(0);
    expect(calcUpahJahit()).toBe(0);
  });

  it("calcSavedManual is the saved pay minus the work pay, and 0 for a new entry", () => {
    expect(calcSavedManual({ id: "r1", total_upah: 125000 }, 50000)).toBe(75000);
    expect(calcSavedManual({ id: "r1", total_upah: 40000 }, 50000)).toBe(-10000);
    expect(calcSavedManual(null, 0)).toBe(0);
    expect(calcSavedManual({ total_upah: 125000 }, 50000)).toBe(0);
  });

  it("resolveManual keeps the saved amount only while the field is empty", () => {
    expect(resolveManual("", 75000)).toBe(75000);
    expect(resolveManual("0", 75000)).toBe(0);
    expect(resolveManual("20000", 75000)).toBe(20000);
  });
});

describe("calcUpahKreatif", () => {
  it("sums video + foto + logo", () => {
    expect(calcUpahKreatif({ jumlah_video: 1, jumlah_foto: 2, jumlah_logo: 0 }, cfg)).toBe(
      1 * 100000 + 2 * 20000,
    );
  });
});

describe("sumCmtJumlahTerima", () => {
  it("sums jumlah_terima and falls back to jumlah_kirim", () => {
    expect(
      sumCmtJumlahTerima([
        { jumlah_terima: 100 } as never,
        { jumlah_kirim: 17 } as never,
        { jumlah_terima: "3" } as never,
      ]),
    ).toBe(120);
  });
  it("returns 0 for empty or missing rows", () => {
    expect(sumCmtJumlahTerima([])).toBe(0);
    expect(sumCmtJumlahTerima(null)).toBe(0);
  });
});

describe("sumFinishingItemsJumlah", () => {
  it("menjumlah jumlah SEMUA kode digabung (contoh Denny: 20+5+10=35)", () => {
    const items = [
      { kode_produk: "D-01", jumlah: 20 },
      { kode_produk: "D-02", jumlah: 5 },
      { kode_produk: "D-03", jumlah: 10 },
    ];
    expect(sumFinishingItemsJumlah(items)).toBe(35);
  });
  it("array kosong -> 0", () => {
    expect(sumFinishingItemsJumlah([])).toBe(0);
  });
  it("default param -> 0 kalau dipanggil tanpa argumen", () => {
    expect(sumFinishingItemsJumlah()).toBe(0);
  });
  it("mengabaikan jumlah non-numerik (NaN -> 0)", () => {
    expect(sumFinishingItemsJumlah([{ jumlah: "abc" }, { jumlah: 10 }])).toBe(10);
  });
});

describe("onlyMember", () => {
  const list = [
    { id: "a", tim: "qc" },
    { id: "b", tim: "jahit" },
    { id: "c", tim: "jahit" },
  ];
  it("gives the team's only person, and nobody when there are more or none", () => {
    expect(onlyMember(list, "qc")).toBe("a");
    expect(onlyMember(list, "jahit")).toBe("");
    expect(onlyMember(list, "potong")).toBe("");
  });
});

describe("cmtRates", () => {
  const rows = [{ nama_vendor: "A", harga_upah: 8000 }] as never[];
  const pending = [
    { namaVendor: "B", hargaUpah: 7000 },
    { namaVendor: "A", hargaUpah: 7500 },
    { namaVendor: "B", hargaUpah: 0 },
  ];
  it("gives the vendor's own wages, or all of them for a vendor without any", () => {
    expect(cmtRates("A", rows, pending)).toEqual([7500, 8000]);
    expect(cmtRates("C", rows, pending)).toEqual([7000, 7500, 8000]);
    expect(cmtRates("C", [], [])).toEqual([]);
  });
});

describe("autoSelectIfSingle", () => {
  it("mengembalikan satu-satunya opsi kalau cuma ada 1", () => {
    expect(autoSelectIfSingle(["Midi"])).toBe("Midi");
  });
  it("mengembalikan '' kalau opsi lebih dari 1 (jangan asal pilih)", () => {
    expect(autoSelectIfSingle(["Midi", "Gamis"])).toBe("");
  });
  it("mengembalikan '' kalau array kosong", () => {
    expect(autoSelectIfSingle([])).toBe("");
  });
  it("default param -> '' kalau dipanggil tanpa argumen", () => {
    expect(autoSelectIfSingle()).toBe("");
  });
  it("mengabaikan nilai falsy (null/undefined/'') sebelum menghitung panjang", () => {
    expect(autoSelectIfSingle([null, "Merah", undefined])).toBe("Merah");
  });
  it("2 opsi valid setelah filter falsy -> tetap '' (bukan 1 opsi asli)", () => {
    expect(autoSelectIfSingle([null, "Merah", "Biru"])).toBe("");
  });
});

describe("rincianPotong", () => {
  it("returns lines for pola, sampel, qty", () => {
    const r = {
      jumlah_pola: 1,
      jumlah_sampel: 1,
      qty_potongan: 5,
      tarif_potongan: 4000,
      total_upah: calcUpahPotong(
        { jumlah_pola: 1, jumlah_sampel: 1, qty_potongan: 5, tarif_potongan: 4000 },
        cfg,
      ),
    };
    const lines = rincianPotong(r, cfg);
    expect(lines.length).toBeGreaterThanOrEqual(3);
  });
  it("adds tambahan manual when total differs", () => {
    const r = {
      jumlah_pola: 0,
      jumlah_sampel: 0,
      qty_potongan: 0,
      tarif_potongan: 4000,
      total_upah: 5000,
    };
    const lines = rincianPotong(r, cfg);
    expect(lines.some((l) => l.label === "Tambahan manual")).toBe(true);
  });
});

describe("rincianJahit", () => {
  it("returns lines for kartu items", () => {
    const r = {
      kartu_items: [{ kode: "D-01", ukuran: "Midi", warna: "HITAM", jumlah: 5, upah: 20000 }],
      permak_items: [],
    };
    expect(rincianJahit(r)).toHaveLength(1);
  });
  it("skips items with jumlah=0", () => {
    const r = { kartu_items: [{ jumlah: 0, upah: 20000 }], permak_items: [] };
    expect(rincianJahit(r)).toHaveLength(0);
  });
});

describe("rincianKreatif", () => {
  it("returns lines for video/foto", () => {
    const r = { jumlah_video: 1, jumlah_foto: 2, jumlah_logo: 0, total_upah: 100000 + 40000 };
    const lines = rincianKreatif(r, cfg);
    expect(lines.length).toBeGreaterThanOrEqual(2);
  });
});

describe("rincianQC", () => {
  it("returns pcs line", () => {
    const r = { jumlah_pcs: 10, total_upah: 10 * 500 };
    expect(rincianQC(r, cfg)).toHaveLength(1);
  });
});

describe("rincianFinishing", () => {
  it("returns a line per item with jumlah>0, labelled by kode only", () => {
    const items = [
      { jumlah: 10, kode_produk: "D-07-OSK", nama_produk: "Gamis Lama" },
      { jumlah: 0, kode_produk: "D-08" },
    ];
    const r = { total_upah: calcUpahFinishing(items, cfg), items };
    const lines = rincianFinishing(r, cfg);
    expect(lines).toHaveLength(1);
    expect(lines[0].label).toBe("10 pcs finishing (D-07-OSK)");
  });
  it("adds a Tambahan manual line when total_upah differs from calculated", () => {
    const r = { total_upah: 999999, items: [] };
    const lines = rincianFinishing(r, cfg);
    expect(lines).toHaveLength(1);
    expect(lines[0].label).toBe("Tambahan manual");
    expect(lines[0].sub).toBe(999999);
  });
});

describe("buildPerKaryawanMap", () => {
  it("aggregates by karyawan nama", () => {
    const potong = [
      {
        karyawan: { nama: "BUDI" },
        total_upah: 100000,
        jumlah_pola: 0,
        jumlah_sampel: 0,
        qty_potongan: 0,
        tarif_potongan: 0,
      },
    ];
    const res = buildPerKaryawanMap({ potong, jahit: [], qc: [], kreatif: [], cfg });
    expect(res).toHaveLength(1);
    expect(res[0][0]).toBe("BUDI");
    expect(res[0][1].total).toBe(100000);
  });
  it("always includes QC rows (no more includeQC flag)", () => {
    const qc = [{ karyawan: { nama: "SARI" }, total_upah: 5000, jumlah_pcs: 10 }];
    const res = buildPerKaryawanMap({ potong: [], jahit: [], qc, kreatif: [], cfg });
    expect(res).toHaveLength(1);
  });
  it("includes finishing rows", () => {
    const finishing = [
      {
        karyawan: { nama: "SITI" },
        total_upah: 15000,
        items: [{ jumlah: 10, kode_produk: "D-07" }],
      },
    ];
    const res = buildPerKaryawanMap({ potong: [], jahit: [], qc: [], kreatif: [], finishing, cfg });
    expect(res).toHaveLength(1);
    expect(res[0][0]).toBe("SITI");
    expect(res[0][1].total).toBe(15000);
  });
  it("sorts by total desc when tim sama/tidak diketahui", () => {
    const potong = [
      {
        karyawan: { nama: "A" },
        total_upah: 50000,
        jumlah_pola: 0,
        jumlah_sampel: 0,
        qty_potongan: 0,
        tarif_potongan: 0,
      },
      {
        karyawan: { nama: "B" },
        total_upah: 200000,
        jumlah_pola: 0,
        jumlah_sampel: 0,
        qty_potongan: 0,
        tarif_potongan: 0,
      },
    ];
    const res = buildPerKaryawanMap({ potong, jahit: [], qc: [], kreatif: [], cfg });
    expect(res[0][0]).toBe("B");
  });
  it("mengelompokkan per tim: Potong, Jahit, Finishing, QC, baru sisanya", () => {
    const potong = [
      {
        karyawan: { nama: "POTONG1", tim: "potong" },
        total_upah: 10000,
        jumlah_pola: 0,
        jumlah_sampel: 0,
        qty_potongan: 0,
        tarif_potongan: 0,
      },
    ];
    const jahit = [
      {
        karyawan: { nama: "JAHIT1", tim: "jahit" },
        total_upah: 999999,
        kartu_items: [],
        permak_items: [],
      },
    ];
    const qc = [{ karyawan: { nama: "QC1", tim: "qc" }, total_upah: 5000, jumlah_pcs: 10 }];
    const finishing = [
      { karyawan: { nama: "FIN1", tim: "finishing" }, total_upah: 1000, items: [] },
    ];
    const res = buildPerKaryawanMap({ potong, jahit, qc, kreatif: [], finishing, cfg });
    expect(res.map(([nama]) => nama)).toEqual(["POTONG1", "JAHIT1", "FIN1", "QC1"]);
  });
});

describe("attachGasAtkToPerKaryawan", () => {
  it("menambahkan Beli Gas ke karyawan Finishing", () => {
    const perKaryawan = [["OM RUDI", { total: 1000000, tim: "finishing", rincian: [] }]];
    const res = attachGasAtkToPerKaryawan(perKaryawan as never, { beliGas: 100000 });
    expect(res[0][1].total).toBe(1100000);
    expect(res[0][1].rincian.some((r) => r.label === BELI_GAS_LABEL && r.sub === 100000)).toBe(
      true,
    );
  });
  it("menambahkan Persiapan ATK ke karyawan QC dengan total terbesar", () => {
    const perKaryawan = [
      ["OM SEP", { total: 142500, tim: "qc", rincian: [] }],
      ["QC KECIL", { total: 50000, tim: "qc", rincian: [] }],
    ];
    const res = attachGasAtkToPerKaryawan(perKaryawan as never, { atk: 600000 });
    const bySep = res.find(([nama]) => nama === "OM SEP");
    const byKecil = res.find(([nama]) => nama === "QC KECIL");
    expect(bySep![1].total).toBe(742500);
    expect(byKecil![1].total).toBe(50000);
  });
  it("tidak mengubah apapun kalau beliGas & atk keduanya 0/kosong", () => {
    const perKaryawan = [["OM RUDI", { total: 1000000, tim: "finishing", rincian: [] }]];
    const res = attachGasAtkToPerKaryawan(perKaryawan as never);
    expect(res).toBe(perKaryawan);
  });
  it("tidak melempar error kalau tidak ada karyawan Finishing/QC sama sekali", () => {
    const perKaryawan = [["BUDI", { total: 1000, tim: "potong", rincian: [] }]];
    const res = attachGasAtkToPerKaryawan(perKaryawan as never, { beliGas: 100000, atk: 600000 });
    expect(res[0][1].total).toBe(1000);
  });
});

describe("sumTambahan", () => {
  it("sums jumlah", () => {
    expect(sumTambahan([{ jumlah: 10000 } as never, { jumlah: 5000 } as never])).toBe(15000);
  });
  it("returns 0 for empty", () => {
    expect(sumTambahan([])).toBe(0);
  });
});

describe("sumKasbonDeduction", () => {
  it("sums deductions up to sisa", () => {
    const kasbon = [{ id: "kb1", sisa: 50000 }];
    expect(sumKasbonDeduction(kasbon as never, { kb1: 100000 })).toBe(50000);
  });
  it("returns 0 when no deductions", () => {
    expect(sumKasbonDeduction([{ id: "kb1", sisa: 50000 } as never], {})).toBe(0);
  });
});

describe("buildKasbonDeductionsPayload", () => {
  it("filters zero amounts", () => {
    const kasbon = [{ id: "kb1", karyawan_id: "k1", sisa: 50000, karyawan: { nama: "BUDI" } }];
    const res = buildKasbonDeductionsPayload(kasbon, { kb1: 0 });
    expect(res).toHaveLength(0);
  });
  it("includes non-zero amounts capped at sisa", () => {
    const kasbon = [{ id: "kb1", karyawan_id: "k1", sisa: 50000, karyawan: { nama: "BUDI" } }];
    const res = buildKasbonDeductionsPayload(kasbon, { kb1: 100000 });
    expect(res[0].jumlah).toBe(50000);
  });
});

describe("cleanTambahan", () => {
  it("removes entries with no label and no jumlah", () => {
    expect(
      cleanTambahan([
        { label: "", jumlah: "" },
        { label: "X", jumlah: 10000 },
      ]),
    ).toHaveLength(1);
  });
  it("keeps entries with only label", () => {
    expect(cleanTambahan([{ label: "X", jumlah: "" }])).toHaveLength(1);
  });
});

describe("pettycashTerpakaiFromSaldo", () => {
  it("saldo minus → dikembalikan sebagai angka positif (jumlah yang perlu diganti)", () => {
    expect(pettycashTerpakaiFromSaldo(-2895800)).toBe(2895800);
  });

  it("saldo positif → 0 (belum ada yang ditalangi, tidak ada yang perlu diganti)", () => {
    expect(pettycashTerpakaiFromSaldo(1500000)).toBe(0);
  });

  it("saldo pas 0 → 0", () => {
    expect(pettycashTerpakaiFromSaldo(0)).toBe(0);
  });

  it("menangani null/undefined tanpa error → 0", () => {
    expect(pettycashTerpakaiFromSaldo(null)).toBe(0);
    expect(pettycashTerpakaiFromSaldo(undefined)).toBe(0);
    expect(pettycashTerpakaiFromSaldo(undefined as never)).toBe(0);
  });
});

describe("calcTotalRequest", () => {
  it("sums totalGaji + pettycash + tambahan - kasbon deductions", () => {
    const result = calcTotalRequest({
      totalGaji: 1000000,
      pettycash: 100000,
      tambahan: [{ jumlah: 50000 } as never],
      kasbon: [{ id: "kb1", sisa: 30000 } as never],
      kasbonDeds: { kb1: 30000 },
    });
    expect(result).toBe(1000000 + 100000 + 50000 - 30000);
  });
});

describe("generateWAText", () => {
  it("includes GAJIAN DEERA heading", () => {
    const text = generateWAText({
      gajian: { tanggal_sabtu: "2026-07-04", status: "draft" } as never,
      totals: { potong: 100000, jahit: 0, finishing: 0, qa: 0, kreatif: 0, cmt: 0, gaji: 100000 },
      perKaryawan: [],
      tambahan: [],
      pettycash: 0,
      kasbonDeds: [],
      totalRequest: 100000,
    });
    expect(text).toContain("GAJIAN DEERA");
  });
  it("includes ✅ Final when status is final", () => {
    const text = generateWAText({
      gajian: {
        tanggal_sabtu: "2026-07-04",
        status: "final",
        total_gaji: 500000,
        total_potong: 500000,
        total_jahit: 0,
        total_finishing: 0,
        total_qa: 0,
        total_kreatif: 0,
        total_cmt: 0,
        pettycash: 0,
        tambahan: [],
        kasbon_deductions: [],
        total_request: 500000,
      } as never,
      totals: null,
      perKaryawan: [],
      tambahan: [],
      pettycash: 0,
      kasbonDeds: [],
      totalRequest: 500000,
    });
    expect(text).toContain("Final");
  });
  it("includes per-karyawan section when perKaryawan provided", () => {
    const text = generateWAText({
      gajian: { tanggal_sabtu: "2026-07-04", status: "draft" } as never,
      totals: { potong: 100000, jahit: 0, finishing: 0, qa: 0, kreatif: 0, cmt: 0, gaji: 100000 },
      perKaryawan: [["BUDI", { total: 100000, rincian: [], no_rekening: "001", nama_bank: "BCA" }]],
      tambahan: [],
      pettycash: 0,
      kasbonDeds: [],
      totalRequest: 100000,
    });
    expect(text).toContain("BUDI");
  });
});

describe("stokTotalFor", () => {
  const stokRows = [
    { size: "Midi", warna: "HITAM", gudang: 5, cideng: 2, tegalgubug: 1 },
    { size: "Midi", warna: "PUTIH", gudang: 0, cideng: 0, tegalgubug: 0 },
  ];
  it("menjumlahkan semua lokasi utk size+warna yang cocok", () => {
    expect(stokTotalFor(stokRows, "Midi", "HITAM")).toBe(8);
  });
  it("mengembalikan 0 kalau kombinasi tidak ditemukan", () => {
    expect(stokTotalFor(stokRows, "Gamis", "HITAM")).toBe(0);
  });
  it("ikut menghitung stok Ngorder", () => {
    const rows = [
      { size: "Midi", warna: "HITAM", gudang: 1, cideng: 0, tegalgubug: 0, ngorder: 4 },
    ];
    expect(stokTotalFor(rows, "Midi", "HITAM")).toBe(5);
  });
  it("aman utk array kosong/undefined", () => {
    expect(stokTotalFor([], "Midi", "HITAM")).toBe(0);
    expect(stokTotalFor(undefined, "Midi", "HITAM")).toBe(0);
  });
});

describe("soldQtyFor", () => {
  const soldRows = [{ size: "Midi", warna: "HITAM", qty: 13 }];
  it("mengembalikan qty yang cocok", () => {
    expect(soldQtyFor(soldRows, "Midi", "HITAM")).toBe(13);
  });
  it("mengembalikan 0 kalau tidak ditemukan", () => {
    expect(soldQtyFor(soldRows, "Midi", "PUTIH")).toBe(0);
  });
});

describe("soldRowsForKode", () => {
  it("ratakan {kode:{size:{warna:qty}}} jadi baris per ukuran+warna utk satu kode", () => {
    const map = { "D-01": { Midi: { HITAM: 3, PINK: 2 } }, "D-02": { Midi: { HITAM: 9 } } };
    expect(soldRowsForKode(map, "D-01")).toEqual([
      { size: "Midi", warna: "HITAM", qty: 3 },
      { size: "Midi", warna: "PINK", qty: 2 },
    ]);
  });
  it("angka minus (retur lebih banyak) dianggap 0, kode tidak ada -> []", () => {
    expect(soldRowsForKode({ "D-01": { Midi: { HITAM: -2 } } }, "D-01")).toEqual([
      { size: "Midi", warna: "HITAM", qty: 0 },
    ]);
    expect(soldRowsForKode({}, "D-01")).toEqual([]);
    expect(soldRowsForKode(null, "D-01")).toEqual([]);
  });
});

describe("buildReconciliationRow", () => {
  const soldRows = [{ size: "Midi", warna: "HITAM", qty: 3 }];
  const stokRows = [{ size: "Midi", warna: "HITAM", gudang: 2, cideng: 0, tegalgubug: 0 }];

  it("qtyDitambahkan = qtyKartu - stok - terjual", () => {
    const row = buildReconciliationRow({
      kode: "D-01",
      size: "Midi",
      warna: "HITAM",
      qtyKartu: 10,
      cardId: "c1",
      soldRows,
      stokRows,
    });
    expect(row).toMatchObject({ stokSaatIni: 2, terjualSaatIni: 3, qtyDitambahkan: 5 });
  });

  it("minimal 0 kalau stok+terjual sudah melebihi qtyKartu (sudah kebawa ke pasar/terjual duluan)", () => {
    const row = buildReconciliationRow({
      kode: "D-01",
      size: "Midi",
      warna: "HITAM",
      qtyKartu: 4,
      cardId: "c1",
      soldRows,
      stokRows,
    });
    expect(row.qtyDitambahkan).toBe(0);
  });

  it("kombinasi size+warna belum pernah ada stok/penjualan -> stokSaatIni & terjualSaatIni 0", () => {
    const row = buildReconciliationRow({
      kode: "D-01",
      size: "Gamis",
      warna: "MERAH",
      qtyKartu: 7,
      cardId: null,
      soldRows,
      stokRows,
    });
    expect(row).toMatchObject({ stokSaatIni: 0, terjualSaatIni: 0, qtyDitambahkan: 7 });
  });
});

describe("recalcReconciliationRow", () => {
  it("hasilnya sama dengan buildReconciliationRow untuk input yang sama", () => {
    const soldRows = [];
    const stokRows = [];
    const row = { kode: "D-01", size: "Midi", warna: "HITAM", qtyKartu: 5, cardId: null };
    expect(recalcReconciliationRow(row as never, soldRows, stokRows)).toEqual(
      buildReconciliationRow({ ...row, soldRows, stokRows }),
    );
  });
});

describe("newManualReconciliationRow", () => {
  it("baris kosong dgn cardId null, qtyKartu string kosong (BUKAN 0)", () => {
    expect(newManualReconciliationRow("D-01")).toEqual({
      kode: "D-01",
      size: "",
      warna: "",
      qtyKartu: "",
      qtyKartuPlaceholder: 0,
      cardId: null,
      stokSaatIni: 0,
      terjualSaatIni: 0,
      qtyDitambahkan: 0,
    });
  });

  it("bisa diisi size/warna/placeholder awal (dipakai buildManualRowsFromLog)", () => {
    const row = newManualReconciliationRow("D-01", {
      size: "Midi",
      warna: "HITAM",
      placeholder: 12,
    });
    expect(row.size).toBe("Midi");
    expect(row.warna).toBe("HITAM");
    expect(row.qtyKartuPlaceholder).toBe(12);
    expect(row.qtyKartu).toBe("");
  });
});

describe("buildManualRowsFromLog", () => {
  it("seed satu baris manual per size+warna, placeholder = qty_kartu terakhir", () => {
    const logRows = [
      { size: "Midi", warna: "HITAM", qty_kartu: 10, created_at: "2026-09-05" },
      { size: "Gamis", warna: "MERAH", qty_kartu: 4, created_at: "2026-09-04" },
    ];
    const rows = buildManualRowsFromLog("D-01", logRows);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      kode: "D-01",
      size: "Midi",
      warna: "HITAM",
      qtyKartu: "",
      qtyKartuPlaceholder: 10,
    });
    expect(rows[1]).toMatchObject({
      kode: "D-01",
      size: "Gamis",
      warna: "MERAH",
      qtyKartu: "",
      qtyKartuPlaceholder: 4,
    });
  });

  it("dedupe per size+warna — kalau size+warna sama muncul >1x di log, hanya baris PERTAMA (terbaru, log sudah diurutkan desc) yang dipakai", () => {
    const logRows = [
      { size: "Midi", warna: "HITAM", qty_kartu: 10, created_at: "2026-09-05" },
      { size: "Midi", warna: "HITAM", qty_kartu: 7, created_at: "2026-08-01" },
    ];
    const rows = buildManualRowsFromLog("D-01", logRows);
    expect(rows).toHaveLength(1);
    expect(rows[0].qtyKartuPlaceholder).toBe(10);
  });

  it("logRows kosong -> tidak ada baris", () => {
    expect(buildManualRowsFromLog("D-01", [])).toEqual([]);
  });
});

describe("resolveSizeOptions", () => {
  it("pakai sizes dari variants produk kalau ada", () => {
    const produk = { variants: [{ size: "Midi" }, { size: "Gamis" }] };
    expect(resolveSizeOptions(produk as never)).toEqual(["Midi", "Gamis"]);
  });
  it("fallback ke semua SIZE_PRESETS kalau produk tidak ada variants (legacy)", () => {
    expect(resolveSizeOptions(null)).toEqual([
      "Midi",
      "Midi Jumbo",
      "Gamis",
      "Gamis Jumbo",
      "Super Jumbo",
    ]);
    expect(resolveSizeOptions({ variants: [] } as never)).toEqual([
      "Midi",
      "Midi Jumbo",
      "Gamis",
      "Gamis Jumbo",
      "Super Jumbo",
    ]);
  });
});

describe("resolveWarnaOptions", () => {
  it("pakai warna produk kalau ada", () => {
    expect(resolveWarnaOptions({ warna: ["MERAH", "HITAM"] } as never)).toEqual(["MERAH", "HITAM"]);
  });
  it("fallback ke ['_'] kalau produk tanpa warna", () => {
    expect(resolveWarnaOptions(null)).toEqual(["_"]);
    expect(resolveWarnaOptions({ warna: [] } as never)).toEqual(["_"]);
  });
});

describe("isReconciliationRowValid", () => {
  const produk = { variants: [{ size: "Midi" }, { size: "Gamis" }], warna: ["MERAH", "HITAM"] };

  it("true kalau size & warna baris ada di daftar produk sekarang", () => {
    expect(isReconciliationRowValid({ size: "Midi", warna: "MERAH" }, produk as never)).toBe(true);
  });

  it("false kalau warna baris sudah tidak ada di daftar produk (dihapus/direname)", () => {
    expect(isReconciliationRowValid({ size: "Midi", warna: "BIRU" }, produk as never)).toBe(false);
  });

  it("false kalau size baris sudah tidak ada di daftar produk", () => {
    expect(isReconciliationRowValid({ size: "Gamis Jumbo", warna: "MERAH" }, produk as never)).toBe(
      false,
    );
  });

  it("baris kosong (belum diisi admin) dianggap valid -- bukan masalah, cuma belum lengkap", () => {
    expect(isReconciliationRowValid({ size: "", warna: "" }, produk as never)).toBe(true);
    expect(isReconciliationRowValid({ size: "Midi", warna: "" }, produk as never)).toBe(true);
  });
});

describe("buildKodeReconciliation", () => {
  const item = { kode_produk: "D-01-OSK", jumlah: 15 };

  it("mismatch=false kalau total qty kartu sama dgn jumlah Finance", () => {
    const cards = [
      { id: "c1", size: "Midi", warna: "HITAM", qty: 10 },
      { id: "c2", size: "Midi", warna: "PUTIH", qty: 5 },
    ];
    const result = buildKodeReconciliation({ item, cards, soldRows: [], stokRows: [] });
    expect(result.mismatch).toBe(false);
    expect(result.cardsSum).toBe(15);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].cardId).toBe("c1");
  });

  it("mismatch=true kalau total qty kartu beda dgn jumlah Finance", () => {
    const cards = [{ id: "c1", size: "Midi", warna: "HITAM", qty: 10 }];
    const result = buildKodeReconciliation({ item, cards, soldRows: [], stokRows: [] });
    expect(result.mismatch).toBe(true);
    expect(result.cardsSum).toBe(10);
  });

  it("mismatch=true kalau belum ada kartu sama sekali DAN tidak ada riwayat log -> rows kosong total", () => {
    const result = buildKodeReconciliation({ item, cards: [], soldRows: [], stokRows: [] });
    expect(result.mismatch).toBe(true);
    expect(result.rows).toEqual([]);
  });

  it("cards kosong TAPI ada logRows -> seed baris manual dari riwayat (placeholder, bukan value)", () => {
    const logRows = [{ size: "Midi", warna: "HITAM", qty_kartu: 15, created_at: "2026-09-01" }];
    const result = buildKodeReconciliation({
      item,
      cards: [],
      soldRows: [],
      stokRows: [],
      logRows,
    });
    expect(result.mismatch).toBe(true);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({
      size: "Midi",
      warna: "HITAM",
      qtyKartu: "",
      qtyKartuPlaceholder: 15,
      cardId: null,
    });
  });

  it("logRows diabaikan kalau cards TIDAK kosong (jalur normal, kartu masih ready_finishing)", () => {
    const cards = [{ id: "c1", size: "Midi", warna: "HITAM", qty: 15 }];
    const logRows = [{ size: "Midi", warna: "HITAM", qty_kartu: 999, created_at: "2026-09-01" }];
    const result = buildKodeReconciliation({ item, cards, soldRows: [], stokRows: [], logRows });
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].cardId).toBe("c1");
  });

  it("menyertakan soldRows/stokRows mentah utk recalc di modal", () => {
    const soldRows = [{ size: "Midi", warna: "HITAM", qty: 1 }];
    const stokRows = [{ size: "Midi", warna: "HITAM", gudang: 1, cideng: 0, tegalgubug: 0 }];
    const result = buildKodeReconciliation({ item, cards: [], soldRows, stokRows });
    expect(result.soldRows).toEqual(soldRows);
    expect(result.stokRows).toEqual(stokRows);
  });
});

describe("findTambahanByLabel / otherTambahan", () => {
  const tambahan = [
    { label: "Transport", jumlah: 20000 },
    { label: BELI_GAS_LABEL, jumlah: 100000 },
    { label: PERSIAPAN_ATK_LABEL, jumlah: 35000 },
  ];

  it("findTambahanByLabel menemukan entri sesuai label persis", () => {
    expect(findTambahanByLabel(tambahan, BELI_GAS_LABEL)).toEqual({
      label: BELI_GAS_LABEL,
      jumlah: 100000,
    });
  });

  it("findTambahanByLabel null kalau tidak ketemu", () => {
    expect(findTambahanByLabel(tambahan, "Tidak Ada")).toBeNull();
  });

  it("otherTambahan membuang Beli Gas & Persiapan ATK, sisakan yang freeform", () => {
    expect(otherTambahan(tambahan)).toEqual([{ label: "Transport", jumlah: 20000 }]);
  });
});

describe("buildTambahanPayload", () => {
  it("gabungkan freeform + Beli Gas (kalau enabled) + Persiapan ATK (kalau > 0)", () => {
    const result = buildTambahanPayload({
      otherItems: [{ label: "Transport", jumlah: 20000 }],
      beliGasEnabled: true,
      atkJumlah: 35000,
    });
    expect(result).toEqual([
      { label: "Transport", jumlah: 20000 },
      { label: BELI_GAS_LABEL, jumlah: BELI_GAS_AMOUNT },
      { label: PERSIAPAN_ATK_LABEL, jumlah: 35000 },
    ]);
  });

  it("Beli Gas tidak disertakan kalau beliGasEnabled false", () => {
    const result = buildTambahanPayload({ otherItems: [], beliGasEnabled: false, atkJumlah: 0 });
    expect(result.find((t) => t.label === BELI_GAS_LABEL)).toBeUndefined();
  });

  it("Persiapan ATK tidak disertakan kalau atkJumlah 0/kosong", () => {
    const result = buildTambahanPayload({ otherItems: [], beliGasEnabled: false, atkJumlah: 0 });
    expect(result).toEqual([]);
  });

  it("default params -> array kosong", () => {
    expect(buildTambahanPayload({})).toEqual([]);
  });
});

describe("pickPendingCards", () => {
  const card = (id, batch_id, qty, created_at, logged = false) => ({
    id,
    batch_id,
    qty,
    created_at,
    stok_masuk_log: logged ? [{ id: "l" }] : [],
  });

  it("kosong -> []", () => {
    expect(pickPendingCards([], 10)).toEqual([]);
  });

  it("lewati kartu yang sudah tercatat di stok_masuk_log", () => {
    const res = pickPendingCards(
      [card("a", "b1", 5, "2026-01-01", true), card("b", "b2", 5, "2026-02-01")],
      5,
    );
    expect(res.map((c) => c.id)).toEqual(["b"]);
  });

  it("ambil batch terbaru dulu sampai totalnya pas dengan jumlah Finance", () => {
    const cards = [
      card("old", "b1", 20, "2026-01-01"),
      card("mid", "b2", 10, "2026-02-01"),
      card("new", "b3", 15, "2026-03-01"),
    ];
    expect(pickPendingCards(cards, 15).map((c) => c.id)).toEqual(["new"]);
    expect(pickPendingCards(cards, 25).map((c) => c.id)).toEqual(["new", "mid"]);
  });

  it("tidak ada kombinasi yang pas -> pakai batch terbaru saja", () => {
    const cards = [card("old", "b1", 20, "2026-01-01"), card("new", "b2", 15, "2026-03-01")];
    expect(pickPendingCards(cards, 18).map((c) => c.id)).toEqual(["new"]);
  });
});

describe("pickPendingCmtKirim", () => {
  const kirim = (id, kirim_no, qtySetor, created_at) => ({
    id,
    kirim_no,
    qty_setor: qtySetor,
    created_at,
    size: "Midi",
    warna: "HITAM",
  });

  it("kosong -> []", () => {
    expect(pickPendingCmtKirim([], 10)).toEqual([]);
  });

  it("ambil kirim_no terbaru dulu sampai totalnya pas dengan jumlah Finance", () => {
    const rows = [
      kirim("old", "CMT-1", 20, "2026-01-01"),
      kirim("mid", "CMT-2", 10, "2026-02-01"),
      kirim("new", "CMT-3", 15, "2026-03-01"),
    ];
    expect(pickPendingCmtKirim(rows, 15).map((r) => r.id)).toEqual(["new"]);
    expect(pickPendingCmtKirim(rows, 25).map((r) => r.id)).toEqual(["new", "mid"]);
  });

  it("tidak ada kombinasi yang pas -> pakai kirim_no terbaru saja", () => {
    const rows = [kirim("old", "CMT-1", 20, "2026-01-01"), kirim("new", "CMT-2", 15, "2026-03-01")];
    expect(pickPendingCmtKirim(rows, 18).map((r) => r.id)).toEqual(["new"]);
  });
});

describe("buildPendingUnits", () => {
  it("jahit_cards ada yang pending & cocok -> dipakai, cardId terisi & cmtKirimId null", () => {
    const jahitRows = [
      { id: "c1", batch_id: "b1", size: "Midi", warna: "HITAM", qty: 10, stok_masuk_log: [] },
    ];
    const units = buildPendingUnits(jahitRows, [], 10);
    expect(units).toEqual([
      {
        id: "c1",
        qty: 10,
        size: "Midi",
        warna: "HITAM",
        cardId: "c1",
        cmtKirimId: null,
        batchId: "b1",
      },
    ]);
  });

  it("jahit_cards kosong TAPI cmt_jahit_kirim ada -> dipakai, cmtKirimId terisi & cardId null, qty dari qty_setor", () => {
    const cmtRows = [
      {
        id: "cmt1",
        kirim_no: "CMT-1",
        size: "Midi",
        warna: "HITAM",
        qty: 10,
        qty_setor: 8,
        created_at: "2026-11-10",
      },
    ];
    const units = buildPendingUnits([], cmtRows, 8);
    expect(units).toEqual([
      { id: "cmt1", qty: 8, size: "Midi", warna: "HITAM", cardId: null, cmtKirimId: "cmt1" },
    ]);
  });

  it("jahit_cards ADA pending (walau tidak cocok) -> tetap dipakai, cmt_jahit_kirim diabaikan", () => {
    const jahitRows = [
      { id: "c1", batch_id: "b1", size: "Midi", warna: "HITAM", qty: 3, stok_masuk_log: [] },
    ];
    const cmtRows = [
      {
        id: "cmt1",
        kirim_no: "CMT-1",
        size: "Midi",
        warna: "HITAM",
        qty: 10,
        qty_setor: 10,
        created_at: "2026-11-10",
      },
    ];
    const units = buildPendingUnits(jahitRows, cmtRows, 10);
    expect(units).toEqual([
      {
        id: "c1",
        qty: 3,
        size: "Midi",
        warna: "HITAM",
        cardId: "c1",
        cmtKirimId: null,
        batchId: "b1",
      },
    ]);
  });

  it("keduanya kosong -> []", () => {
    expect(buildPendingUnits([], [], 10)).toEqual([]);
  });
});

describe("groupPendingCmtByVendor", () => {
  it("kosong -> []", () => {
    expect(groupPendingCmtByVendor([], [])).toEqual([]);
  });

  it("satu vendor, satu baris cmt_jahit_kirim -> satu grup, totalUpah = jumlahTerima x hargaUpah", () => {
    const jahitRows = [
      { id: "j1", nama_vendor: "Vendor A", harga_upah: 5000, qty: 10, qty_setor: 9 },
    ];
    const groups = groupPendingCmtByVendor(jahitRows, []);
    expect(groups).toEqual([
      {
        namaVendor: "Vendor A",
        hargaUpah: 5000,
        jahitIds: ["j1"],
        fullIds: [],
        jumlahKirim: 10,
        jumlahTerima: 9,
        totalUpah: 45000,
      },
    ]);
  });

  it("vendor+harga sama dari cmt_jahit_kirim DAN cmt_setoran_full -> digabung jadi satu grup", () => {
    const jahitRows = [
      { id: "j1", nama_vendor: "Vendor A", harga_upah: 5000, qty: 10, qty_setor: 10 },
    ];
    const fullRows = [
      {
        id: "f1",
        nama_vendor: "Vendor A",
        harga_upah: 5000,
        items: [{ size: "Midi", warna: "HITAM", qty: 5 }],
      },
    ];
    const groups = groupPendingCmtByVendor(jahitRows, fullRows);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({
      namaVendor: "Vendor A",
      jahitIds: ["j1"],
      fullIds: ["f1"],
      jumlahKirim: 15,
      jumlahTerima: 15,
      totalUpah: 75000,
    });
  });

  it("vendor sama tapi harga_upah beda -> grup terpisah", () => {
    const jahitRows = [
      { id: "j1", nama_vendor: "Vendor A", harga_upah: 5000, qty: 10, qty_setor: 10 },
      { id: "j2", nama_vendor: "Vendor A", harga_upah: 6000, qty: 5, qty_setor: 5 },
    ];
    const groups = groupPendingCmtByVendor(jahitRows, []);
    expect(groups).toHaveLength(2);
  });

  it("qty_setor null (belum pernah diisi) -> fallback ke qty kirim", () => {
    const jahitRows = [
      { id: "j1", nama_vendor: "Vendor A", harga_upah: 5000, qty: 10, qty_setor: null },
    ];
    const groups = groupPendingCmtByVendor(jahitRows, []);
    expect(groups[0].jumlahTerima).toBe(10);
  });
});

describe("buildTimProgress", () => {
  const empty = {
    potong: [],
    jahit: [],
    finishing: null,
    qc: [],
    kreatif: [],
    cmt: [],
    totals: null,
  };

  it("marks every team as not filled when nothing is entered", () => {
    const res = buildTimProgress(empty);
    expect(res.map((t) => t.key)).toEqual(TIM_LIST);
    expect(res.every((t) => !t.filled && t.total === 0)).toBe(true);
  });

  it("counts people once per karyawan and takes totals per team (QC from qa)", () => {
    const res = buildTimProgress({
      ...empty,
      potong: [{ karyawan_id: "a" }, { karyawan_id: "a" }, { karyawan_id: "b" }],
      qc: [{ karyawan_id: "c" }],
      cmt: [{}, {}],
      finishing: { items: [{ jumlah: 5 }, { jumlah: 0 }, { jumlah: "3" }] } as never,
      totals: { potong: 100, jahit: 0, finishing: 40, qa: 25, kreatif: 0, cmt: 70, gaji: 235 },
    });
    const byKey = Object.fromEntries(res.map((t) => [t.key, t]));
    expect(byKey.Potong).toMatchObject({ filled: true, detail: "2 orang", total: 100 });
    expect(byKey.QC).toMatchObject({ filled: true, detail: "1 orang", total: 25 });
    expect(byKey.CMT).toMatchObject({ filled: true, detail: "2 vendor", total: 70 });
    expect(byKey.Finishing).toMatchObject({ filled: true, detail: "2 produk", total: 40 });
    expect(byKey.Jahit.filled).toBe(false);
  });
});

describe("kartuDariCard", () => {
  it("memetakan kartu jahit ke baris kartu gaji", () => {
    expect(
      kartuDariCard({
        id: "c1",
        kode_produk: "D-01",
        size: "Midi",
        warna: "_",
        qty: 9,
        status: "ready_finishing",
        produksi_batch: { upah_jahit: 25000 },
      }),
    ).toEqual({
      kode: "D-01",
      warna: "",
      ukuran: "Midi",
      jumlah: "9",
      upah: 25000,
      jahitCardId: "c1",
      cardStatus: "ready_finishing",
    });
  });

  it("memakai upah 20000 kalau batch tidak punya upah", () => {
    expect(kartuDariCard({ id: "c2", produksi_batch: null }).upah).toBe(20000);
  });
});

describe("tambahKartu", () => {
  const kosong = { kode: "", warna: "", ukuran: "", jumlah: "", upah: 20000 };
  const a = { kode: "D-01", jumlah: "3", jahitCardId: "a" };
  const b = { kode: "D-02", jumlah: "4", jahitCardId: "b" };

  it("mengganti satu baris kosong dengan kartu baru", () => {
    expect(tambahKartu([kosong], [a])).toEqual([a]);
  });

  it("menambah di belakang dan melewati kartu yang sudah ada", () => {
    expect(tambahKartu([a], [a, b])).toEqual([a, b]);
  });

  it("mengenali kartu lama dari entri yang disimpan", () => {
    const lama = { kode: "", jumlah: "", _o: { kode: "D-01", jahit_card_id: "a" } };
    expect(tambahKartu([lama], [a])).toEqual([lama]);
  });
});

describe("buildPendingUnits with partly finished batches", () => {
  const card = (id, qty, status) => ({ id, batch_id: "b1", size: "Midi", warna: id, qty, status });
  const cmt = (id, qty) => ({ id, kirim_no: "K1", size: "Midi", warna: id, qty, qty_setor: qty });

  it("takes only the cards that were handed in when those are what was finished", () => {
    const cards = [
      card("a", 10, "ready_finishing"),
      card("b", 9, "belum_assign"),
      card("c", 8, "done"),
    ];
    expect(buildPendingUnits(cards, [], 18).map((u) => u.id)).toEqual(["a", "c"]);
    expect(buildPendingUnits(cards, [], 20).map((u) => u.id)).toEqual(["a", "b", "c"]);
  });

  it("adds the vendor's pieces when both together are what was finished", () => {
    const cards = [card("a", 10, "done")];
    expect(buildPendingUnits(cards, [cmt("v", 7)], 17).map((u) => u.id)).toEqual(["a", "v"]);
    expect(buildPendingUnits(cards, [cmt("v", 7)], 16).map((u) => u.id)).toEqual(["a"]);
  });
});

describe("checkIntake", () => {
  const produk = { kode: "D-01", variants: [{ size: "Midi" }], warna: ["PINK", "ABU"] };
  const row = (warna, qtyKartu, qtyDitambahkan = qtyKartu, cardId = `c-${warna}`) => ({
    kode: "D-01",
    size: "Midi",
    warna,
    qtyKartu,
    qtyDitambahkan,
    cardId,
  });
  const check = (rows, extra = {}) =>
    checkIntake(
      { kode: "D-01", jumlahFinance: 20, rows, soldRows: [], stokRows: [], ...extra } as never,
      produk,
    );

  it("accepts rows that are exactly what was finished", () => {
    expect(check([row("PINK", 12), row("ABU", 8)])).toMatchObject({ status: "ok", tambah: 20 });
  });

  it("refuses more than was finished, counting what went in earlier that week", () => {
    expect(check([row("PINK", 12), row("ABU", 9)]).alasan).toContain("kurangi 1 pcs");
    expect(check([row("PINK", 12)], { loggedHere: 10 })).toMatchObject({ status: "blocked" });
    expect(check([row("PINK", 10)], { loggedHere: 10 })).toMatchObject({ status: "ok" });
  });

  it("asks about missing pieces", () => {
    expect(check([row("PINK", 13)])).toMatchObject({ status: "short", kurang: 7 });
  });

  it("adds nothing for a sold-out code, even with doubled cards", () => {
    expect(check([row("PINK", 20, 0), row("ABU", 20, 0)])).toMatchObject({ status: "none" });
  });

  it("asks for rows when there is no card", () => {
    expect(check([])).toMatchObject({ status: "empty" });
    expect(check([], { loggedHere: 20 })).toMatchObject({ status: "none" });
  });

  it("refuses when stock under another color already holds the pieces", () => {
    const stokRows = [{ size: "Midi", warna: "_", gudang: 15, cideng: 0, tegalgubug: 0 }];
    const soldRows = [{ size: "Midi", warna: "PINK", qty: 2 }];
    const rows = [row("PINK", 12, 10), row("ABU", 8)];
    const result = check(rows, { stokRows, soldRows, limit: 20 });
    expect(result.status).toBe("blocked");
    expect(result.alasan).toContain("lebih 15 pcs");
    expect(check(rows, { stokRows, soldRows, limit: null }).status).toBe("ok");
  });

  it("refuses a color the product no longer has", () => {
    expect(check([row("BIRU", 20)]).alasan).toContain("sudah tidak ada di produk");
  });

  const batchRow = (warna, qtyKartu, qtyDitambahkan = 0) => ({
    ...row(warna, qtyKartu, qtyDitambahkan),
    fromBatch: { inStock: 20, unchecked: 20, counted: false },
  });

  it("only matches pieces that are in stock since their batch was saved", () => {
    expect(check([batchRow("PINK", 20)], { limit: 20 })).toMatchObject({
      status: "none",
      tambah: 0,
      keluar: 0,
    });
  });

  it("refuses a new batch's card with more pieces than were finished, even if nothing is added", () => {
    const result = check([batchRow("PINK", 20)], { jumlahFinance: 18 });
    expect(result.status).toBe("blocked");
    expect(result.alasan).toContain("Kalau 2 pcs itu rusak atau hilang");
    expect(check([batchRow("PINK", 18, -2)], { jumlahFinance: 18 })).toMatchObject({
      status: "ok",
      tambah: 0,
      keluar: 2,
    });
  });

  it("asks before it takes off more than finishing explains", () => {
    expect(check([batchRow("PINK", 10, -10)], { jumlahFinance: 18 })).toMatchObject({
      status: "short",
      kurang: 8,
    });
  });
});

describe("buildReconciliationRow for a batch that went into stock when it was saved", () => {
  const batchStock = [
    {
      kode: "D-01",
      batch_id: "b1",
      size: "Midi",
      warna: "PINK",
      qty: 40,
      in_stock: 40,
      unchecked: 20,
      counted: false,
      kirim_ids: ["k1"],
    },
  ];
  const build = (extra) =>
    buildReconciliationRow({
      kode: "D-01",
      size: "Midi",
      warna: "PINK",
      qtyKartu: 40,
      cardId: "c1",
      batchId: "b1",
      soldRows: [],
      stokRows: [{ size: "Midi", warna: "PINK", gudang: 20, cideng: 20, tegalgubug: 0 } as never],
      batchStock,
      ...extra,
    });

  it("adds nothing again, also after pieces were sold", () => {
    expect(build({}).qtyDitambahkan).toBe(0);
    expect(build({ stokRows: [] }).qtyDitambahkan).toBe(0);
  });

  it("38 of 40 finished takes 2 off", () => {
    expect(build({ qtyKartu: 38 }).qtyDitambahkan).toBe(-2);
    expect(build({ qtyKartu: 10, cardId: null, cmtKirimId: "k1" }).qtyDitambahkan).toBe(-20);
  });

  it("never touches what a stock count settled, or an empty row", () => {
    const counted = [{ ...batchStock[0], counted: true, unchecked: 0 }];
    expect(build({ qtyKartu: 38, batchStock: counted }).qtyDitambahkan).toBe(0);
    expect(build({ qtyKartu: 0 }).qtyDitambahkan).toBe(0);
  });

  it("an older card of the same code still adds its own pieces", () => {
    const old = build({
      cardId: "c0",
      batchId: "b0",
      qtyKartu: 12,
      stokRows: [{ size: "Midi", warna: "PINK", gudang: 40, cideng: 0, tegalgubug: 0 } as never],
    });
    expect(old).toMatchObject({ qtyDitambahkan: 12, fromBatch: null });
  });

  it("knows nothing of it before the server part is installed", () => {
    expect(build({ batchStock: [], stokRows: [] }).qtyDitambahkan).toBe(40);
  });
});
