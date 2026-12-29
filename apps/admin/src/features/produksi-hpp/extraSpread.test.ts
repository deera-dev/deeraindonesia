import { describe, expect, it } from "vitest";
import { oskelin, wolfis } from "./components/hppTestKit";
import { mergeSpreads, splitSpreads } from "./extraSpread";

const extra = { ...wolfis, qty_dipakai: 4, untuk_n_baju: 2, qty_per_baju: 2, subtotal: 30000 };

describe("splitSpreads", () => {
  it("hands back rows saved before extra spreads existed as they are", () => {
    const old = { ...oskelin, qty_per_baju: 9.99, subtotal: 123 };
    expect(splitSpreads([old, wolfis])).toEqual({ shared: [old, wolfis], extras: [] });
    expect(splitSpreads(null)).toEqual({ shared: [], extras: [] });
  });

  it("undoes mergeSpreads", () => {
    const shared = [oskelin, wolfis].map((b) => splitSpreads([b]).shared[0]!);
    const extras = [extra, { ...extra, nama_bahan: "Katun" }, { ...extra, nama_bahan: "Katun" }];
    expect(splitSpreads(mergeSpreads(shared, extras))).toEqual({ shared, extras });
  });
});

describe("mergeSpreads", () => {
  it("keeps one row per fabric, with the extra spread in its amount and cost", () => {
    const bought = { ...extra, nama_bahan: " wolfis ", harga_satuan: 16000, subtotal: 32000 };
    const rows = mergeSpreads([oskelin, wolfis], [bought]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toBe(oskelin);
    expect(rows[1]).toMatchObject({
      qty_dipakai: 1.5,
      qty_per_baju: 2.75,
      subtotal: 43250,
      extra_spreads: [bought],
    });
  });

  it("gives a fabric bought in another unit its own row", () => {
    const rows = mergeSpreads([wolfis], [{ ...extra, satuan: "kg" }]);
    expect(rows.map((r) => r.is_extra_spread)).toEqual([undefined, true]);
  });
});
