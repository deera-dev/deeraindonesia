import { describe, expect, it } from "vitest";
import { kodeLines } from "../transfer/selection";
import { freeRows, keptPieces, waitingPieces } from "./reserve";
import { NOW, product, sale, sources, stock, transfer } from "./testData";
import {
  autoSelection,
  daysAgo,
  findSent,
  fitSelection,
  packCandidates,
  packSelection,
  shortColors,
  sizeText,
  soldByKode,
} from "./utils";

const PACK = { seri: 3, sample: 1 };
const COLORS = ["HITAM", "NAVY"];
const candidates = (
  over: Parameters<typeof sources>[0],
  products = [product("D-01-AAA", COLORS)],
  size = PACK,
) => packCandidates(sources(over), products, size, NOW.getTime());
const sold = { "D-01-AAA": { Midi: { HITAM: 1 } } };

describe("packSelection", () => {
  it("takes three of each color per size and the sample from the fullest color", () => {
    const rows = [
      ...stock("D-01-AAA", { HITAM: 10, NAVY: 12 }),
      ...stock("D-01-AAA", { HITAM: 9, NAVY: 4 }, { size: "Gamis" }),
    ];
    expect(packSelection(rows, PACK, 2)).toEqual({
      "D-01-AAA__Midi__HITAM": 3,
      "D-01-AAA__Midi__NAVY": 4,
      "D-01-AAA__Gamis__HITAM": 4,
      "D-01-AAA__Gamis__NAVY": 3,
    });
  });

  it("takes what is there when a color runs short, never more", () => {
    const rows = stock("D-01-AAA", { HITAM: 1, NAVY: 3 });
    expect(packSelection(rows, PACK, 2)).toEqual({
      "D-01-AAA__Midi__HITAM": 1,
      "D-01-AAA__Midi__NAVY": 3,
    });
  });

  it("counts by the product's colors when Gudang has only stock without a color", () => {
    const rows = stock("D-01-AAA", { _: 40 });
    expect(packSelection(rows, PACK, 5)).toEqual({ "D-01-AAA__Midi___": 16 });
  });

  it("goes without samples when none are asked", () => {
    const rows = stock("D-01-AAA", { HITAM: 10 });
    expect(packSelection(rows, { seri: 2, sample: 0 }, 1)).toEqual({ "D-01-AAA__Midi__HITAM": 2 });
  });
});

describe("freeRows", () => {
  const rows = stock("D-01-AAA", { HITAM: 5, NAVY: 8 });
  const left = (list: ReturnType<typeof freeRows>) =>
    Object.fromEntries(list.map((r) => [r.warna, r.gudang]));

  it("leaves out kept pieces, with and without a named color", () => {
    const kept = keptPieces([
      { kode: "D-01-AAA", size: "Midi", warna: [{ nama: "HITAM", qty: 5 }] },
      { kode: "D-01-AAA", size: "Midi", qty: 2 },
      { kode: null, qty: 9 },
    ]);
    expect(left(freeRows(rows, kept))).toEqual({ NAVY: 6 });
    expect(rows[0]!.gudang).toBe(5);
  });

  it("leaves out what other waiting transfers from Gudang already take", () => {
    const pending = [
      transfer([{ kode: "D-01-AAA", size: "Midi", warna: "HITAM", qty: 2 }], {
        to_location: "cideng",
      }),
      transfer([{ kode: "D-01-AAA", size: "Midi", warna: "_", qty: 3, aggregate: true }]),
      transfer([{ kode: "D-01-AAA", size: "Midi", warna: "NAVY", qty: 4 }], {
        from_location: "cideng",
      }),
    ];
    expect(left(freeRows(rows, waitingPieces(pending)))).toEqual({ HITAM: 3, NAVY: 5 });
  });
});

describe("soldByKode", () => {
  it("counts returns back", () => {
    const rows = [sale("D-01-AAA", 5), sale("D-01-AAA", 2, "2026-12-01", "retur")];
    expect(soldByKode(rows).get("D-01-AAA")).toBe(3);
  });
});

