import { describe, expect, it } from "vitest";
import { wolfis } from "./components/hppTestKit";
import { mergeSpreads } from "./extraSpread";
import { DEFAULT_HPP_FILTER } from "./store";
import {
  avgBiayaTetapTemplate,
  avgPemakaianBahan,
  biayaLainBreakdown,
  biayaTetapKalkulator,
  CONFIG_GROUPS,
  calcBiayaStudioPerBaju,
  calcTotal,
  filterAndSortHppTemplates,
  getBatchSiblingKodes,
  groupConfigRows,
  hitungBahanMulti,
  hppTargetDari,
  produksiTotalPcsByKode,
  resolveJumlahBajuStudio,
} from "./utils";

const allRows = [
  { key: "bordir", label: "Bordir", nilai: 10000 },
  { key: "jahit_midi", label: "Jahit (Midi)", nilai: 35000 },
  { key: "jahit_gamis", label: "Jahit (Gamis)", nilai: 45000 },
  { key: "plastik", label: "Plastik", nilai: 1800 },
  { key: "hangtag", label: "Hangtag", nilai: 200 },
  { key: "tali_hangtag", label: "Tali Hangtag", nilai: 100 },
  { key: "merk", label: "Merk", nilai: 200 },
  { key: "pin", label: "Pin", nilai: 2800 },
  { key: "kain_keras", label: "Kain Keras", nilai: 200 },
  { key: "kancing_satuan", label: "Kancing (per biji)", nilai: 500 },
  { key: "studio", label: "Studio Foto", nilai: 165000 },
  { key: "poin_denny", label: "Poin Denny", nilai: 10000 },
  { key: "poin_haikal", label: "Poin Haikal", nilai: 10000 },
];

describe("groupConfigRows", () => {
  it("groups all 13 seeded keys into the 4 defined categories", () => {
    const groups = groupConfigRows(allRows);
    expect(groups.map((g) => g.label)).toEqual([
      "Ongkos Jahit",
      "Bordir & Finishing",
      "Kemasan & Aksesoris",
      "Studio & Lainnya",
    ]);
  });

  it("does not drop or duplicate any row across groups", () => {
    const groups = groupConfigRows(allRows);
    const flat = groups.flatMap((g) => g.rows.map((r) => r.key));
    expect(flat.sort()).toEqual(allRows.map((r) => r.key).sort());
  });

  it("returns [] for empty input", () => {
    expect(groupConfigRows([])).toEqual([]);
  });

  it("returns [] for undefined input", () => {
    expect(groupConfigRows(undefined)).toEqual([]);
  });

  it("omits groups that have no matching rows", () => {
    const groups = groupConfigRows([{ key: "bordir", label: "Bordir", nilai: 10000 }]);
    expect(groups).toEqual([
      { label: "Bordir & Finishing", rows: [{ key: "bordir", label: "Bordir", nilai: 10000 }] },
    ]);
  });

  it("puts unrecognised keys into a defensive 'Lainnya' group instead of dropping them", () => {
    const row = { key: "biaya_baru", label: "Biaya Baru", nilai: 999 };
    const groups = groupConfigRows([row]);
    expect(groups).toEqual([{ label: "Lainnya", rows: [row] }]);
  });

  it("CONFIG_GROUPS covers exactly the 13 seeded hpp_config keys", () => {
    const allKeys = CONFIG_GROUPS.flatMap((g) => g.keys);
    expect(allKeys.sort()).toEqual(allRows.map((r) => r.key).sort());
  });
});

