import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import { sources, targets } from "./sources.ts";
import { product, SOURCE_ID, sourceSetRow } from "./testData.ts";

const jumbo = product("D-132-JTB", ["HITAM", "MARUN", "NAVY"], ["Midi Jumbo"]);
const gamis = product("D-133-JTB", ["HITAM", "MARUN"], ["Gamis"]);
const other = product("D-90-JTB", ["ABU"], ["Gamis"]);

describe("sources", () => {
  it("shows the twin first and marks it", async () => {
    const twinSet = sourceSetRow();
    const otherSet = sourceSetRow({ id: "s2", product_kode: "D-90-JTB" });
    const { db, calls } = fakeDb([
      { data: gamis },
      { data: [jumbo, gamis, other] },
      { data: [twinSet] },
      { data: [twinSet, otherSet] },
      { data: [other] },
    ]);
    const result = await sources(db, { kode: "D-133-JTB" });
    expect(result.target).toMatchObject({ kode: "D-133-JTB", sizes: ["Gamis"] });
    expect(result.sources.map((s) => [s.kode, s.twin])).toEqual([
      ["D-132-JTB", true],
      ["D-90-JTB", false],
    ]);
    expect(result.sources[0]).toMatchObject({ sizes: ["Midi Jumbo"], published: false });
    expect(result.sources[0]?.colors.map((c) => [c.warna, c.photos])).toEqual([
      ["HITAM", 2],
      ["MARUN", 2],
      ["NAVY", 1],
    ]);
    expect(result.sources[0]?.prints).toHaveLength(1);
    expect(opArgs(calls[1], "ilike")).toEqual([["kode", "%-JTB"]]);
    expect(opArgs(calls[2], "in")).toContainEqual(["product_kode", ["D-132-JTB"]]);
  });

  it("leaves out sets without a finished front photo", async () => {
    const { db } = fakeDb([
      { data: gamis },
      { data: [] },
      { data: [sourceSetRow({ ai_generations: [] })] },
      { data: [jumbo] },
    ]);
    expect((await sources(db, { kode: "D-133-JTB", search: "132" })).sources).toEqual([]);
  });
});

describe("targets", () => {
  it("offers the twin code and says which codes already have photos", async () => {
    const { db } = fakeDb([
      { data: sourceSetRow() },
      { data: jumbo },
      { data: [jumbo, gamis, other] },
      { data: [other, gamis] },
      { data: [{ product_kode: "D-90-JTB" }] },
    ]);
    const result = await targets(db, { setId: SOURCE_ID, search: "D" });
    expect(result.source?.kode).toBe("D-132-JTB");
    expect(result.products.map((p) => [p.kode, p.twin, p.hasPhotos])).toEqual([
      ["D-133-JTB", true, false],
      ["D-90-JTB", false, true],
    ]);
  });

  it("offers nothing for a set that isn't finished or is a sample", async () => {
    const running = fakeDb([{ data: sourceSetRow({ status: "processing" }) }, { data: jumbo }]);
    expect(await targets(running.db, { setId: SOURCE_ID })).toEqual({ source: null, products: [] });
    const sample = fakeDb([{ data: sourceSetRow({ product_kode: null }) }]);
    expect(await targets(sample.db, { setId: SOURCE_ID })).toEqual({ source: null, products: [] });
  });
});
