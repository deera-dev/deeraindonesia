import { describe, expect, it } from "vitest";
import {
  type FinishingStock,
  firstChoice,
  planStock,
  type StockChoice,
  type StockRow,
  toSettle,
} from "./finishingStock";

const row = (warna: string, cut: number, extra: Partial<StockRow> = {}): StockRow => ({
  size: "Midi",
  warna,
  cut,
  out: 0,
  gudang: 0,
  other: 0,
  reject: 0,
  recorded: 0,
  ...extra,
});
const stock = (finished: number, rows: StockRow[], extra = {}): FinishingStock => ({
  finished,
  here: finished,
  counted: null,
  rows,
  stamp: "s",
  ...extra,
});
const plan = (s: FinishingStock, choice: Partial<StockChoice> = {}) =>
  planStock(s, { ...firstChoice(s), ...choice });
const moves = (s: FinishingStock, choice: Partial<StockChoice> = {}) =>
  Object.fromEntries(plan(s, choice).changes.map((c) => [c.warna, c.to - c.from]));

describe("finishing equals production", () => {
  it("D-132-JTB: 20 finished, 3 out, 17 left, one color recorded 2 too high", () => {
    const s = stock(20, [
      row("MERAH", 7, { gudang: 5, out: 1 }),
      row("KREM", 5, { gudang: 6, out: 1 }),
      row("HITAM", 8, { gudang: 5, out: 1 }),
    ]);
    expect(plan(s)).toMatchObject({ status: "ready", left: 17, missing: 0 });
    expect(moves(s)).toEqual({ MERAH: 1, KREM: -2, HITAM: 2 });
  });

  it("adds nothing again once it is right", () => {
    const s = stock(20, [row("A", 12, { gudang: 9, out: 3 }), row("B", 8, { other: 8 })]);
    expect(plan(s)).toMatchObject({ status: "same", changes: [] });
  });

  it("goods at the markets and ngorder are not missing from Gudang", () => {
    const s = stock(20, [row("A", 20, { gudang: 4, other: 12, out: 2 })]);
    expect(moves(s)).toEqual({ A: 2 });
  });

  it("stock without a color goes to the colors", () => {
    const s = stock(15, [row("A", 10), row("B", 5), row("_", 0, { gudang: 15 })]);
    expect(moves(s)).toEqual({ A: 10, B: 5, _: -15 });
  });

  it("a color that sold more than was made comes off a color that would be added", () => {
    const s = stock(10, [row("A", 5, { out: 6 }), row("B", 5, { gudang: 2, out: 1 })]);
    expect(plan(s).left).toBe(3);
    expect(moves(s)).toEqual({ B: 1 });
  });

  it("too many at a market: nothing is added for them, and it says so", () => {
    const s = stock(10, [row("A", 5, { other: 7 }), row("B", 5, { gudang: 5 })]);
    expect(plan(s)).toMatchObject({ status: "same", surplusElsewhere: 2 });
  });
});

describe("finishing below production", () => {
  const two = (finished: number, extra = {}) =>
    stock(finished, [row("A", 10), row("B", 10)], extra);

  it("asks for the color, then takes it as rejected", () => {
    expect(plan(two(18))).toMatchObject({ status: "pick", missing: 2, unpicked: 2 });
    const short = { Midi__A: 2 };
    expect(moves(two(18), { short })).toEqual({ A: 8, B: 10 });
    const choice = { ...firstChoice(two(18)), short };
    expect(toSettle("D-01", two(18), choice, planStock(two(18), choice))).toEqual({
      kode: "D-01",
      stamp: "s",
      reject: [{ size: "Midi", warna: "A", qty: 2 }],
      later: [],
      gudang: [
        { size: "Midi", warna: "A", qty: 8 },
        { size: "Midi", warna: "B", qty: 10 },
      ],
    });
  });

  it("fills in a small shortage when there is one color, and asks about a big one", () => {
    expect(moves(stock(18, [row("A", 20)]))).toEqual({ A: 18 });
    expect(plan(stock(10, [row("A", 20)])).status).toBe("pick");
  });

  it("the rest is not finished yet: only finished pieces go in", () => {
    const choice = { reason: "later" as const, short: { Midi__B: 10 } };
    expect(moves(two(10), choice)).toEqual({ A: 10 });
    const settled = toSettle(
      "D-01",
      two(10),
      { ...firstChoice(two(10)), ...choice },
      plan(two(10), choice),
    );
    expect(settled).toMatchObject({ reject: [], later: [{ warna: "B", qty: 10 }] });
  });

  it("the rest is not finished yet, but is in Gudang since it was cut: nothing to do", () => {
    const s = stock(10, [
      row("A", 10, { gudang: 10, recorded: 10 }),
      row("B", 10, { gudang: 10, recorded: 10 }),
    ]);
    expect(plan(s, { reason: "later", short: {} })).toMatchObject({ status: "later", changes: [] });
    expect(moves(s, { short: { Midi__B: 10 } })).toEqual({ B: -10 });
  });

  it("remembers rejects, and drops them when they were finished after all", () => {
    const rows = [row("A", 10, { gudang: 8, reject: 2 }), row("B", 10, { gudang: 10 })];
    expect(plan(stock(18, rows))).toMatchObject({ status: "same", unpicked: 0 });
    expect(plan(stock(19, rows))).toMatchObject({ status: "pick", unpicked: -1 });
    const all = stock(20, rows);
    expect(moves(all)).toEqual({ A: 2 });
    expect(toSettle("D-01", all, firstChoice(all), plan(all)).reject).toEqual([]);
  });
});

describe("a newer stock count", () => {
  const counted = (c: "after" | "before", gudang: number, here = 20) =>
    stock(20, [row("A", 20, { gudang })], { counted: c, here });

  it("is never overwritten without asking", () => {
    expect(plan(counted("after", 17))).toMatchObject({ status: "counted" });
    expect(plan(counted("after", 17), { basis: "count" })).toMatchObject({
      status: "same",
      changes: [],
    });
    expect(moves(counted("after", 17), { basis: "finishing" })).toEqual({ A: 3 });
    expect(plan(counted("after", 20)).status).toBe("same");
  });

  it("between two weeks only matters when it found something else than was finished then", () => {
    expect(plan(counted("before", 12, 8)).status).toBe("ready");
    expect(plan(counted("before", 11, 8)).status).toBe("counted");
  });
});

describe("numbers that can't be right", () => {
  it("stops with the reason", () => {
    expect(plan(stock(5, [row("A", 0, { gudang: 5 })])).problem).toContain("catatan produksi");
    expect(plan(stock(47, [row("A", 40)])).problem).toContain("lebih banyak dari produksi 40");
    expect(plan(stock(10, [row("A", 40, { out: 30 })])).problem).toContain("finishing 10 pcs");
  });
});
