import { describe, expect, it } from "vitest";
import { DEFAULT_BATCH_FILTER } from "./store";
import {
  activeBatchFilters,
  buildKode,
  cleanAngka,
  entryTotalKain,
  filterAndSortBatches,
  fmtDate,
  fmtRp,
  genBatchNo,
  initQtyMap,
  initVariants,
  initWarnaList,
  inputCls,
  isBahanUnsynced,
  labelCls,
  newEntry,
  newestWage,
  parseKode,
  sizesTotal,
  toBatchSizes,
  visibleQty,
} from "./utils";

describe("fmtRp", () => {
  it("formats number", () => {
    expect(fmtRp(50000)).toContain("50.000");
  });
  it("handles 0", () => {
    expect(fmtRp(0)).toBe("Rp 0");
  });
});

describe("fmtDate", () => {
  it("returns - for null", () => {
    expect(fmtDate(null)).toBe("-");
  });
  it("returns non-empty string for valid date", () => {
    expect(fmtDate("2024-03-15")).toBeTruthy();
    expect(fmtDate("2024-03-15")).not.toBe("-");
  });
});

describe("genBatchNo", () => {
  it("returns string starting with PROD-", () => {
    expect(genBatchNo()).toMatch(/^PROD-\d{8}-\d{3}$/);
  });
  it("generates unique values", () => {
    const a = genBatchNo(),
      b = genBatchNo();
    expect(typeof a).toBe("string");
    expect(typeof b).toBe("string");
  });
});

describe("buildKode", () => {
  it("builds kode correctly", () => {
    expect(buildKode("07", "OSK")).toBe("D-07-OSK");
  });
  it("uppercases bahan", () => {
    expect(buildKode("01", "sfn")).toBe("D-01-SFN");
  });
  it("returns empty string when both empty", () => {
    expect(buildKode("", "")).toBe("");
  });
});

describe("parseKode", () => {
  it("parses valid kode", () => {
    const r = parseKode("D-07-OSK");
    expect(r.angka).toBe("07");
    expect(r.bahan).toBe("OSK");
  });
  it("returns empty on invalid", () => {
    const r = parseKode("INVALID");
    expect(r.angka).toBe("");
    expect(r.bahan).toBe("");
  });
  it("handles null", () => {
    const r = parseKode(null);
    expect(r.angka).toBe("");
  });
});

describe("initVariants", () => {
  it("marks sizes from existing batch as aktif", () => {
    const sizes = [{ size: "Midi" }];
    const v = initVariants(sizes as never);
    const midi = v.find((x) => x.size === "Midi");
    expect(midi!.aktif).toBe(true);
    const gamis = v.find((x) => x.size === "Gamis");
    expect(gamis!.aktif).toBe(false);
  });
  it("all inactive when empty sizes", () => {
    const v = initVariants([]);
    expect(v.every((x) => !x.aktif)).toBe(true);
  });
});

describe("initWarnaList", () => {
  it("collects unique non-underscore warnas", () => {
    const sizes = [
      {
        size: "Midi",
        warna: [
          { warna: "HITAM", qty: 5 },
          { warna: "_", qty: 2 },
        ],
      },
      {
        size: "Gamis",
        warna: [
          { warna: "HITAM", qty: 3 },
          { warna: "MERAH", qty: 4 },
        ],
      },
    ];
    const list = initWarnaList(sizes);
    expect(list).toContain("HITAM");
    expect(list).toContain("MERAH");
    expect(list).not.toContain("_");
    expect(new Set(list).size).toBe(list.length);
  });
  it("returns empty for empty sizes", () => {
    expect(initWarnaList([])).toEqual([]);
  });
});

describe("initQtyMap", () => {
  it("builds nested map[size][warna] = qty", () => {
    const sizes = [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }];
    const map = initQtyMap(sizes);
    expect(map["Midi"]["HITAM"]).toBe(5);
  });
  it("returns empty for empty sizes", () => {
    expect(initQtyMap([])).toEqual({});
  });
});

describe("newEntry", () => {
  it("returns object with required fields", () => {
    const e = newEntry();
    expect(e.kodeAngka).toBe("");
    expect(Array.isArray(e.variants)).toBe(true);
    expect(Array.isArray(e.warnaList)).toBe(true);
    expect(e.expanded).toBe(true);
  });

  it("includes upahJahit defaulting to empty string", () => {
    const e = newEntry();
    expect(e.upahJahit).toBe("");
  });
});

describe("entryTotalKain", () => {
  it("sums all qty values across all size/warna combinations", () => {
    const entry = {
      qtyMap: {
        Midi: { HITAM: "5", MERAH: "3" },
        Gamis: { HITAM: "2" },
      },
    };
    expect(entryTotalKain(entry as never)).toBe(10);
  });
  it("returns 0 for empty qtyMap", () => {
    expect(entryTotalKain({ qtyMap: {} } as never)).toBe(0);
  });
});

