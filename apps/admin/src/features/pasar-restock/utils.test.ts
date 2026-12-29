import { describe, expect, it } from "vitest";
import {
  chosenPicks,
  DEFAULT_TARGET_SERI,
  getDefaultTargetMarket,
  isProdukBaru,
  marketLabel,
  PRODUK_BARU_DAYS,
  pickLines,
  RESTOCK_SORTS,
  restockAlerts,
  restockItemKey,
  restockPicks,
  restockSortLabel,
  restockTransferQty,
  selectAll,
  sortRestockList,
  toggleColor,
  toggleProduct,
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
  it("urgensi -> Mendesak, selain itu -> Terbaru", () => {
    expect(restockSortLabel("urgensi")).toBe("Mendesak");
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

describe("choosing what to bring, per product", () => {
  const d = (o = {}) => ({
    size: "Midi",
    warna: "HITAM",
    butuh: 2,
    gudangQty: 9,
    marketQty: 0,
    menipis: true,
    hampirHabis: false,
    total: 9,
    ...o,
  });
  const card = {
    kode: "D-01-OSK",
    details: [d(), d({ warna: "NAVY", gudangQty: 1 }), d({ warna: "BIRU", gudangQty: 0 })],
  };
  const hitam = { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 2 };
  const navy = { kode: "D-01-OSK", size: "Midi", warna: "NAVY", qty: 1 };
  const navyKey = restockItemKey("D-01-OSK", "Midi", "NAVY");

  it("brings every color Gudang has, capped to its stock", () => {
    expect(restockPicks(card)).toEqual([hitam, navy]);
    expect(chosenPicks(card, selectAll([card]))).toEqual([hitam, navy]);
  });

  it("one tap adds the product, the next tap takes it all out", () => {
    const added = toggleProduct(new Map(), card);
    expect(chosenPicks(card, added)).toEqual([hitam, navy]);
    expect(toggleProduct(added, card).size).toBe(0);
    const partly = toggleColor(added, card, navyKey);
    expect(chosenPicks(card, partly)).toEqual([hitam]);
    expect(toggleProduct(partly, card).size).toBe(0);
  });

  it("one color of a product nobody chose brings only that color", () => {
    const one = toggleColor(new Map(), card, navyKey);
    expect(chosenPicks(card, one)).toEqual([navy]);
    expect(toggleColor(one, card, navyKey).size).toBe(0);
    const biruBack = { ...card, details: card.details.map((x) => ({ ...x, gudangQty: 9 })) };
    expect(chosenPicks(biruBack, one)).toEqual([{ ...navy, qty: 2 }]);
  });

  it("amounts come from the list as it is now, colors left out stay out", () => {
    const partly = toggleColor(toggleProduct(new Map(), card), card, navyKey);
    const later = { ...card, details: [d({ butuh: 4 }), d({ warna: "NAVY" })] };
    expect(chosenPicks(later, partly)).toEqual([{ ...hitam, qty: 4 }]);
  });

  it("keeps sizes apart and names only the first colors", () => {
    const picks = ["A", "B", "C", "D"].map((warna) => ({ ...hitam, warna }));
    expect(pickLines([...picks, { ...navy, size: "Gamis" }])).toEqual([
      { size: "Midi", text: "A 2, B 2, C 2, +1 warna" },
      { size: "Gamis", text: "Navy 1" },
    ]);
  });

  it("warns about short stock, almost sold out colors and open transfers", () => {
    expect(
      restockAlerts({
        ...card,
        details: [...card.details, d({ warna: "UNGU", hampirHabis: true, pendingQty: 3 })],
      }),
    ).toEqual({ short: ["Navy 1 dari 2"], almostGone: ["Ungu"], pendingQty: 3 });
  });
});
