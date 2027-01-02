import { describe, expect, it } from "vitest";
import {
  ALL_LOC,
  applyOverflowPlan,
  buildChanged,
  buildOverflowChanges,
  bukuCompare,
  bukuKey,
  bukuRow,
  bukuSeharusnyaForLoc,
  bukuSummary,
  CYCLE_COUNT_FREQUENCY_DAYS,
  computeDueList,
  computeSizeCount,
  countedRowsToMap,
  daysSince,
  dikerjakanKey,
  dueLabel,
  fillMissingStokRows,
  isRiskyUncounted,
  isSyntheticStokId,
  kodeNum,
  LOCS,
  parseCount,
  parseSyntheticStokId,
  pendingPlaceholderRow,
  pendingWarnaPcs,
  productLocTotal,
  productStatus,
  SIZE_COLORS,
  SIZE_ORDER,
  sortProductsTerbaru,
  sortRows,
  stillDue,
  stockFirst,
  stokAllTotal,
  syntheticStokId,
  takeRejectsOff,
} from "./utils";

describe("LOCS", () => {
  // Ngorder = stok tersendiri (dibawa keliling toko), diisi langsung sama
  // seperti Gudang — lihat previewOverflow/handleSubmit di StokOpnamePage.jsx
  // (tidak pernah auto-ambil dari lokasi lain utk ngorder).
  it("memiliki 4 entri: gudang, cideng, tegalgubug, ngorder", () => {
    expect(LOCS).toHaveLength(4);
    expect(LOCS.map((l) => l.key)).toEqual(["gudang", "cideng", "tegalgubug", "ngorder"]);
  });
});

describe("SIZE_ORDER", () => {
  it("memiliki urutan yang benar untuk 4 size", () => {
    expect(SIZE_ORDER["Midi"]).toBeLessThan(SIZE_ORDER["Midi Jumbo"]);
    expect(SIZE_ORDER["Midi Jumbo"]).toBeLessThan(SIZE_ORDER["Gamis"]);
    expect(SIZE_ORDER["Gamis"]).toBeLessThan(SIZE_ORDER["Gamis Jumbo"]);
  });
});

describe("sortRows", () => {
  it("mengurutkan berdasarkan SIZE_ORDER lalu warna (alphabetical)", () => {
    const rows = [
      { size: "Gamis", warna: "MERAH" },
      { size: "Midi", warna: "HITAM" },
      { size: "Gamis", warna: "HITAM" },
      { size: "Midi", warna: "PUTIH" },
    ];
    const sorted = sortRows(rows);
    expect(sorted[0]).toMatchObject({ size: "Midi", warna: "HITAM" });
    expect(sorted[1]).toMatchObject({ size: "Midi", warna: "PUTIH" });
    expect(sorted[2]).toMatchObject({ size: "Gamis", warna: "HITAM" });
    expect(sorted[3]).toMatchObject({ size: "Gamis", warna: "MERAH" });
  });

  it("tidak memutasi array asli", () => {
    const rows = [
      { size: "Gamis", warna: "A" },
      { size: "Midi", warna: "B" },
    ];
    const original = [...rows];
    sortRows(rows);
    expect(rows).toEqual(original);
  });

  it("size tidak dikenal mendapat order 99 (ditaruh paling akhir)", () => {
    const rows = [
      { size: "Unknown", warna: "A" },
      { size: "Midi", warna: "B" },
    ];
    const sorted = sortRows(rows);
    expect(sorted[0].size).toBe("Midi");
    expect(sorted[1].size).toBe("Unknown");
  });
});

describe("kodeNum", () => {
  it("mengekstrak angka dari kode format D-{n}-{bahan}", () => {
    expect(kodeNum("D-07-OSK")).toBe(7);
    expect(kodeNum("D-123-SFN")).toBe(123);
  });

  it("mengembalikan 0 untuk format tidak valid atau null", () => {
    expect(kodeNum("X-01-OSK")).toBe(0);
    expect(kodeNum("")).toBe(0);
    expect(kodeNum(null)).toBe(0);
    expect(kodeNum(undefined)).toBe(0);
  });
});