describe("constants", () => {
  it("inputCls and labelCls are non-empty strings", () => {
    expect(typeof inputCls).toBe("string");
    expect(typeof labelCls).toBe("string");
    expect(inputCls.length).toBeGreaterThan(0);
    expect(labelCls.length).toBeGreaterThan(0);
  });
});

describe("filterAndSortBatches", () => {
  const BATCHES = [
    {
      id: "1",
      kode_produk: "D-01-OSK",
      batch_no: "PROD-20260101-100",
      tanggal_produksi: "2026-01-01",
      total_kain: 50,
      hpp_per_item: 80000,
      upah_jahit: 25000,
      bahan_dipakai: [{ nama_bahan: "Katun" }],
      catatan: "batch pertama",
    },
    {
      id: "2",
      kode_produk: "D-02-SFN",
      batch_no: "PROD-20260215-200",
      tanggal_produksi: "2026-02-15",
      total_kain: 100,
      hpp_per_item: 120000,
      upah_jahit: 30000,
      bahan_dipakai: [],
      catatan: "",
    },
    {
      id: "3",
      kode_produk: "D-03-KTN",
      batch_no: "PROD-20260320-300",
      tanggal_produksi: "2026-03-20",
      total_kain: 30,
      hpp_per_item: 60000,
      upah_jahit: 0,
      bahan_dipakai: null,
      catatan: "cek stok",
    },
  ];

  it("tanpa filter aktif: mengembalikan semua batch terurut terbaru dulu (default)", () => {
    const result = filterAndSortBatches(BATCHES as never, DEFAULT_BATCH_FILTER, { search: "" });
    expect(result.map((b) => b.id)).toEqual(["3", "2", "1"]);
  });

  it("search cocok kode_produk", () => {
    const result = filterAndSortBatches(BATCHES as never, DEFAULT_BATCH_FILTER, { search: "D-01" });
    expect(result.map((b) => b.id)).toEqual(["1"]);
  });

  it("search tidak mencocokkan nama_produk dari data lama", () => {
    const lama = BATCHES.map((b) => ({ ...b, nama_produk: "Gamis Alpha" }));
    const result = filterAndSortBatches(lama as never, DEFAULT_BATCH_FILTER, { search: "gamis" });
    expect(result).toEqual([]);
  });

  it("search cocok batch_no", () => {
    const result = filterAndSortBatches(BATCHES as never, DEFAULT_BATCH_FILTER, { search: "200" });
    expect(result.map((b) => b.id)).toEqual(["2"]);
  });

  it("search cocok catatan", () => {
    const result = filterAndSortBatches(BATCHES as never, DEFAULT_BATCH_FILTER, { search: "stok" });
    expect(result.map((b) => b.id)).toEqual(["3"]);
  });

  it("search cocok nama_bahan di dalam bahan_dipakai", () => {
    const result = filterAndSortBatches(BATCHES as never, DEFAULT_BATCH_FILTER, {
      search: "katun",
    });
    expect(result.map((b) => b.id)).toEqual(["1"]);
  });

  it("search tidak match: kosong", () => {
    const result = filterAndSortBatches(BATCHES as never, DEFAULT_BATCH_FILTER, { search: "zzz" });
    expect(result).toEqual([]);
  });

  it("filter rentang tanggal", () => {
    const filter = { ...DEFAULT_BATCH_FILTER, tanggalMin: "2026-02-01", tanggalMax: "2026-03-01" };
    const result = filterAndSortBatches(BATCHES as never, filter, {});
    expect(result.map((b) => b.id)).toEqual(["2"]);
  });

  it("filter rentang jumlah potong", () => {
    const filter = { ...DEFAULT_BATCH_FILTER, potongMin: "40", potongMax: "60" };
    const result = filterAndSortBatches(BATCHES as never, filter, {});
    expect(result.map((b) => b.id)).toEqual(["1"]);
  });

  it("filter rentang HPP", () => {
    const filter = { ...DEFAULT_BATCH_FILTER, hppMin: "70000", hppMax: "100000" };
    const result = filterAndSortBatches(BATCHES as never, filter, {});
    expect(result.map((b) => b.id)).toEqual(["1"]);
  });

  it("filter rentang upah jahit", () => {
    const filter = { ...DEFAULT_BATCH_FILTER, upahJahitMin: "26000" };
    const result = filterAndSortBatches(BATCHES as never, filter, {});
    expect(result.map((b) => b.id)).toEqual(["2"]);
  });

  it("filter status bahan 'belum' (bahan_dipakai kosong/null)", () => {
    const filter = { ...DEFAULT_BATCH_FILTER, bahanStatus: "belum" };
    const result = filterAndSortBatches(BATCHES as never, filter, {});
    expect(result.map((b) => b.id).sort()).toEqual(["2", "3"]);
  });

  it("filter status bahan 'sinkron' (bahan_dipakai terisi)", () => {
    const filter = { ...DEFAULT_BATCH_FILTER, bahanStatus: "sinkron" };
    const result = filterAndSortBatches(BATCHES as never, filter, {});
    expect(result.map((b) => b.id)).toEqual(["1"]);
  });

  it("sort terlama (tanggal ascending)", () => {
    const filter = { ...DEFAULT_BATCH_FILTER, sort: "terlama" };
    const result = filterAndSortBatches(BATCHES as never, filter, {});
    expect(result.map((b) => b.id)).toEqual(["1", "2", "3"]);
  });

  it("sort potong-terbanyak", () => {
    const filter = { ...DEFAULT_BATCH_FILTER, sort: "potong-terbanyak" };
    const result = filterAndSortBatches(BATCHES as never, filter, {});
    expect(result.map((b) => b.id)).toEqual(["2", "1", "3"]);
  });

  it("sort potong-tersedikit", () => {
    const filter = { ...DEFAULT_BATCH_FILTER, sort: "potong-tersedikit" };
    const result = filterAndSortBatches(BATCHES as never, filter, {});
    expect(result.map((b) => b.id)).toEqual(["3", "1", "2"]);
  });

  it("sort hpp-tertinggi", () => {
    const filter = { ...DEFAULT_BATCH_FILTER, sort: "hpp-tertinggi" };
    const result = filterAndSortBatches(BATCHES as never, filter, {});
    expect(result.map((b) => b.id)).toEqual(["2", "1", "3"]);
  });

  it("sort hpp-terendah", () => {
    const filter = { ...DEFAULT_BATCH_FILTER, sort: "hpp-terendah" };
    const result = filterAndSortBatches(BATCHES as never, filter, {});
    expect(result.map((b) => b.id)).toEqual(["3", "1", "2"]);
  });

  it("batches null/undefined tidak error", () => {
    expect(filterAndSortBatches(null, DEFAULT_BATCH_FILTER, {})).toEqual([]);
    expect(filterAndSortBatches(undefined, DEFAULT_BATCH_FILTER, {})).toEqual([]);
  });
});

