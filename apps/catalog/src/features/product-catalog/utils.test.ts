import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  countSeriWarna,
  filterByAttributes,
  filterByStatus,
  filterProducts,
  GROSIR_POINTS,
  GROSIR_STEPS,
  getFilterOptions,
  isBaru,
  pickBestPeriode,
  sortCatalogProducts,
  TERLARIS_LABELS,
  tileBadge,
  tileMeta,
} from "./utils";

describe("isBaru", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-25T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("false saat createdAt null/undefined", () => {
    expect(isBaru(null)).toBe(false);
    expect(isBaru(undefined)).toBe(false);
  });

  it("false saat createdAt string tidak valid", () => {
    expect(isBaru("bukan-tanggal")).toBe(false);
  });

  it("true saat createdAt dalam 14 hari terakhir (default)", () => {
    expect(isBaru("2026-07-20T00:00:00.000Z")).toBe(true);
  });

  it("false saat createdAt lebih dari 14 hari lalu", () => {
    expect(isBaru("2026-07-01T00:00:00.000Z")).toBe(false);
  });

  it("false saat createdAt di masa depan", () => {
    expect(isBaru("2026-08-01T00:00:00.000Z")).toBe(false);
  });

  it("menghormati parameter days custom", () => {
    expect(isBaru("2026-07-22T00:00:00.000Z", 2)).toBe(false);
    expect(isBaru("2026-07-24T00:00:00.000Z", 2)).toBe(true);
  });
});

describe("filterProducts", () => {
  const products = [
    { kode: "D-07-OSK", nama: "Gamis Dewi", bahan: "Oscar" },
    { kode: "D-08-SFN", nama: "Mukena Aisyah", bahan: "Sifon Ceruti" },
    { kode: "D-09-OSK", nama: "Gamis Aisyah", bahan: "Ceruti" },
    { kode: "D-10-XYZ", bahan: null },
  ];

  it("mengembalikan array kosong saat query kosong/whitespace", () => {
    expect(filterProducts(products as never, "")).toEqual([]);
    expect(filterProducts(products as never, "   ")).toEqual([]);
    expect(filterProducts(products as never, undefined as never)).toEqual([]);
  });

  it("match by kode (case-insensitive, substring)", () => {
    const result = filterProducts(products as never, "d-07");
    expect(result).toEqual([products[0]]);
  });

  it("match by bahan (case-insensitive, substring)", () => {
    const result = filterProducts(products as never, "ceruti");
    expect(result.map((p) => p.kode)).toEqual(["D-08-SFN", "D-09-OSK"]);
  });

  it("nama lama yang masih terbawa data tidak dipakai mencari", () => {
    expect(filterProducts(products as never, "aisyah")).toEqual([]);
  });

  it("mengembalikan array kosong saat tidak ada match", () => {
    expect(filterProducts(products as never, "zzz")).toEqual([]);
  });

  it("fallback ke array kosong saat products null/undefined", () => {
    expect(filterProducts(null, "ceruti")).toEqual([]);
    expect(filterProducts(undefined, "ceruti")).toEqual([]);
  });
});