describe("biayaLainBreakdown — investigasi bug Poin tidak masuk Total HPP", () => {
  const fullConfig = {
    kancing_satuan: 500,
    plastik: 1800,
    hangtag: 200,
    tali_hangtag: 100,
    merk: 200,
    pin: 2800,
    kain_keras: 200,
    poin_denny: 10000,
    poin_haikal: 10000,
  };

  it("selalu menyertakan baris Poin Denny dan Poin Haikal", () => {
    const rows = biayaLainBreakdown({
      upah_jahit: 35000,
      bordir: 0,
      kancing_qty: 0,
      kancing_extra: [],
      biaya_studio: 0,
      config: fullConfig,
    });
    const poinDenny = rows.find((r) => r.label === "Poin Denny");
    const poinHaikal = rows.find((r) => r.label === "Poin Haikal");
    expect(poinDenny).toBeDefined();
    expect(poinHaikal).toBeDefined();
    expect(poinDenny!.val).toBe(10000);
    expect(poinHaikal!.val).toBe(10000);
  });

  it("memakai nilai dari config saat tersedia (bukan hardcode)", () => {
    const rows = biayaLainBreakdown({
      upah_jahit: 0,
      bordir: 0,
      kancing_qty: 0,
      kancing_extra: [],
      biaya_studio: 0,
      config: { ...fullConfig, poin_denny: 12000, poin_haikal: 8000 },
    });
    expect(rows.find((r) => r.label === "Poin Denny")!.val).toBe(12000);
    expect(rows.find((r) => r.label === "Poin Haikal")!.val).toBe(8000);
  });

  it("fallback ke 10000 hanya saat config tidak punya key tsb (undefined), bukan saat config kosong total", () => {
    const rows = biayaLainBreakdown({
      upah_jahit: 0,
      bordir: 0,
      kancing_qty: 0,
      kancing_extra: [],
      biaya_studio: 0,
      config: {},
    });
    expect(rows.find((r) => r.label === "Poin Denny")!.val).toBe(10000);
    expect(rows.find((r) => r.label === "Poin Haikal")!.val).toBe(10000);
  });

  it("TIDAK menimpa nilai 0 eksplisit dengan default 10000 (?? bukan ||)", () => {
    const rows = biayaLainBreakdown({
      upah_jahit: 0,
      bordir: 0,
      kancing_qty: 0,
      kancing_extra: [],
      biaya_studio: 0,
      config: { ...fullConfig, poin_denny: 0, poin_haikal: 0 },
    });
    expect(rows.find((r) => r.label === "Poin Denny")!.val).toBe(0);
    expect(rows.find((r) => r.label === "Poin Haikal")!.val).toBe(0);
  });

  it("menyertakan seluruh 8 komponen biaya dari Harga Dasar (bukan cuma upah/bordir/studio/kancing)", () => {
    const rows = biayaLainBreakdown({
      upah_jahit: 0,
      bordir: 0,
      kancing_qty: 0,
      kancing_extra: [],
      biaya_studio: 0,
      config: fullConfig,
    });
    const labels = rows.map((r) => r.label);
    for (const l of [
      "Plastik",
      "Hangtag",
      "Tali Hangtag",
      "Merk",
      "Pin",
      "Kain Keras",
      "Poin Denny",
      "Poin Haikal",
    ]) {
      expect(labels).toContain(l);
    }
  });
});

describe("calcTotal — Total HPP harus mencakup Poin Denny + Poin Haikal", () => {
  const config = {
    kancing_satuan: 500,
    plastik: 1800,
    hangtag: 200,
    tali_hangtag: 100,
    merk: 200,
    pin: 2800,
    kain_keras: 200,
    poin_denny: 10000,
    poin_haikal: 10000,
  };

  it("total bertambah tepat 20000 (10000+10000) saat poin diaktifkan dari 0", () => {
    const base = {
      bahanItems: [],
      upah_jahit: 0,
      bordir: 0,
      kancing_qty: 0,
      kancing_extra: [],
      biaya_studio: 0,
    };
    const withoutPoin = calcTotal({
      ...base,
      config: { ...config, poin_denny: 0, poin_haikal: 0 },
    });
    const withPoin = calcTotal({ ...base, config });
    expect(withPoin.total - withoutPoin.total).toBe(20000);
  });

  it("breakdown yang dikembalikan calcTotal menyertakan Poin (dipakai HPPForm utk Rincian HPP)", () => {
    const { breakdown } = calcTotal({
      bahanItems: [],
      upah_jahit: 0,
      bordir: 0,
      kancing_qty: 0,
      kancing_extra: [],
      biaya_studio: 0,
      config,
    });
    expect(breakdown.some((b) => b.label === "Poin Denny" && b.val === 10000)).toBe(true);
    expect(breakdown.some((b) => b.label === "Poin Haikal" && b.val === 10000)).toBe(true);
  });

  it("total = biayaKain + jumlah seluruh breakdown (tidak ada double counting)", () => {
    const bahanItems = [
      {
        qty_dipakai: "4",
        untuk_n_baju: "2",
        satuan_ukur: "yard",
        satuan: "yard",
        harga_satuan: 15000,
      },
    ];
    const result = calcTotal({
      bahanItems: bahanItems as never,
      upah_jahit: 35000,
      bordir: 10000,
      kancing_qty: 5,
      kancing_extra: [],
      biaya_studio: 9500,
      config,
    });
    const expectedTotal = Math.round(
      result.biayaKain + result.breakdown.reduce((s, b) => s + b.val, 0),
    );
    expect(result.total).toBe(expectedTotal);
    const manualBreakdownSum = result.breakdown.reduce((s, b) => s + b.val, 0);
    expect(result.total - Math.round(result.biayaKain)).toBe(manualBreakdownSum);
  });

  it("regresi: total_hpp untuk skenario khas tidak berubah setelah refactor calcTotal→biayaLainBreakdown", () => {
    const bahanItems = [
      {
        qty_dipakai: "4",
        untuk_n_baju: "2",
        satuan_ukur: "yard",
        satuan: "yard",
        harga_satuan: 15000,
      },
    ];
    const { total } = calcTotal({
      bahanItems: bahanItems as never,
      upah_jahit: 35000,
      bordir: 10000,
      kancing_qty: 5,
      kancing_extra: [],
      biaya_studio: 9500,
      config,
    });
    expect(total).toBe(112300);
  });
});