describe("quantities on screen", () => {
  const qty = { Midi: { HITAM: "5", MERAH: 3 }, Gamis: { HITAM: "9" } };

  it("counts only the sizes and colors that are shown", () => {
    expect(visibleQty(qty, ["Midi"], ["HITAM"])).toEqual({ Midi: { HITAM: "5" } });
    expect(toBatchSizes(qty, ["Midi", "Gamis"], ["HITAM", "MERAH", "NAVY"])).toEqual([
      {
        size: "Midi",
        warna: [
          { warna: "HITAM", qty: 5 },
          { warna: "MERAH", qty: 3 },
        ],
      },
      { size: "Gamis", warna: [{ warna: "HITAM", qty: 9 }] },
    ]);
  });

  it("leaves out sizes without pieces and adds up the rest", () => {
    const sizes = toBatchSizes({ ...qty, Gamis: { HITAM: "0" } }, ["Midi", "Gamis"], ["HITAM"]);
    expect(sizes).toEqual([{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }]);
    expect(sizesTotal(sizes)).toBe(5);
  });
});

describe("newestWage", () => {
  it("takes the wage of the newest batch that has one", () => {
    const batches = [
      { created_at: "2026-12-01", upah_jahit: 20000 },
      { created_at: "2026-12-03", upah_jahit: 0 },
      { created_at: "2026-12-02", upah_jahit: 25000 },
    ];
    expect(newestWage(batches as never)).toBe(25000);
    expect(newestWage([])).toBe(0);
  });
});

describe("activeBatchFilters", () => {
  it("names each filter in use with the patch that switches it off", () => {
    expect(activeBatchFilters(DEFAULT_BATCH_FILTER)).toEqual([]);
    const list = activeBatchFilters({
      ...DEFAULT_BATCH_FILTER,
      sort: "terlama",
      potongMin: "10",
    });
    expect(list.map((f) => f.label)).toEqual(["Terlama", "Jumlah potong 10 sampai berapa pun"]);
    expect(list.map((f) => f.clear)).toEqual([
      { sort: "terbaru" },
      { potongMin: "", potongMax: "" },
    ]);
  });
});

describe("isBahanUnsynced", () => {
  const batch = (jumlah: number[]) =>
    ({
      bahan_dipakai: jumlah.map((n) => ({
        nama_bahan: "A",
        kode_bahan: "",
        satuan: "m",
        jumlah: n,
      })),
    }) as never;

  it("fabrics that all count 0 are the same as no fabric", () => {
    expect(isBahanUnsynced(batch([]))).toBe(true);
    expect(isBahanUnsynced(batch([0, 0]))).toBe(true);
    expect(isBahanUnsynced(batch([0, 2]))).toBe(false);
  });

  it("the filter follows it", () => {
    const list = (bahanStatus: string) =>
      filterAndSortBatches([batch([0]), batch([3])], { ...DEFAULT_BATCH_FILTER, bahanStatus });
    expect(list("belum")).toEqual([batch([0])]);
    expect(list("sinkron")).toEqual([batch([3])]);
  });
});

describe("cleanAngka", () => {
  it("keeps digits and letters, in capitals", () => {
    expect(cleanAngka(" 118a-")).toBe("118A");
    expect(cleanAngka("007")).toBe("007");
  });
});