describe("sortCatalogProducts", () => {
  it("hanya mengembalikan produk yang punya image", () => {
    const result = sortCatalogProducts([
      { kode: "A", image: "a.jpg", created_at: "2026-01-01" } as never,
      { kode: "B", image: null, created_at: "2026-02-01" } as never,
    ]);
    expect(result.map((p) => p.kode)).toEqual(["A"]);
  });

  it("urut created_at desc, created_at null/undefined dianggap kosong (di akhir)", () => {
    const result = sortCatalogProducts([
      { kode: "A", image: "a.jpg", created_at: "2026-01-01" } as never,
      { kode: "B", image: "b.jpg", created_at: undefined } as never,
      { kode: "C", image: "c.jpg", created_at: "2026-03-01" } as never,
    ]);
    expect(result.map((p) => p.kode)).toEqual(["C", "A", "B"]);
  });

  it("fallback ke array kosong saat products null/undefined", () => {
    expect(sortCatalogProducts(null)).toEqual([]);
    expect(sortCatalogProducts(undefined)).toEqual([]);
  });

  it("created_at sama -> tiebreak kode, angka diurut sebagai angka", () => {
    const result = sortCatalogProducts([
      { kode: "D-100-OSK", image: "a.jpg", created_at: "2026-01-01" } as never,
      { kode: "D-20-OSK", image: "b.jpg", created_at: "2026-01-01" } as never,
      { kode: "D-3-OSK", image: "c.jpg", created_at: "2026-01-01" } as never,
    ]);
    expect(result.map((p) => p.kode)).toEqual(["D-3-OSK", "D-20-OSK", "D-100-OSK"]);
  });

  it("created_at beda tetap prioritas utama, kode hanya tiebreak", () => {
    const result = sortCatalogProducts([
      { kode: "A", image: "a.jpg", created_at: "2026-01-01" } as never,
      { kode: "B", image: "b.jpg", created_at: "2026-02-01" } as never,
    ]);
    expect(result.map((p) => p.kode)).toEqual(["B", "A"]);
  });
});

describe("getFilterOptions", () => {
  const products = [
    { kode: "A", bahan: "Ceruti", variants: [{ size: "Midi" }, { size: "Gamis Jumbo" }] },
    { kode: "B", bahan: "Sifon", variants: [{ size: "Midi" }] },
    { kode: "C", bahan: "Ceruti", variants: [] },
    { kode: "D" },
  ];

  it("mengembalikan bahan unik terurut alfabet", () => {
    const { bahanList } = getFilterOptions(products as never);
    expect(bahanList).toEqual(["Ceruti", "Sifon"]);
  });

  it("mengembalikan ukuran unik terurut alfabet dari variants[].size", () => {
    const { ukuranList } = getFilterOptions(products as never);
    expect(ukuranList).toEqual(["Gamis Jumbo", "Midi"]);
  });

  it("fallback ke list kosong saat products null/undefined", () => {
    expect(getFilterOptions(null)).toEqual({ bahanList: [], ukuranList: [] });
    expect(getFilterOptions(undefined)).toEqual({ bahanList: [], ukuranList: [] });
  });
});

describe("filterByAttributes", () => {
  const products = [
    { kode: "A", bahan: "Ceruti", variants: [{ size: "Midi" }] },
    { kode: "B", bahan: "Sifon", variants: [{ size: "Gamis Jumbo" }] },
    { kode: "C", bahan: "Ceruti", variants: [{ size: "Gamis Jumbo" }] },
  ];

  it("tanpa filter aktif mengembalikan semua produk apa adanya", () => {
    expect(filterByAttributes(products as never, {})).toEqual(products);
    expect(filterByAttributes(products as never)).toEqual(products);
  });

  it("filter by bahan saja", () => {
    const result = filterByAttributes(products as never, { bahan: "Ceruti" });
    expect(result.map((p) => p.kode)).toEqual(["A", "C"]);
  });

  it("filter by ukuran saja", () => {
    const result = filterByAttributes(products as never, { ukuran: "Gamis Jumbo" });
    expect(result.map((p) => p.kode)).toEqual(["B", "C"]);
  });

  it("filter by bahan DAN ukuran sekaligus (AND)", () => {
    const result = filterByAttributes(products as never, {
      bahan: "Ceruti",
      ukuran: "Gamis Jumbo",
    });
    expect(result.map((p) => p.kode)).toEqual(["C"]);
  });

  it("fallback ke array kosong saat products null/undefined", () => {
    expect(filterByAttributes(null, { bahan: "Ceruti" })).toEqual([]);
  });
});