describe("sortProductsTerbaru", () => {
  it("mengurutkan created_at desc (terbaru dulu)", () => {
    const products = [
      { kode: "A", created_at: "2026-01-01" },
      { kode: "B", created_at: "2026-03-01" },
      { kode: "C", created_at: "2026-02-01" },
    ];
    const sorted = sortProductsTerbaru(products);
    expect(sorted.map((p) => p.kode)).toEqual(["B", "C", "A"]);
  });

  it("tiebreak urutan kode (pakai angka) kalau created_at sama", () => {
    const products = [
      { kode: "D-10", created_at: "2026-03-01" },
      { kode: "D-9", created_at: "2026-03-01" },
    ];
    const sorted = sortProductsTerbaru(products);
    expect(sorted.map((p) => p.kode)).toEqual(["D-9", "D-10"]);
  });

  it("produk tanpa created_at tidak crash (fallback string kosong, ditaruh paling akhir)", () => {
    const products = [{ kode: "A", created_at: "2026-01-01" }, { kode: "B" }];
    const sorted = sortProductsTerbaru(products);
    expect(sorted.map((p) => p.kode)).toEqual(["A", "B"]);
  });

  it("tidak memutasi array asli", () => {
    const products = [
      { kode: "A", created_at: "2026-01-01" },
      { kode: "B", created_at: "2026-02-01" },
    ];
    const original = [...products];
    sortProductsTerbaru(products);
    expect(products).toEqual(original);
  });
});

describe("SIZE_COLORS", () => {
  it("memiliki warna untuk semua 5 size (termasuk Super Jumbo, permintaan Denny 2026-09)", () => {
    expect(SIZE_COLORS["Midi"]).toBeTypeOf("string");
    expect(SIZE_COLORS["Midi Jumbo"]).toBeTypeOf("string");
    expect(SIZE_COLORS["Gamis"]).toBeTypeOf("string");
    expect(SIZE_COLORS["Gamis Jumbo"]).toBeTypeOf("string");
    expect(SIZE_COLORS["Super Jumbo"]).toBeTypeOf("string");
  });
});

describe("dikerjakanKey", () => {
  it("menggabungkan kode dan size dengan separator | (TANPA warna — semua warna digabung)", () => {
    expect(dikerjakanKey("D-01-OSK", "Midi")).toBe("D-01-OSK|Midi");
  });

  it("kode+size yang sama selalu hasilkan key yang sama, apapun warnanya (sengaja digabung)", () => {
    expect(dikerjakanKey("D-02-OSK", "Gamis")).toBe(dikerjakanKey("D-02-OSK", "Gamis"));
  });
});

describe("syntheticStokId / isSyntheticStokId / parseSyntheticStokId", () => {
  it("membuat id sintetik yang bisa dideteksi & di-decode balik", () => {
    const id = syntheticStokId("D-33-POL", "Midi", "_");
    expect(isSyntheticStokId(id)).toBe(true);
    expect(parseSyntheticStokId(id)).toEqual({ kode: "D-33-POL", size: "Midi", warna: "_" });
  });

  it("id nyata (uuid) TIDAK dianggap sintetik", () => {
    const realId = "550e8400-e29b-41d4-a716-446655440000";
    expect(isSyntheticStokId(realId)).toBe(false);
    expect(parseSyntheticStokId(realId)).toBeNull();
  });

  it("isSyntheticStokId aman untuk id null/undefined/non-string", () => {
    expect(isSyntheticStokId(null)).toBe(false);
    expect(isSyntheticStokId(undefined)).toBe(false);
    expect(isSyntheticStokId(123)).toBe(false);
  });
});

