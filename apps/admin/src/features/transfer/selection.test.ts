import type { StokWarnaRow } from "@deera/shared/features/stok/schema";
import { describe, expect, it } from "vitest";
import {
  addSeri,
  buildTransferItems,
  kodeLines,
  overStock,
  removeSeri,
  type SelectedMap,
  seedFromStock,
  selectedFromItems,
  uncoloredRows,
  withoutKode,
  withQty,
} from "./selection";

const row = (kode: string, size: string, warna: string, gudang: number): StokWarnaRow => ({
  id: `${kode}-${size}-${warna}`,
  kode,
  size,
  warna,
  gudang,
  cideng: 0,
  tegalgubug: 0,
  ngorder: 0,
});
const STOCK = [
  row("D-1", "Midi", "HITAM", 5),
  row("D-1", "Midi", "NAVY", 2),
  row("D-1", "Midi", "_", 3),
  row("D-1", "Gamis", "HITAM", 1),
  row("D-2", "Midi", "_", 4),
];
const linesOf = (selected: SelectedMap, search = "", order = new Map<string, number>()) =>
  kodeLines({
    stock: STOCK,
    uncolored: uncoloredRows(STOCK, "gudang", selected),
    loc: "gudang",
    selected,
    search,
    order,
  });
const midi = (selected: SelectedMap) =>
  linesOf(selected)
    .find((k) => k.kode === "D-1")!
    .sizes.find((s) => s.size === "Midi")!;

describe("series", () => {
  it("counts complete series over the colors in stock, loose pieces apart", () => {
    expect(midi({})).toMatchObject({ stok: 10, seriMax: 2, seriLeft: 2, seri: 0, pcs: 0 });
    const chosen = { "D-1__Midi__HITAM": 3, "D-1__Midi__NAVY": 1, "D-1__Midi___": 2 };
    expect(midi(chosen)).toMatchObject({ seri: 1, pcs: 6, lebih: 4, seriLeft: 1 });
  });

  it("adds one piece per color, never the uncolored stock", () => {
    expect(addSeri({}, midi({}))).toEqual({ "D-1__Midi__HITAM": 1, "D-1__Midi__NAVY": 1 });
  });

  it("changes nothing when a color runs short", () => {
    const full = addSeri(addSeri({}, midi({})), midi(addSeri({}, midi({}))));
    expect(full).toEqual({ "D-1__Midi__HITAM": 2, "D-1__Midi__NAVY": 2 });
    expect(midi(full)).toMatchObject({ seriLeft: 0, canAdd: true });
    expect(addSeri(full, midi(full))).toBe(full);
  });

  it("takes one series out and drops colors that reach zero", () => {
    const chosen = { "D-1__Midi__HITAM": 3, "D-1__Midi__NAVY": 1 };
    expect(removeSeri(chosen, midi(chosen))).toEqual({ "D-1__Midi__HITAM": 2 });
    const uneven = { "D-1__Midi__HITAM": 3 };
    expect(removeSeri(uneven, midi(uneven))).toBe(uneven);
  });

  it("stock without any color has no series", () => {
    const plain = linesOf({}).find((k) => k.kode === "D-2")!.sizes[0]!;
    expect(plain).toMatchObject({ seriMax: 0, colors: [], canAdd: true });
    expect(plain.uncolored).toMatchObject({ key: "D-2__Midi___", available: 4 });
  });
});