describe("getBatchSiblingKodes", () => {
  it("returns sibling kodes sharing the same batch_no as the product's most recent batch, excluding the product itself", () => {
    const batches = [
      {
        kode_produk: "D-07-OSK",
        batch_no: "PROD-20260101-111",
        created_at: "2026-01-01T00:00:00Z",
      },
      {
        kode_produk: "D-08-SFN",
        batch_no: "PROD-20260101-111",
        created_at: "2026-01-01T00:00:00Z",
      },
      {
        kode_produk: "D-09-WLF",
        batch_no: "PROD-20260101-111",
        created_at: "2026-01-01T00:00:00Z",
      },
      {
        kode_produk: "D-10-XXX",
        batch_no: "PROD-20260102-222",
        created_at: "2026-01-02T00:00:00Z",
      },
    ];
    const result = getBatchSiblingKodes(batches, "D-07-OSK");
    expect(result.sort()).toEqual(["D-08-SFN", "D-09-WLF"]);
    expect(result).not.toContain("D-07-OSK");
  });

  it("returns [] when the product has no batches at all", () => {
    const batches = [
      {
        kode_produk: "D-08-SFN",
        batch_no: "PROD-20260101-111",
        created_at: "2026-01-01T00:00:00Z",
      },
    ];
    expect(getBatchSiblingKodes(batches, "D-99-ZZZ")).toEqual([]);
  });

  it("returns [] when batches is empty or undefined", () => {
    expect(getBatchSiblingKodes([], "D-07-OSK")).toEqual([]);
    expect(getBatchSiblingKodes(undefined, "D-07-OSK")).toEqual([]);
  });

  it("returns [] when kodeProduk is falsy", () => {
    const batches = [{ kode_produk: "D-07-OSK", batch_no: "PROD-1", created_at: "2026-01-01" }];
    expect(getBatchSiblingKodes(batches, "")).toEqual([]);
    expect(getBatchSiblingKodes(batches, null)).toEqual([]);
  });

  it("when a product has multiple batches with different batch_no over time, uses only the most recent one's siblings", () => {
    const batches = [
      { kode_produk: "D-07-OSK", batch_no: "PROD-OLD", created_at: "2026-01-01T00:00:00Z" },
      { kode_produk: "D-01-AAA", batch_no: "PROD-OLD", created_at: "2026-01-01T00:00:00Z" },
      { kode_produk: "D-07-OSK", batch_no: "PROD-NEW", created_at: "2026-07-01T00:00:00Z" },
      { kode_produk: "D-02-BBB", batch_no: "PROD-NEW", created_at: "2026-07-01T00:00:00Z" },
    ];
    const result = getBatchSiblingKodes(batches, "D-07-OSK");
    expect(result).toEqual(["D-02-BBB"]);
    expect(result).not.toContain("D-01-AAA");
  });

  it("does not duplicate a sibling kode when it appears in multiple rows of the same batch_no (e.g. multiple sizes)", () => {
    const batches = [
      { kode_produk: "D-07-OSK", batch_no: "PROD-1", created_at: "2026-01-01T00:00:00Z" },
      { kode_produk: "D-08-SFN", batch_no: "PROD-1", created_at: "2026-01-01T00:00:00Z" },
      { kode_produk: "D-08-SFN", batch_no: "PROD-1", created_at: "2026-01-01T00:00:00Z" },
    ];
    const result = getBatchSiblingKodes(batches, "D-07-OSK");
    expect(result).toEqual(["D-08-SFN"]);
  });
});