describe("fillMissingStokRows", () => {
  const product = {
    kode: "D-33-POL",
    warna: ["HITAM", "MERAH"],
    variants: [{ size: "Midi" }, { size: "Gamis" }],
  };

  it("baris kosong sama sekali -> sintesis semua kombinasi ukuran x warna (stok 0)", () => {
    const result = fillMissingStokRows(product, []);
    expect(result).toHaveLength(4);
    expect(result.every((r) => r.gudang === 0 && r.cideng === 0 && r.tegalgubug === 0)).toBe(true);
    expect(result.every((r) => isSyntheticStokId(r.id))).toBe(true);
    const keys = result.map((r) => `${r.size}__${r.warna}`).sort();
    expect(keys).toEqual(["Gamis__HITAM", "Gamis__MERAH", "Midi__HITAM", "Midi__MERAH"]);
  });

  it("hanya mengisi kombinasi yang BELUM ada, baris nyata tidak diduplikasi", () => {
    const existing = [
      {
        id: "real-1",
        kode: "D-33-POL",
        size: "Midi",
        warna: "HITAM",
        gudang: 5,
        cideng: 0,
        tegalgubug: 0,
      },
    ];
    const result = fillMissingStokRows(product, existing);
    expect(result).toHaveLength(4);
    expect(result.find((r) => r.id === "real-1")).toMatchObject({ gudang: 5 });
    const placeholderKeys = result
      .filter((r) => isSyntheticStokId(r.id))
      .map((r) => `${r.size}__${r.warna}`)
      .sort();
    expect(placeholderKeys).toEqual(["Gamis__HITAM", "Gamis__MERAH", "Midi__MERAH"]);
  });

  it("semua kombinasi sudah ada -> tidak menambah placeholder apa pun", () => {
    const existing = [
      { id: "r1", kode: "D-33-POL", size: "Midi", warna: "HITAM" },
      { id: "r2", kode: "D-33-POL", size: "Midi", warna: "MERAH" },
      { id: "r3", kode: "D-33-POL", size: "Gamis", warna: "HITAM" },
      { id: "r4", kode: "D-33-POL", size: "Gamis", warna: "MERAH" },
    ];
    const result = fillMissingStokRows(product, existing as never);
    expect(result).toHaveLength(4);
    expect(result).toEqual(existing);
  });

  it("produk tanpa variants (belum ada ukuran aktif) -> kembalikan existingRows apa adanya", () => {
    const noVariantProduct = { kode: "D-99-XXX", warna: ["HITAM"], variants: [] };
    const result = fillMissingStokRows(noVariantProduct, []);
    expect(result).toEqual([]);
  });

  it("produk tanpa warna (array kosong) -> fallback ke warna '_' (konvensi produk tanpa warna)", () => {
    const noWarnaProduct = { kode: "D-50-XXX", warna: [], variants: [{ size: "Midi" }] };
    const result = fillMissingStokRows(noWarnaProduct, []);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ size: "Midi", warna: "_" });
  });

  it("tidak memutasi existingRows", () => {
    const existing = [{ id: "r1", kode: "D-33-POL", size: "Midi", warna: "HITAM" }];
    const original = [...existing];
    fillMissingStokRows(product, existing as never);
    expect(existing).toEqual(original);
  });
});

