import { describe, expect, it } from "vitest";
import {
  byCodeDistance,
  colorGroups,
  looksLikeTwin,
  MAIN_KEY,
  prints,
  productInfo,
} from "./groups.ts";
import { COLLAGE_ID, gen, product, sourceSetRow } from "./testData.ts";

const info = (kode: string, warna: string[], sizes: string[]) =>
  productInfo(product(kode, warna, sizes));

describe("productInfo", () => {
  it("reads colours and sizes and leaves out empty ones", () => {
    expect(
      productInfo({ kode: "D-1", image: null, warna: ["HITAM", "", "_"], variants: [{}, null] }),
    ).toEqual({ kode: "D-1", image: null, warna: ["HITAM"], sizes: [] });
    expect(info("D-1-A", [], ["Midi", "Midi Jumbo"]).sizes).toEqual(["Midi", "Midi Jumbo"]);
  });
});

describe("colorGroups", () => {
  it("puts front and back of one colour together", () => {
    const groups = colorGroups(sourceSetRow(), []);
    expect(groups.map((g) => [g.key, g.warna, g.gens.map((x) => x.id)])).toEqual([
      [MAIN_KEY, "HITAM", ["u", "a"]],
      ["seri:MARUN", "MARUN", ["s1", "s1b"]],
      ["seri:NAVY", "NAVY", ["s2"]],
    ]);
  });

  it("offers no colour without a finished front photo", () => {
    const set = sourceSetRow({
      ai_generations: [
        gen("u", "utama", null, { status: "failed" }),
        gen("a", "angle"),
        gen("s", "seri", "NAVY"),
      ],
    });
    expect(colorGroups(set, []).map((g) => g.key)).toEqual(["seri:NAVY"]);
  });

  it("doesn't guess the main colour when the set contradicts itself", () => {
    const set = sourceSetRow({ product_warna: "marun" });
    expect(colorGroups(set, ["HITAM", "MARUN", "NAVY", "ABU"])[0]?.warna).toBeNull();
    expect(colorGroups(set, ["HITAM", "MARUN", "NAVY"])[0]?.warna).toBe("HITAM");
  });
});

describe("prints", () => {
  it("lists only finished pictures with a code on them", () => {
    const set = sourceSetRow({
      lineup_color_refs: [{ warna: "HITAM", image: "x" }],
      ai_generations: [
        gen("u", "utama"),
        gen(COLLAGE_ID, "kolase_pilihan"),
        gen("l", "kolase_warna"),
        gen("old", "kolase_gabungan"),
        gen("f", "kolase_pilihan", null, { status: "failed" }),
      ],
    });
    expect(prints(set).map((p) => [p.id, p.kind, p.warna])).toEqual([
      [COLLAGE_ID, "collage", []],
      ["l", "lineup", ["HITAM"]],
    ]);
  });
});

describe("looksLikeTwin", () => {
  const a = info("D-132-JTB", ["HITAM", "MARUN"], ["Midi Jumbo"]);

  it("wants the same fabric, other sizes and a shared colour", () => {
    expect(looksLikeTwin(a, info("D-133-JTB", ["hitam"], ["Gamis"]))).toBe(true);
    expect(looksLikeTwin(a, info("D-133-TUL", ["HITAM"], ["Gamis"]))).toBe(false);
    expect(looksLikeTwin(a, info("D-133-JTB", ["HITAM"], ["Midi Jumbo", "Gamis"]))).toBe(false);
    expect(looksLikeTwin(a, info("D-133-JTB", ["NAVY"], ["Gamis"]))).toBe(false);
    expect(looksLikeTwin(a, info("D-133-JTB", ["HITAM"], []))).toBe(false);
    expect(looksLikeTwin(a, a)).toBe(false);
  });

  it("puts the nearest number first", () => {
    const list = [{ kode: "D-90-JTB" }, { kode: "D-133-JTB" }, { kode: "D-130-JTB" }];
    expect(list.sort(byCodeDistance("D-132-JTB")).map((p) => p.kode)).toEqual([
      "D-133-JTB",
      "D-130-JTB",
      "D-90-JTB",
    ]);
  });
});