describe("produksiTotalPcsByKode", () => {
  it("menjumlah semua warna & semua batch per kode (contoh Denny: merah 5 + biru 5 + hijau 5 = 15)", () => {
    const batches = [
      {
        kode_produk: "D-01",
        sizes: [
          {
            size: "Midi",
            warna: [
              { warna: "MERAH", qty: 5 },
              { warna: "BIRU", qty: 5 },
              { warna: "HIJAU", qty: 5 },
            ],
          },
        ],
      },
    ];
    expect(produksiTotalPcsByKode(batches)).toEqual({ "D-01": 15 });
  });

  it("menggabungkan beberapa batch terpisah untuk kode yang sama", () => {
    const batches = [
      { kode_produk: "D-01", sizes: [{ size: "Midi", warna: [{ warna: "MERAH", qty: 10 }] }] },
      { kode_produk: "D-01", sizes: [{ size: "Gamis", warna: [{ warna: "MERAH", qty: 5 }] }] },
    ];
    expect(produksiTotalPcsByKode(batches)).toEqual({ "D-01": 15 });
  });

  it("mengabaikan batch tanpa kode_produk", () => {
    expect(
      produksiTotalPcsByKode([
        { sizes: [{ size: "Midi", warna: [{ warna: "M", qty: 5 } as never] } as never] },
      ]),
    ).toEqual({});
  });

  it("array/undefined kosong -> object kosong", () => {
    expect(produksiTotalPcsByKode([])).toEqual({});
    expect(produksiTotalPcsByKode(undefined)).toEqual({});
  });
});

describe("resolveJumlahBajuStudio", () => {
  it("input manual TIDAK kosong -> pakai itu, abaikan total produksi", () => {
    expect(resolveJumlahBajuStudio("20", 15)).toBe(20);
  });
  it("input kosong -> fallback ke total produksi", () => {
    expect(resolveJumlahBajuStudio("", 15)).toBe(15);
  });
  it("input kosong & produksi juga 0/undefined -> 0", () => {
    expect(resolveJumlahBajuStudio("", 0)).toBe(0);
    expect(resolveJumlahBajuStudio("", undefined)).toBe(0);
  });
  it("input manual '0' (string) tetap dipakai sbg 0, bukan fallback ke produksi", () => {
    expect(resolveJumlahBajuStudio("0", 15)).toBe(0);
  });
});

describe("calcBiayaStudioPerBaju", () => {
  it("pakai input manual kalau ada", () => {
    expect(calcBiayaStudioPerBaju("10", 15, 100000)).toBe(10000);
  });
  it("fallback ke total produksi kalau input kosong", () => {
    expect(calcBiayaStudioPerBaju("", 15, 100000)).toBe(6667);
  });
  it("keduanya 0/kosong -> 0 (hindari div-by-zero)", () => {
    expect(calcBiayaStudioPerBaju("", 0, 100000)).toBe(0);
  });
});