describe("hitung per produk", () => {
  const rowsColored = [
    { id: "a", kode: "K", size: "Midi", warna: "HITAM", gudang: 2, cideng: 0, tegalgubug: 0 },
    { id: "b", kode: "K", size: "Midi", warna: "MERAH", gudang: 1, cideng: 0, tegalgubug: 0 },
    { id: "p", kode: "K", size: "Midi", warna: "_", gudang: 6, cideng: 0, tegalgubug: 0 },
  ];
  const base = { kode: "K", size: "Midi", sizeRows: rowsColored, loc: "gudang" };

  it("parseCount: kosong = null, selain itu bilangan >= 0", () => {
    expect(parseCount("")).toBeNull();
    expect(parseCount(undefined)).toBeNull();
    expect(parseCount("7")).toBe(7);
    expect(parseCount("-3")).toBe(0);
    expect(parseCount("abc")).toBe(0);
  });

  it("tanpa isian: tidak ada perubahan", () => {
    const c = computeSizeCount(base as never);
    expect(c.changes).toEqual([]);
    expect(c.systemTotal).toBe(9);
    expect(c.total).toBe(9);
  });

  it("isi warna tanpa total: sisa belum-berwarna berkurang sebesar penambahan", () => {
    const c = computeSizeCount({ ...base, entries: { a: "5" } } as never);
    expect(c.pending!.next).toBe(3);
    expect(c.changes.map((x) => [x.row.id, x.old, x.next])).toEqual([
      ["a", 2, 5],
      ["p", 6, 3],
    ]);
  });

  it("isi total dulu: sisa = total − jumlah warna; warna belum diisi pakai nilai sistem", () => {
    const c = computeSizeCount({ ...base, totalRaw: "20" } as never);
    expect(c.pending!.next).toBe(17);
    expect(c.total).toBe(20);
    expect(c.changes).toHaveLength(1);
  });

  it("jumlah warna > total ditandai over dan sisa 0", () => {
    const c = computeSizeCount({ ...base, totalRaw: "2" } as never);
    expect(c.over).toBe(true);
    expect(c.pending!.next).toBe(0);
  });

  it("produk tanpa warna: satu baris stok, tanpa sisa", () => {
    const plain = [
      { id: "x", kode: "K", size: "Midi", warna: "_", gudang: 4, cideng: 0, tegalgubug: 0 },
    ];
    const c = computeSizeCount({
      kode: "K",
      size: "Midi",
      sizeRows: plain,
      loc: "gudang",
      entries: { x: "7" },
    });
    expect(c.hasColors).toBe(false);
    expect(c.pending).toBeNull();
    expect(c.changes[0].next).toBe(7);
  });

  it("baris _ belum ada → placeholder sintetik dipakai utk sisa", () => {
    const c = computeSizeCount({
      ...base,
      sizeRows: rowsColored.slice(0, 2),
      totalRaw: "10",
    } as never);
    expect(isSyntheticStokId(c.pending!.row.id)).toBe(true);
    expect(c.pending!.next).toBe(7);
    expect(pendingPlaceholderRow("K", "Midi").warna).toBe("_");
  });

  it("buildChanged, productLocTotal, productStatus, pendingWarnaPcs", () => {
    const c = computeSizeCount({ ...base, entries: { a: "5" } } as never);
    expect(buildChanged(c.changes, "gudang")).toEqual({ a: { gudang: 5 }, p: { gudang: 3 } });
    expect(productLocTotal(rowsColored, "gudang")).toBe(9);
    expect(productStatus(undefined as never)).toBe("belum");
    expect(productStatus({ selisih: 0 } as never)).toBe("sudah");
    expect(productStatus({ selisih: -2 } as never)).toBe("sudah");
    expect(pendingWarnaPcs(rowsColored, "gudang")).toBe(6);
    expect(pendingWarnaPcs([rowsColored[2]], "gudang")).toBe(0);
  });

  // Stok ngorder (dibawa keliling toko) tidak di-opname langsung, tapi
  // tetap harus ikut dihitung di total "Semua" — kalau tidak, produk yang
  // lagi dibawa ngorder kelihatan "kurang" padahal cuma lagi di luar.
  it("stokAllTotal & productLocTotal(ALL_LOC) ikut menghitung ngorder", () => {
    const rows = [
      { kode: "K", size: "Midi", warna: "HITAM", gudang: 2, cideng: 1, tegalgubug: 0, ngorder: 3 },
      { kode: "K", size: "Midi", warna: "MERAH", gudang: 1, cideng: 0, tegalgubug: 2, ngorder: 0 },
    ];
    expect(stokAllTotal(rows as never)).toBe(9);
    expect(productLocTotal(rows as never, ALL_LOC.key)).toBe(9);
  });

  it("stokAllTotal & productLocTotal(ALL_LOC): baris tanpa field ngorder (lama) dianggap 0", () => {
    const rows = [{ kode: "K", size: "Midi", warna: "HITAM", gudang: 2, cideng: 1, tegalgubug: 0 }];
    expect(stokAllTotal(rows as never)).toBe(3);
    expect(productLocTotal(rows as never, ALL_LOC.key)).toBe(3);
  });
});