describe("pickBestPeriode", () => {
  it("mengembalikan periode lain kalau salah satu null/undefined", () => {
    expect(pickBestPeriode(null, "30d")).toBe("30d");
    expect(pickBestPeriode("7d", undefined)).toBe("7d");
    expect(pickBestPeriode(null, null)).toBe(null);
  });

  it("memilih periode yang lebih relevan: 7d > 30d > 90d > all", () => {
    expect(pickBestPeriode("30d", "7d")).toBe("7d");
    expect(pickBestPeriode("7d", "30d")).toBe("7d");
    expect(pickBestPeriode("90d", "30d")).toBe("30d");
    expect(pickBestPeriode("all", "90d")).toBe("90d");
    expect(pickBestPeriode("all", "7d")).toBe("7d");
  });

  it("periode sama mengembalikan periode itu sendiri", () => {
    expect(pickBestPeriode("30d", "30d")).toBe("30d");
  });
});

describe("TERLARIS_LABELS", () => {
  it("punya label untuk semua periode yang dikembalikan RPC get_terlaris_kodes", () => {
    expect(TERLARIS_LABELS["7d"]).toBe("Terlaris 7 Hari");
    expect(TERLARIS_LABELS["30d"]).toBe("Terlaris 30 Hari");
    expect(TERLARIS_LABELS["90d"]).toBe("Terlaris 3 Bulan");
    expect(TERLARIS_LABELS.all).toBe("Terlaris");
  });
});

describe("countSeriWarna", () => {
  it("menghitung jumlah warna dalam satu seri", () => {
    expect(countSeriWarna({ warna: ["HITAM", "MERAH", "NAVY"] })).toBe(3);
  });

  it("mengabaikan warna kosong & placeholder '_'", () => {
    expect(countSeriWarna({ warna: ["HITAM", "", "_", null as never] })).toBe(1);
  });

  it("mengembalikan 0 saat produk/warna tidak ada", () => {
    expect(countSeriWarna(null)).toBe(0);
    expect(countSeriWarna({})).toBe(0);
  });
});

describe("GROSIR_POINTS & GROSIR_STEPS", () => {
  it("berisi ketentuan grosir per seri & langkah order", () => {
    expect(GROSIR_POINTS.map((p) => p.title)).toEqual([
      "Khusus Grosir",
      "Beli per Seri",
      "Belum Melayani Satuan",
    ]);
    expect(GROSIR_STEPS.length).toBe(3);
  });
});

describe("filterByStatus", () => {
  const products = [{ kode: "A" }, { kode: "B" }] as never;
  const sets = { baru: new Set(["A"]), terlaris: new Map([["B", "7d"]]) };

  it("keeps every product without a status", () => {
    expect(filterByStatus(products, null, sets)).toBe(products);
  });

  it("keeps only the products with the status", () => {
    expect(filterByStatus(products, "baru", sets)).toEqual([{ kode: "A" }]);
    expect(filterByStatus(products, "terlaris", sets)).toEqual([{ kode: "B" }]);
  });
});

describe("tileMeta", () => {
  it("names the colors and up to two sizes", () => {
    const variants = [{ size: "Midi" }, { size: "Gamis" }];
    expect(tileMeta({ warna: ["HITAM", "NAVY"], variants } as never)).toBe(
      "2 warna, Midi dan Gamis",
    );
  });

  it("counts the sizes when there are many, and skips what is missing", () => {
    const variants = [{ size: "Midi" }, { size: "Gamis" }, { size: "Gamis Jumbo" }];
    expect(tileMeta({ warna: ["_"], variants } as never)).toBe("3 ukuran");
    expect(tileMeta({} as never)).toBe("");
  });
});

describe("tileBadge", () => {
  const none = { soldOut: false, terlaris: false, baru: false, limited: false };

  it("shows only the most important label", () => {
    expect(tileBadge(none)).toBeNull();
    expect(tileBadge({ soldOut: true, terlaris: true, baru: true, limited: true })?.text).toBe(
      "Habis",
    );
    expect(tileBadge({ ...none, terlaris: true, baru: true })?.text).toBe("Terlaris");
    expect(tileBadge({ ...none, baru: true, limited: true })?.text).toBe("Baru");
    expect(tileBadge({ ...none, limited: true })?.text).toBe("Stok terbatas");
  });
});