describe("filterAndSortHppTemplates", () => {
  const TEMPLATES = [
    { id: "1", kode_produk: "D-01-OSK", total_hpp: 80000 },
    { id: "2", kode_produk: "D-02-SFN", total_hpp: 120000 },
    { id: "3", kode_produk: "D-03-KTN", total_hpp: 60000 },
  ];
  const PRODUCTS = [
    { kode: "D-01-OSK", bahan: "Ceruti Babydoll" },
    { kode: "D-02-SFN", bahan: "Katun Jepang" },
    { kode: "D-03-KTN", bahan: "Ceruti Armani" },
  ];

  it("tanpa filter aktif: default sort 'terbaru' mengikuti urutan produk resmi dari `products` (permintaan Denny 2026-08)", () => {
    const result = filterAndSortHppTemplates(TEMPLATES as never, DEFAULT_HPP_FILTER, {
      products: PRODUCTS,
    });
    expect(result.map((t) => t.id)).toEqual(["1", "2", "3"]);
  });

  it("default sort 'terbaru' BUKAN alfabet kode — urutan murni ikut posisi di `products`", () => {
    const reordered = [{ kode: "D-03-KTN" }, { kode: "D-02-SFN" }, { kode: "D-01-OSK" }];
    const result = filterAndSortHppTemplates(TEMPLATES as never, DEFAULT_HPP_FILTER, {
      products: reordered,
    });
    expect(result.map((t) => t.id)).toEqual(["3", "2", "1"]);
  });

  it("template yang kode_produk-nya sudah tidak ada di `products` ditaruh paling akhir, tiebreak alfabet", () => {
    const partialProducts = [{ kode: "D-02-SFN" }];
    const result = filterAndSortHppTemplates(TEMPLATES as never, DEFAULT_HPP_FILTER, {
      products: partialProducts,
    });
    expect(result.map((t) => t.id)).toEqual(["2", "1", "3"]);
  });

  it("sort kode-za (opsi manual, bukan default lagi)", () => {
    const filter = { ...DEFAULT_HPP_FILTER, sort: "kode-za" };
    const result = filterAndSortHppTemplates(TEMPLATES as never, filter, { products: PRODUCTS });
    expect(result.map((t) => t.id)).toEqual(["3", "2", "1"]);
  });

  it("search cocok kode_produk", () => {
    const result = filterAndSortHppTemplates(TEMPLATES as never, DEFAULT_HPP_FILTER, {
      products: PRODUCTS,
      search: "D-02",
    });
    expect(result.map((t) => t.id)).toEqual(["2"]);
  });

  it("search cocok bahan produk (join via products, case-insensitive)", () => {
    const result = filterAndSortHppTemplates(TEMPLATES as never, DEFAULT_HPP_FILTER, {
      products: PRODUCTS,
      search: "ceruti",
    });
    expect(result.map((t) => t.id).sort()).toEqual(["1", "3"]);
  });

  it("search tidak match: kosong", () => {
    const result = filterAndSortHppTemplates(TEMPLATES as never, DEFAULT_HPP_FILTER, {
      products: PRODUCTS,
      search: "zzz",
    });
    expect(result).toEqual([]);
  });

  it("search tidak error saat products kosong/tidak ada", () => {
    const result = filterAndSortHppTemplates(TEMPLATES as never, DEFAULT_HPP_FILTER, {
      search: "D-01",
    });
    expect(result.map((t) => t.id)).toEqual(["1"]);
  });

  it("filter rentang Total HPP", () => {
    const filter = { ...DEFAULT_HPP_FILTER, hppMin: "70000", hppMax: "100000" };
    const result = filterAndSortHppTemplates(TEMPLATES as never, filter, { products: PRODUCTS });
    expect(result.map((t) => t.id)).toEqual(["1"]);
  });

  it("sort kode-az", () => {
    const filter = { ...DEFAULT_HPP_FILTER, sort: "kode-az" };
    const result = filterAndSortHppTemplates(TEMPLATES as never, filter, { products: PRODUCTS });
    expect(result.map((t) => t.id)).toEqual(["1", "2", "3"]);
  });

  it("sort hpp-tertinggi", () => {
    const filter = { ...DEFAULT_HPP_FILTER, sort: "hpp-tertinggi" };
    const result = filterAndSortHppTemplates(TEMPLATES as never, filter, { products: PRODUCTS });
    expect(result.map((t) => t.id)).toEqual(["2", "1", "3"]);
  });

  it("sort hpp-terendah", () => {
    const filter = { ...DEFAULT_HPP_FILTER, sort: "hpp-terendah" };
    const result = filterAndSortHppTemplates(TEMPLATES as never, filter, { products: PRODUCTS });
    expect(result.map((t) => t.id)).toEqual(["3", "1", "2"]);
  });

  it("templates null/undefined tidak error", () => {
    expect(filterAndSortHppTemplates(null, DEFAULT_HPP_FILTER, {})).toEqual([]);
    expect(filterAndSortHppTemplates(undefined, DEFAULT_HPP_FILTER, {})).toEqual([]);
  });
});