// Admin: "kita suka ga sadar ga ada kode B karena fisiknya udah ga ada di
// gudang" — produk yg sistem catat stok > 0 di lokasi ini tapi belum
// dihitung sesi ini kemungkinan besar fisiknya sudah hilang.
describe("isRiskyUncounted", () => {
  const rowsAdaStok = [
    { kode: "K", size: "Midi", warna: "HITAM", gudang: 3, cideng: 0, tegalgubug: 0 },
  ];
  const rowsKosong = [
    { kode: "K", size: "Midi", warna: "HITAM", gudang: 0, cideng: 0, tegalgubug: 0 },
  ];

  it("belum dihitung & sistem catat ada stok di lokasi ini -> berisiko (true)", () => {
    expect(isRiskyUncounted("K", {}, rowsAdaStok as never, "gudang")).toBe(true);
  });

  it("belum dihitung tapi stok di lokasi ini memang 0 -> tidak berisiko", () => {
    expect(isRiskyUncounted("K", {}, rowsKosong as never, "gudang")).toBe(false);
  });

  it("sudah dihitung -> tidak berisiko walau ada stok", () => {
    expect(isRiskyUncounted("K", { K: { selisih: 0 } }, rowsAdaStok as never, "gudang")).toBe(
      false,
    );
  });

  it("stok cuma ada di lokasi lain (bukan lokasi yg sedang di-opname) -> tidak berisiko", () => {
    const rows = [{ kode: "K", size: "Midi", warna: "HITAM", gudang: 0, cideng: 5, tegalgubug: 0 }];
    expect(isRiskyUncounted("K", {}, rows as never, "gudang")).toBe(false);
  });
});

// Reshape baris dari tabel shared stok_opname_counted ke bentuk
// { [location]: { [kode]: {at, selisih} } } yg dipakai StokOpnamePage --
// admin: "saya mau semua akun sync, jadi progressnya sama".
describe("countedRowsToMap", () => {
  it("mengelompokkan per lokasi lalu per kode", () => {
    const rows = [
      { location: "gudang", kode: "D-01", selisih: -2, checked_at: "2026-11-29T00:00:00Z" },
      { location: "gudang", kode: "D-02", selisih: 0, checked_at: "2026-11-28T00:00:00Z" },
      { location: "cideng", kode: "D-01", selisih: 1, checked_at: "2026-11-27T00:00:00Z" },
    ];
    const map = countedRowsToMap(rows);
    expect(Object.keys(map.gudang)).toEqual(["D-01", "D-02"]);
    expect(map.gudang["D-01"]).toEqual({ at: "2026-11-29T00:00:00Z", selisih: -2 });
    expect(map.cideng["D-01"].selisih).toBe(1);
  });

  it("[] / undefined -> {}", () => {
    expect(countedRowsToMap([])).toEqual({});
    expect(countedRowsToMap(undefined)).toEqual({});
  });
});

describe("buku potongan (data dari backend get_buku_potongan)", () => {
  const buku = {
    rows: { K__Midi__HITAM: { expected: 10, sold: 4, seharusnya: 6 } },
    sizes: { K__Midi: { expected: 13, sold: 13, seharusnya: 0 } },
    kodes: { K: { expected: 13, sold: 10, seharusnya: 3 } },
  };
  const stokRows = [
    { kode: "K", size: "Midi", warna: "HITAM", gudang: 2, cideng: 1, tegalgubug: 0 },
  ];

  it("bukuRow / bukuSummary hanya mencari data", () => {
    expect(bukuRow(buku, "K", "Midi", "HITAM")).toEqual({ expected: 10, sold: 4, seharusnya: 6 });
    expect(bukuRow(buku, "K", "Midi", "X")).toBeUndefined();
    expect(bukuSummary(buku, "K", "Midi")!.seharusnya).toBe(0);
    expect(bukuSummary(buku, "K")!.seharusnya).toBe(3);
    expect(bukuSummary(buku, "X")).toBeNull();
    expect(bukuSummary({} as never, "K")).toBeNull();
  });

  it("takeRejectsOff: rejected pieces are not missing", () => {
    const less = takeRejectsOff(buku, { K: { Midi: { HITAM: 2, BARU: 5 } }, Z: {} }, new Set());
    expect(bukuCompare(less, "K", [{ ...stokRows[0], gudang: 0 }] as never)).toEqual({
      seharusnya: 1,
      stok: 1,
      selisih: 0,
    });
    expect(less.rows.K__Midi__HITAM).toMatchObject({ expected: 10, reject: 2, seharusnya: 4 });
    expect(less.sizes.K__Midi!.seharusnya).toBe(0);
    expect(buku.kodes.K.seharusnya).toBe(3);
  });

  it("bukuCompare: selisih = stok semua lokasi (+ perubahan belum disimpan) − seharusnya", () => {
    expect(bukuCompare(buku, "K", stokRows as never)).toEqual({
      seharusnya: 3,
      stok: 3,
      selisih: 0,
    });
    expect(bukuCompare(buku, "K", stokRows as never, -1)).toEqual({
      seharusnya: 3,
      stok: 2,
      selisih: -1,
    });
    expect(bukuCompare(buku, "X", stokRows as never)).toBeNull();
  });

  // Admin: "seharusnya itu kan untuk semua lokasi, agak bingung... bisa ga
  // seharusnya ada di cideng sekian, tg sekian, gudang sekian" — entry.byLocation
  // (dari migrasi buku_potongan_seharusnya_per_lokasi) dipakai utk pecah ini.
  describe("bukuSeharusnyaForLoc", () => {
    const entry = {
      seharusnya: 11,
      byLocation: { gudang: { seharusnya: 8 }, cideng: { seharusnya: 3 } },
    };

    it("loc spesifik -> ambil dari byLocation, BUKAN totalan combined", () => {
      expect(bukuSeharusnyaForLoc(entry, "gudang")).toBe(8);
      expect(bukuSeharusnyaForLoc(entry, "cideng")).toBe(3);
    });

    it("loc ALL_LOC.key (atau tidak diisi) -> totalan combined (seharusnya), sama seperti sebelumnya", () => {
      expect(bukuSeharusnyaForLoc(entry, ALL_LOC.key)).toBe(11);
      expect(bukuSeharusnyaForLoc(entry, undefined as never)).toBe(11);
    });

    it("lokasi tidak ada di byLocation (mis. belum pernah ada transfer ke sana) -> 0", () => {
      expect(bukuSeharusnyaForLoc(entry, "tegalgubug")).toBe(0);
    });

    it("entry null/undefined -> 0, tidak crash", () => {
      expect(bukuSeharusnyaForLoc(null, "gudang")).toBe(0);
      expect(bukuSeharusnyaForLoc(undefined, "gudang")).toBe(0);
    });
  });
});

