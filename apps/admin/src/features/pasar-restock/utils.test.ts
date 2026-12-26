import { describe, expect, it } from "vitest";
import {
  DEFAULT_TARGET_SERI,
  getDefaultTargetMarket,
  isProdukBaru,
  marketLabel,
  PRODUK_BARU_DAYS,
  RESTOCK_SORTS,
  restockItemKey,
  restockSortLabel,
  restockTransferQty,
  sortRestockList,
} from "./utils";

describe("getDefaultTargetMarket", () => {
  it("Minggu -> besok Senin -> cideng", () => {
    expect(getDefaultTargetMarket(new Date("2026-08-23T12:00:00"))).toBe("cideng");
  });
  it("Rabu -> besok Kamis -> cideng", () => {
    expect(getDefaultTargetMarket(new Date("2026-08-19T12:00:00"))).toBe("cideng");
  });
  it("Kamis -> besok Jumat -> tegalgubug", () => {
    expect(getDefaultTargetMarket(new Date("2026-08-20T12:00:00"))).toBe("tegalgubug");
  });
  it("Jumat -> besok Sabtu -> null (tidak ada pasar)", () => {
    expect(getDefaultTargetMarket(new Date("2026-08-21T12:00:00"))).toBeNull();
  });
});

describe("marketLabel", () => {
  it("cideng -> Cideng, tegalgubug -> Tegalgubug", () => {
    expect(marketLabel("cideng")).toBe("Cideng");
    expect(marketLabel("tegalgubug")).toBe("Tegalgubug");
  });
  it("unknown -> '-'", () => {
    expect(marketLabel("gudang")).toBe("-");
    expect(marketLabel(null)).toBe("-");
  });
});

describe("DEFAULT_TARGET_SERI", () => {
  it("cideng=2, tegalgubug=3 (admin: minimal seri cideng 2, tegalgubuk 3)", () => {
    expect(DEFAULT_TARGET_SERI).toEqual({ cideng: 2, tegalgubug: 3 });
  });
});

describe("restockItemKey", () => {
  it("menggabungkan kode__size__warna", () => {
    expect(restockItemKey("D-01-OSK", "Midi", "HITAM")).toBe("D-01-OSK__Midi__HITAM");
  });
});

// Admin: "kok bisa ke transfer 2? sedangkan di gudang cuma ada 1? kalau
// sesuai behavior kan harusnya cuma ambil dari gudang" -- transfer SELALU
// dari Gudang, jadi qty yang diminta tidak boleh lebih dari stok Gudang
// yang benar-benar ada, walau "butuh" (target - stok pasar) lebih besar.
describe("restockTransferQty", () => {
  it("Gudang cukup -> qty = butuh", () => {
    expect(restockTransferQty({ butuh: 2, gudangQty: 5 })).toBe(2);
  });

  it("Gudang KURANG dari butuh -> qty di-cap ke stok Gudang yang ada (bugfix: dulu tetap kirim 2 walau gudang cuma 1)", () => {
    expect(restockTransferQty({ butuh: 2, gudangQty: 1 })).toBe(1);
  });

  it("Gudang 0 -> qty 0 (tidak ada yang bisa ditransfer)", () => {
    expect(restockTransferQty({ butuh: 2, gudangQty: 0 })).toBe(0);
  });

  it("field hilang -> fallback ke 0, tidak crash", () => {
    expect(restockTransferQty({})).toBe(0);
  });
});

// Kartu restock sekarang diurutkan berdasar urgensi, bukan tanggal produksi
// lagi -- produk baru butuh tanda sendiri (lihat RestockCard) biar tetap
// kelihatan walau dia bukan yang paling mendesak.
describe("isProdukBaru", () => {
  const today = new Date("2026-11-29T12:00:00");

  it("tanggal produksi hari ini -> baru", () => {
    expect(isProdukBaru("2026-11-29", today)).toBe(true);
  });

  it(`tanggal produksi ${PRODUK_BARU_DAYS} hari lalu -> masih baru (batas)`, () => {
    expect(isProdukBaru("2026-11-15", today)).toBe(true);
  });

  it(`tanggal produksi lebih dari ${PRODUK_BARU_DAYS} hari lalu -> tidak baru`, () => {
    expect(isProdukBaru("2026-11-10", today)).toBe(false);
  });

  it("tidak ada tanggal (produk tanpa riwayat produksi) -> tidak baru", () => {
    expect(isProdukBaru(null, today)).toBe(false);
    expect(isProdukBaru(undefined, today)).toBe(false);
  });

  it("tanggal invalid -> tidak baru, tidak crash", () => {
    expect(isProdukBaru("bukan-tanggal", today)).toBe(false);
  });
});

describe("restockSortLabel", () => {
  it("urgensi -> Urgensi, selain itu -> Terbaru", () => {
    expect(restockSortLabel("urgensi")).toBe("Urgensi");
    expect(restockSortLabel("terbaru")).toBe("Terbaru");
    expect(restockSortLabel(undefined as never)).toBe("Terbaru");
  });
});

describe("RESTOCK_SORTS", () => {
  it("terbaru duluan (jadi default)", () => {
    expect(RESTOCK_SORTS[0]).toBe("terbaru");
  });
});

// Admin: "bikin pusing, balikin lagi aja sortnya" -- default kembali ke
// tanggal produksi terbaru, "Urgensi" tetap opsi tersedia.
describe("sortRestockList", () => {
  const list = [
    { kode: "D-01-LAMA", tanggal: "2026-11-01", maxButuh: 1, anyHampirHabis: false },
    { kode: "D-02-BARU", tanggal: "2026-11-20", maxButuh: 1, anyHampirHabis: false },
    { kode: "D-03-MENDESAK", tanggal: "2026-11-10", maxButuh: 5, anyHampirHabis: true },
    { kode: "D-04-NOTGL", maxButuh: 2, anyHampirHabis: false },
  ];

  it("default (terbaru): tanggal produksi paling baru duluan, tanpa tanggal di belakang", () => {
    const sorted = sortRestockList(list as never);
    expect(sorted.map((c) => c.kode)).toEqual([
      "D-02-BARU",
      "D-03-MENDESAK",
      "D-01-LAMA",
      "D-04-NOTGL",
    ]);
  });

  it("urgensi: hampir habis duluan, lalu butuh terbesar, tie-break tanggal terbaru", () => {
    const sorted = sortRestockList(list as never, "urgensi");
    expect(sorted.map((c) => c.kode)).toEqual([
      "D-03-MENDESAK",
      "D-04-NOTGL",
      "D-02-BARU",
      "D-01-LAMA",
    ]);
  });

  it("tidak mutasi array asli", () => {
    const original = [...list];
    sortRestockList(list as never, "urgensi");
    expect(list).toEqual(original);
  });

  it("list kosong/undefined -> [] , tidak crash", () => {
    expect(sortRestockList([])).toEqual([]);
    expect(sortRestockList(undefined)).toEqual([]);
  });
});