describe("Kalkulator harga maksimal bahan", () => {
  const tpls = [
    {
      kancing_qty: 4,
      biaya_studio: 4000,
      bahan_items: [
        { jenis: "motif", satuan: "yard", qty_per_baju: 1.5, harga_satuan: 40000 },
        { jenis: "tambahan", satuan: "yard", qty_per_baju: 2, harga_satuan: 20000 },
      ],
    },
    {
      kancing_qty: 6,
      biaya_studio: 2000,
      bahan_items: [
        { jenis: "motif", satuan: "yard", qty_per_baju: 2.5, harga_satuan: 30000 },
        { jenis: "tambahan", satuan: "kg", qty_per_baju: 1, harga_satuan: 99999 },
        { jenis: "motif", satuan: "yard", qty_per_baju: 0, harga_satuan: 1 },
      ],
    },
  ];

  it("avgPemakaianBahan: motif vs polos, hanya yard & qty>0", () => {
    const r = avgPemakaianBahan(tpls as never);
    expect(r.motif).toEqual({ n: 2, avg: 2, min: 1.5, max: 2.5, avgHarga: 35000 });
    expect(r.polos).toMatchObject({ n: 1, avg: 2, avgHarga: 20000 });
    expect(avgPemakaianBahan([])).toEqual({ motif: null, polos: null });
    expect(avgPemakaianBahan(null)).toEqual({ motif: null, polos: null });
  });

  it("avgPemakaianBahan: gelar tambahan satu kode nggak ikut dihitung", () => {
    const item = { ...wolfis, qty_per_baju: 0.75 };
    const extra = { ...wolfis, qty_dipakai: 4, untuk_n_baju: 2, qty_per_baju: 2, subtotal: 30000 };
    const other = { ...extra, nama_bahan: "Katun" };
    const withExtra = [{ bahan_items: mergeSpreads([item], [extra, other]) }];
    expect(avgPemakaianBahan(withExtra as never)).toEqual(
      avgPemakaianBahan([{ bahan_items: [item] }] as never),
    );
  });

  it("avgBiayaTetapTemplate: rata-rata kancing & studio; default tanpa template", () => {
    expect(avgBiayaTetapTemplate(tpls as never)).toEqual({ kancingQty: 5, biayaStudio: 3000 });
    expect(avgBiayaTetapTemplate([])).toEqual({ kancingQty: 4, biayaStudio: 0 });
  });

  it("biayaTetapKalkulator: upah per model dari Harga Dasar + komponen tetap, tanpa duplikasi", () => {
    const cfg = {
      jahit_gamis: 45000,
      jahit_midi: 35000,
      kancing_satuan: 500,
      plastik: 1800,
      hangtag: 200,
      tali_hangtag: 100,
      merk: 200,
      pin: 2800,
      kain_keras: 200,
      poin_denny: 5000,
      poin_haikal: 5000,
    };
    const g = biayaTetapKalkulator({ tipe: "gamis", config: cfg, templates: tpls } as never);
    const m = biayaTetapKalkulator({ tipe: "midi", config: cfg, templates: tpls } as never);
    expect(g.total - m.total).toBe(10000);
    expect(g.total).toBe(45000 + 3000 + 2500 + 15300);
    expect(g.rows.find((r) => r.label === "Upah Jahit")!.val).toBe(45000);
  });

  it("hppTargetDari: mode jual (margin) dan mode hpp; kosong -> 0", () => {
    expect(hppTargetDari({ mode: "jual", hargaJual: 300000, marginPct: 40 })).toBe(180000);
    expect(hppTargetDari({ mode: "hpp", hppTarget: 160000 })).toBe(160000);
    expect(hppTargetDari({ mode: "jual", hargaJual: "", marginPct: 40 })).toBe(0);
  });

  it("hitungBahanMulti: 2 bahan — polos diketahui, motif dicari", () => {
    const r = hitungBahanMulti({
      hppMaks: 180000,
      biayaTetap: 62300,
      rows: [
        { cari: true, pakai: 1.65, harga: 0 },
        { cari: false, pakai: 1.74, harga: 24000 },
      ],
    });
    expect(r).toMatchObject({
      tipe: "cari",
      sisa: 117700,
      bahanDiketahui: 41760,
      budgetCari: 75940,
      over: false,
      hargaMaksPerYard: 46024,
    });
  });

  it("hitungBahanMulti: beberapa bahan dicari berbagi satu harga per yard", () => {
    const r = hitungBahanMulti({
      hppMaks: 100000,
      biayaTetap: 0,
      rows: [{ cari: true, pakai: 1 } as never, { cari: true, pakai: 3 } as never],
    });
    expect((r as any).hargaMaksPerYard).toBe(25000);
  });

  it("hitungBahanMulti: tanpa bahan dicari -> mode cek (sisa / lebih)", () => {
    const ok = hitungBahanMulti({
      hppMaks: 150000,
      biayaTetap: 60000,
      rows: [{ cari: false, pakai: 2, harga: 30000 }],
    });
    expect(ok).toMatchObject({ tipe: "cek", selisih: 30000, over: false });
    const lebih = hitungBahanMulti({
      hppMaks: 100000,
      biayaTetap: 60000,
      rows: [{ cari: false, pakai: 2, harga: 30000 }],
    });
    expect(lebih).toMatchObject({ tipe: "cek", selisih: -20000, over: true });
  });

  it("hitungBahanMulti: bahan lain + biaya tetap melebihi target -> over, harga 0", () => {
    const r = hitungBahanMulti({
      hppMaks: 100000,
      biayaTetap: 60000,
      rows: [{ cari: true, pakai: 1 } as never, { cari: false, pakai: 2, harga: 30000 }],
    });
    expect(r).toMatchObject({ over: true, hargaMaksPerYard: 0 });
  });

  it("hitungBahanMulti: target kosong / pemakaian 0 / tanpa baris -> null", () => {
    expect(
      hitungBahanMulti({ hppMaks: 0, biayaTetap: 0, rows: [{ cari: true, pakai: 1 } as never] }),
    ).toBeNull();
    expect(
      hitungBahanMulti({ hppMaks: 1000, biayaTetap: 0, rows: [{ cari: true, pakai: 0 } as never] }),
    ).toBeNull();
    expect(hitungBahanMulti({ hppMaks: 1000, biayaTetap: 0, rows: [] })).toBeNull();
  });
});