describe("Cycle Counting berbasis risiko", () => {
  it("daysSince: Infinity kalau belum pernah dihitung, 0 kalau baru saja", () => {
    expect(daysSince(null)).toBe(Infinity);
    expect(daysSince(undefined)).toBe(Infinity);
    expect(daysSince(new Date().toISOString())).toBe(0);
    const tenDaysAgo = new Date(Date.now() - 10 * 86400000).toISOString();
    expect(daysSince(tenDaysAgo)).toBe(10);
  });

  it("computeDueList: kode kategori A jatuh tempo lebih cepat dari C", () => {
    const eightDaysAgo = new Date(Date.now() - 8 * 86400000).toISOString();
    const products = [{ kode: "D-A" }, { kode: "D-C" }];
    const kategoriMap = { "D-A": "A", "D-C": "C" };
    const checkedRows = [
      { kode: "D-A", location: "gudang", checked_at: eightDaysAgo },
      { kode: "D-C", location: "gudang", checked_at: eightDaysAgo },
    ];

    const due = computeDueList({
      products,
      kategoriMap: kategoriMap as never,
      checkedRows,
      loc: "gudang",
    });

    expect(due.map((d) => d.kode)).toEqual(["D-A"]);
    expect(due[0].kategori).toBe("A");
    expect(due[0].overdueBy).toBe(8 - CYCLE_COUNT_FREQUENCY_DAYS.A);
  });

  it("computeDueList: kode tanpa kategori default ke C, kode belum pernah dihitung paling atas", () => {
    const products = [{ kode: "D-X" }];
    const due = computeDueList({ products, kategoriMap: {}, checkedRows: [], loc: "gudang" });
    expect(due[0]).toMatchObject({
      kode: "D-X",
      kategori: "C",
      lastCheckedAt: null,
      overdueBy: Infinity,
    });
  });

  it("computeDueList: mengabaikan checked_at di lokasi lain", () => {
    const products = [{ kode: "D-01" }];
    const checkedRows = [
      { kode: "D-01", location: "cideng", checked_at: new Date().toISOString() },
    ];
    const due = computeDueList({
      products,
      kategoriMap: { "D-01": "A" },
      checkedRows,
      loc: "gudang",
    });
    expect(due[0].lastCheckedAt).toBeNull();
    expect(due[0].overdueBy).toBe(Infinity);
  });

  it("computeDueList: tidak due kalau belum lewat batas kategorinya", () => {
    const recent = new Date(Date.now() - 1 * 86400000).toISOString();
    const products = [{ kode: "D-01" }];
    const checkedRows = [{ kode: "D-01", location: "gudang", checked_at: recent }];
    const due = computeDueList({
      products,
      kategoriMap: { "D-01": "A" },
      checkedRows,
      loc: "gudang",
    });
    expect(due).toEqual([]);
  });

  it("computeDueList: urut dari yang paling telat (belum pernah dulu, lalu overdueBy terbesar)", () => {
    const products = [{ kode: "D-NEVER" }, { kode: "D-LESS" }, { kode: "D-MORE" }];
    const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();
    const checkedRows = [
      { kode: "D-LESS", location: "gudang", checked_at: daysAgo(8) },
      { kode: "D-MORE", location: "gudang", checked_at: daysAgo(20) },
    ];
    const kategoriMap = { "D-LESS": "A", "D-MORE": "A" };
    const due = computeDueList({
      products,
      kategoriMap: kategoriMap as never,
      checkedRows,
      loc: "gudang",
    });
    expect(due.map((d) => d.kode)).toEqual(["D-NEVER", "D-MORE", "D-LESS"]);
  });
});

