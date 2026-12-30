import { describe, expect, it } from "vitest";
import { buildStockActions, stockLists } from "./stockActions";
import type { CodeFacts, StockPlan } from "./stockSchema";

const fact = (kode: string, over: Partial<CodeFacts> = {}): CodeFacts => ({
  kode,
  left: 20,
  at: { gudang: 20, cideng: 0, tegalgubug: 0 },
  onTrip: 0,
  age: 100,
  sold90: 0,
  sold30: 0,
  soldAt: { cideng: 0, tegalgubug: 0 },
  perDay: 0,
  idleDays: 40,
  notYetAt: [],
  state: "idle",
  ...over,
});
const NOTHING: StockPlan = {
  toNgorder: [],
  toMove: [],
  toDiscount: [],
  atLoss: [],
  toMarket: [],
  toRemake: [],
};
const FULL: StockPlan = {
  toNgorder: ["D-1", "D-2", "D-3", "D-4"].map((k) => fact(k)),
  toMove: [
    {
      from: "cideng",
      to: "tegalgubug",
      codes: [fact("D-5", { at: { gudang: 0, cideng: 12, tegalgubug: 0 } })],
    },
  ],
  toDiscount: [fact("D-6")],
  atLoss: [{ kode: "D-7", price: 90_000, cost: 95_000, qty: 4 }],
  toMarket: [
    {
      market: "cideng",
      codes: [
        { kode: "D-8", pcs: 30, isUntried: true },
        { kode: "D-9", pcs: 24, isUntried: false },
      ],
    },
  ],
  toRemake: [fact("D-10", { sold90: 120, left: 0, state: "gone" })],
};

describe("buildStockActions", () => {
  it("nggak ada yang perlu dikerjain, nggak ada baris", () => {
    expect(buildStockActions(NOTHING)).toEqual({ tinggi: [], sedang: [], rendah: [] });
  });

  it("barang yang diam duluan, model laris paling bawah", () => {
    const { tinggi, sedang, rendah } = buildStockActions(FULL);
    expect(tinggi.map((a) => a.label)).toEqual([
      "4 kode numpuk di Gudang dan lakunya pelan, bawa ngorder.",
      "1 kode nggak laku di Cideng, coba pindahin ke Tegalgubug.",
      "1 kode udah 30 hari lebih nggak laku, waktunya didiskon.",
      "1 kode kejual di bawah modal, cek harganya.",
    ]);
    expect(sedang.map((a) => a.label)).toEqual(["2 kode masih numpuk di Gudang, bawa ke Cideng."]);
    expect(rendah.map((a) => a.label)).toEqual([
      "1 model laris udah mau habis, bisa dibikin lagi pakai bahan lain.",
    ]);
  });

  it("tiap baris nyebut kodenya, sisanya dihitung", () => {
    const { tinggi, sedang, rendah } = buildStockActions(FULL);
    expect(tinggi[0]!.detail).toBe("D-1 (sisa 20), D-2 (sisa 20), D-3 (sisa 20), dan 1 lagi.");
    expect(tinggi[1]!.detail).toBe("D-5 (12 pcs).");
    expect(tinggi[3]!.detail).toBe("D-7 (jual Rp 90.000, modal Rp 95.000).");
    expect(sedang[0]!.detail).toBe(
      "Belum pernah ke pasar: D-8 (30 pcs). Di sana tinggal dikit: D-9 (24 pcs).",
    );
    expect(rendah[0]!.detail).toBe("D-10 (laku 120, habis). Sisanya nggak usah didiskon.");
  });

  it("tiap baris buka halaman tempat ngerjainnya", () => {
    const { tinggi, sedang, rendah } = buildStockActions(FULL);
    expect([...tinggi, ...sedang, ...rendah].map((a) => a.to)).toEqual([
      { page: "/stok/pasar", tab: "ngorder" },
      { page: "/stok/transfer", create: true },
      { section: "inventory", focus: "stok-tidak-bergerak" },
      { section: "inventory", focus: "kejual-rugi" },
      { page: "/stok/pasar", tab: "cideng" },
      { page: "/produksi/rencana", create: true },
    ]);
  });

  it("nggak pernah nyuruh nambah stok kode yang sama", () => {
    const text = JSON.stringify([buildStockActions(FULL), stockLists([], FULL)]);
    expect(text).not.toMatch(/restock|tambah stok|ditambah stoknya|order \d/i);
  });
});

describe("stockLists", () => {
  it("pisahin yang belum pernah laku dari yang udah lama nggak laku", () => {
    const lists = stockLists(
      [
        fact("D-1", { idleDays: 40 }),
        fact("D-2", { idleDays: 90, left: 8 }),
        fact("D-3", { idleDays: null, left: 11 }),
        fact("D-4", { state: "slow", sold90: 4, left: 80 }),
        fact("D-5", { state: "nearlyGone", sold90: 60, left: 3 }),
      ],
      FULL,
    );
    expect(lists.longAgo).toEqual([
      { kode: "D-2", value: "90 hari, sisa 8" },
      { kode: "D-1", value: "40 hari, sisa 20" },
    ]);
    expect(lists.neverSold).toEqual([{ kode: "D-3", value: "sisa 11" }]);
    expect(lists.slow).toEqual([{ kode: "D-4", value: "laku 4, sisa 80" }]);
    expect(lists.nearlyGone).toEqual([{ kode: "D-5", value: "laku 60, sisa 3" }]);
    expect(lists.toMarket).toEqual([
      { kode: "D-8", value: "30 pcs ke Cideng" },
      { kode: "D-9", value: "24 pcs ke Cideng" },
    ]);
  });
});