describe("Aksesoris lain (kancing_extra) — satuan & label (Denny 2026-10-15)", () => {
  it("renda 30 cm x 500/cm ditambahkan ke biaya & label menyebut satuan", () => {
    const rows = biayaLainBreakdown({
      upah_jahit: 0,
      bordir: 0,
      kancing_qty: 0,
      biaya_studio: 0,
      config: {},
      kancing_extra: [{ label: "Renda", qty: 30, satuan: "cm", harga_per: 500 }],
    });
    const r = rows.find((x) => x.label.startsWith("Renda"));
    expect(r!.val).toBe(15000);
    expect(r!.label).toContain("30 cm");
  });
  it("data lama tanpa satuan tetap terbaca sebagai biji", () => {
    const rows = biayaLainBreakdown({
      upah_jahit: 0,
      bordir: 0,
      kancing_qty: 0,
      biaya_studio: 0,
      config: {},
      kancing_extra: [{ label: "Kancing emas", qty: 2, harga_per: 1000 }],
    });
    expect(rows.find((x) => x.label.startsWith("Kancing emas"))!.label).toContain("2 biji");
  });
  it("calcTotal menjumlahkan aksesoris ke total", () => {
    const base = {
      bahanItems: [],
      upah_jahit: 0,
      bordir: 0,
      kancing_qty: 0,
      biaya_studio: 0,
      config: {},
    };
    const a = calcTotal({ ...base, kancing_extra: [] }).total;
    const b = calcTotal({
      ...base,
      kancing_extra: [{ label: "Renda", qty: 10, satuan: "cm", harga_per: 700 }],
    }).total;
    expect(b - a).toBe(7000);
  });
});