describe("due list on the count page", () => {
  const due = (kode: string, kategori: "A" | "B" | "C", overdueBy: number) => ({
    kode,
    kategori,
    lastCheckedAt: null,
    umur: Number.POSITIVE_INFINITY,
    overdueBy,
  });
  const ago = (days: number) => ({ at: new Date(Date.now() - days * 864e5).toISOString() });

  it("drops a code confirmed within its schedule, keeps one confirmed too long ago", () => {
    const list = [due("A1", "A", 3), due("A2", "A", 3), due("C1", "C", 9)];
    const left = stillDue(list, { A1: ago(1), A2: ago(20) });
    expect([...left.keys()]).toEqual(["A2", "C1"]);
  });

  it("says how late a code is", () => {
    expect(dueLabel(due("A1", "A", 3))).toBe("Kategori A, telat 3 hari");
    expect(dueLabel(due("A1", "B", Number.POSITIVE_INFINITY))).toBe(
      "Kategori B, belum pernah dihitung",
    );
  });
});

describe("stockFirst", () => {
  it("splits codes by recorded stock and keeps their order", () => {
    const stock: Record<string, number> = { a: 0, b: 3, c: 1 };
    const { withStock, empty } = stockFirst(
      [{ kode: "a" }, { kode: "b" }, { kode: "c" }],
      (kode) => stock[kode]!,
    );
    expect(withStock.map((p) => p.kode)).toEqual(["b", "c"]);
    expect(empty.map((p) => p.kode)).toEqual(["a"]);
  });
});

describe("computeSizeCount with unchecked new production", () => {
  const sizeRows = [
    { id: "a", kode: "K", size: "Midi", warna: "ABU", gudang: 50, cideng: 0, tegalgubug: 0 },
    { id: "b", kode: "K", size: "Midi", warna: "PINK", gudang: 10, cideng: 0, tegalgubug: 0 },
  ];
  const count = (extra) =>
    computeSizeCount({ kode: "K", size: "Midi", sizeRows, loc: "gudang", ...extra });

  it("keeps only the new pieces that are still being sewn", () => {
    const r = count({ entries: { a: "8" }, unchecked: { a: 40 }, missing: "sewing" });
    // 10 older pieces, 8 on the shelf: 2 older ones are really gone.
    expect(r.missing).toBe(40);
    expect(r.items[0].next).toBe(48);
  });

  it("missing new pieces don't turn into pieces without a color", () => {
    const r = count({ entries: { a: "38" }, unchecked: { a: 40 }, missing: "gone" });
    expect(r.items[0]).toMatchObject({ missing: 12, next: 38 });
    expect(r.pending?.next).toBe(0);
  });

  it("leaves codes without new production as they were", () => {
    const r = count({ entries: { a: "38" } });
    expect(r.missing).toBe(0);
    expect(r.items[0].next).toBe(38);
  });
});