describe("never more than the stock of a size", () => {
  const free = (selected: SelectedMap) =>
    midi(selected).colors.map((c) => [c.warna, c.stok, c.available]);

  it("uncolored pieces leave less for the colors and the series", () => {
    expect(free({ "D-1__Midi___": 6 })).toEqual([
      ["HITAM", 5, 4],
      ["NAVY", 2, 2],
    ]);
    expect(midi({ "D-1__Midi___": 6 })).toMatchObject({ seriMax: 2, seriLeft: 2 });
    expect(midi({ "D-1__Midi___": 7 })).toMatchObject({ seriLeft: 1, canAdd: true });
    const full = { "D-1__Midi___": 10 };
    expect(midi(full)).toMatchObject({ seriLeft: 0, canAdd: false });
    expect(addSeri(full, midi(full))).toBe(full);
  });

  it("an odd remainder does not make a series that is too large", () => {
    expect(midi({ "D-1__Midi___": 9 })).toMatchObject({ seriLeft: 0, canAdd: true });
  });

  it("names the size or the color that is above its stock", () => {
    expect(overStock(linesOf({ "D-1__Midi___": 5, "D-1__Midi__HITAM": 5 }))).toEqual([]);
    expect(overStock(linesOf({ "D-1__Midi___": 7, "D-1__Midi__HITAM": 5 }))).toEqual([
      { kode: "D-1", size: "Midi", warna: null, qty: 12, stok: 10 },
    ]);
    expect(overStock(linesOf({ "D-1__Midi__NAVY": 3 }))).toEqual([
      { kode: "D-1", size: "Midi", warna: "NAVY", qty: 3, stok: 2 },
    ]);
  });
});

describe("what gets saved", () => {
  it("lists items in stock order, uncolored pieces flagged, the shape the server knows", () => {
    const selected = { "D-2__Midi___": 4, "D-1__Midi___": 2, "D-1__Midi__HITAM": 1 };
    const uncolored = uncoloredRows(STOCK, "gudang", selected);
    expect(buildTransferItems(STOCK, uncolored, selected)).toEqual([
      { kode: "D-1", size: "Midi", warna: "HITAM", qty: 1 },
      { kode: "D-1", size: "Midi", warna: "_", qty: 2, aggregate: true },
      { kode: "D-2", size: "Midi", warna: "_", qty: 4, aggregate: true },
    ]);
  });

  it("offers uncolored pieces only next to other stock rows, minus the chosen colors", () => {
    const rows = uncoloredRows(STOCK, "gudang", { "D-1__Midi__HITAM": 4 });
    expect(rows.map((r) => [r.id, r.warna, r.gudang])).toEqual([["D-1::Midi", "_", 6]]);
  });

  it("leaves out pieces whose stock row is gone", () => {
    expect(buildTransferItems(STOCK, [], { "D-9__Midi__HITAM": 2 })).toEqual([]);
  });

  it("caps an amount to the stock and forgets zero", () => {
    expect(withQty({}, "a", 9, 4)).toEqual({ a: 4 });
    expect(withQty({ a: 1, b: 2 }, "a", 0, 4)).toEqual({ b: 2 });
  });

  it("clears one code, not another that starts the same", () => {
    expect(withoutKode({ "D-1__Midi__X": 1, "D-11__Midi__X": 2 }, "D-1")).toEqual({
      "D-11__Midi__X": 2,
    });
  });
});

describe("starting from an existing transfer", () => {
  const items = [
    { kode: "D-1", size: "Midi", warna: "HITAM", qty: 9 },
    { kode: "D-1", size: "Midi", warna: "_", qty: 8, aggregate: true },
    { kode: "D-9", size: "Midi", warna: "HITAM", qty: 1 },
  ];

  it("edit keeps the saved amounts as they are", () => {
    expect(selectedFromItems(items)).toEqual({
      "D-1__Midi__HITAM": 9,
      "D-1__Midi___": 8,
      "D-9__Midi__HITAM": 1,
    });
  });

  it("a copy never takes more than the stock there now, and counts what is gone", () => {
    expect(seedFromStock(items, STOCK, "gudang")).toEqual({
      selected: { "D-1__Midi__HITAM": 5, "D-1__Midi___": 5 },
      dropped: 1,
    });
  });
});

describe("list", () => {
  it("finds by code, size and color, and follows the product order", () => {
    const order = new Map([
      ["D-2", 0],
      ["D-1", 1],
    ]);
    expect(linesOf({}, "", order).map((k) => k.kode)).toEqual(["D-2", "D-1"]);
    expect(linesOf({}, "gamis").map((k) => k.sizes.map((s) => s.size))).toEqual([["Gamis"]]);
    expect(linesOf({}, "navy").map((k) => k.sizes.map((s) => s.size))).toEqual([["Midi"]]);
    expect(linesOf({}, "d-1")[0]!.sizes.map((s) => s.size)).toEqual(["Gamis", "Midi"]);
    expect(linesOf({}, "zzz")).toEqual([]);
  });
});