describe("packCandidates", () => {
  const gudang = stock("D-01-AAA", { HITAM: 30, NAVY: 30 });

  it("finds a slow code that still sells one now and then, and says why", () => {
    const [c] = candidates({ gudang, everSold: sold, sales: [sale("D-01-AAA", 2, "2026-12-28")] });
    expect(c).toMatchObject({ isSlow: true, isAuto: true, notes: [] });
    expect(c!.why).toBe("Laku 2 dalam 3 bulan, sisa 60");
  });

  it("says so when nothing was sold for three months", () => {
    expect(candidates({ gudang, everSold: sold })[0]!.why).toBe("Nggak laku 3 bulan, sisa 60");
  });

  it("is not slow when the stock goes within six months", () => {
    const [c] = candidates({ gudang, everSold: sold, sales: [sale("D-01-AAA", 31)] });
    expect(c!.isSlow).toBe(false);
  });

  it("is not slow when it picked up again last month", () => {
    const [c] = candidates({ gudang, everSold: sold, sales: [sale("D-01-AAA", 21, "2026-12-20")] });
    expect(c!.isSlow).toBe(false);
  });

  it("does not call a new code slow", () => {
    const fresh = [product("D-01-AAA", COLORS, "2026-12-14T00:00:00Z")];
    const [c] = candidates({ gudang, everSold: sold, sales: [sale("D-01-AAA", 1)] }, fresh);
    expect(c).toMatchObject({ isSlow: false, notes: ["Baru 16 hari"] });
    expect(c!.why).toBe("Laku 1 dalam 16 hari, sisa 60");
  });

  it("does not call a code slow that never left Gudang", () => {
    const [c] = candidates({ gudang });
    expect(c).toMatchObject({ isSlow: false, notes: ["Belum pernah keluar Gudang"] });
    const allStock = [{ ...gudang[0]!, warna: "HITAM", cideng: 1 }];
    expect(candidates({ gudang, allStock })[0]!.isSlow).toBe(true);
  });

  it("leaves out leftovers too few to take along", () => {
    const few = stock("D-01-AAA", { HITAM: 3 });
    const five = [product("D-01-AAA", ["HITAM", "NAVY", "SAGE", "MOCCA", "TAUPE"])];
    expect(candidates({ gudang: few, everSold: sold }, five)[0]!.isSlow).toBe(false);
  });

  it("does not pick a code by itself that is out or waiting already", () => {
    const carried = stock("D-01-AAA", { HITAM: 0 }, { ngorder: 7 });
    const [out] = candidates({ gudang, everSold: sold, carried });
    expect(out).toMatchObject({
      isSlow: true,
      isAuto: false,
      notes: ["7 pcs lagi di Ngorder"],
    });
    const pending = [transfer([{ kode: "D-01-AAA", size: "Midi", warna: "HITAM", qty: 6 }])];
    const [waiting] = candidates({ gudang, everSold: sold, pending });
    expect(waiting).toMatchObject({ isAuto: false, notes: ["6 pcs udah di surat jalan Ngorder"] });
  });

  it("puts the five most stuck codes in by itself", () => {
    const kodes = Array.from({ length: 7 }, (_, i) => `D-0${i + 1}-AAA`);
    const many = candidates(
      {
        gudang: kodes.flatMap((k, i) => stock(k, { HITAM: 20 + i })),
        everSold: Object.fromEntries(kodes.map((k) => [k, {}])),
      },
      kodes.map((k) => product(k, ["HITAM"])),
    );
    expect(many.map((c) => c.kode)).toEqual([...kodes].reverse());
    expect(Object.keys(autoSelection(many))).toEqual(
      many.slice(0, 5).map((c) => `${c.kode}__Midi__HITAM`),
    );
  });
});

describe("fitSelection", () => {
  it("cuts picks back to the stock and drops what is gone", () => {
    const rows = stock("D-01-AAA", { HITAM: 2, NAVY: 5 });
    const picked = {
      "D-01-AAA__Midi__HITAM": 3,
      "D-01-AAA__Midi__NAVY": 3,
      "D-01-AAA__Midi___": 9,
      "D-09-ZZZ__Midi__HITAM": 1,
    };
    expect(fitSelection(picked, rows)).toEqual({
      "D-01-AAA__Midi__HITAM": 2,
      "D-01-AAA__Midi__NAVY": 3,
      "D-01-AAA__Midi___": 2,
    });
  });
});

describe("texts", () => {
  const line = (selected: Record<string, number>) =>
    kodeLines({
      stock: stock("D-01-AAA", { HITAM: 9, NAVY: 9 }),
      uncolored: [],
      loc: "gudang",
      selected,
      search: "",
      order: new Map(),
    })[0]!.sizes[0]!;

  it("names series and samples, or the pieces when the series is broken", () => {
    const [h, n] = ["D-01-AAA__Midi__HITAM", "D-01-AAA__Midi__NAVY"] as const;
    expect(sizeText(line({ [h]: 3, [n]: 4 }), PACK)).toBe("3 seri + 1 sampel");
    expect(sizeText(line({ [h]: 2, [n]: 2 }), PACK)).toBe("2 seri");
    expect(sizeText(line({ [h]: 1, [n]: 4 }), PACK)).toBe("5 pcs");
  });

  it("lists colors that cannot fill the series, with the size when there are more", () => {
    const midi = stock("D-01-AAA", { "ROSE GOLD": 2, NAVY: 5 });
    expect(shortColors(midi, PACK)).toEqual(["Rose Gold cuma 2"]);
    const both = [...midi, ...stock("D-01-AAA", { NAVY: 1 }, { size: "Gamis" })];
    expect(shortColors(both, PACK)).toEqual(["Midi Rose Gold cuma 2", "Gamis Navy cuma 1"]);
  });
});

describe("findSent", () => {
  const items = [
    { kode: "D-01-AAA", size: "Midi", warna: "HITAM", qty: 3 },
    { kode: "D-01-AAA", size: "Midi", warna: "NAVY", qty: 4 },
  ];

  it("finds the same transfer that was not there before, whatever the order", () => {
    const sent = transfer([...items].reverse(), { id: "new" });
    expect(findSent([sent], { items, knownIds: ["old"] })).toBe(sent);
    expect(findSent([sent], { items, knownIds: ["new"] })).toBeUndefined();
  });

  it("does not take another transfer for it", () => {
    const other = [
      transfer(items.slice(0, 1), { id: "a" }),
      transfer(items, { id: "b", to_location: "cideng" }),
    ];
    expect(findSent(other, { items, knownIds: [] })).toBeUndefined();
  });
});

it("daysAgo counts whole days back", () => {
  expect(daysAgo(90, NOW)).toBe("2026-10-01");
});
