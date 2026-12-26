import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
}));

import {
  addItemToList,
  breakdownOf,
  effectiveQty,
  maxQtyByLocation,
  pendingRemoveFor,
  setBreakdownLocQty,
  withLocationQty,
  withoutPending,
} from "./editSaleUtils";

const simple = { kode: "D-01", size: "Midi", harga: 100000, qty: 2 };
const warna = {
  kode: "D-02",
  size: "Gamis",
  harga: 200000,
  warna: [
    { nama: "HITAM", qty: 1 },
    { nama: "MERAH", qty: 2 },
  ],
};

describe("effectiveQty / breakdownOf / setBreakdownLocQty", () => {
  it("counts colours or the plain qty", () => {
    expect(effectiveQty(warna)).toBe(3);
    expect(effectiveQty(simple)).toBe(2);
  });

  it("puts everything at the sale location when there is no breakdown", () => {
    expect(breakdownOf(undefined, 2, "cideng")).toEqual([{ location: "cideng", qty: 2 }]);
  });

  it("sets or drops one location", () => {
    const b = [{ location: "gudang", qty: 2 }];
    expect(setBreakdownLocQty(b, "cideng", 1)).toEqual([
      { location: "gudang", qty: 2 },
      { location: "cideng", qty: 1 },
    ]);
    expect(setBreakdownLocQty(b, "gudang", 0)).toEqual([]);
  });
});

describe("withLocationQty", () => {
  it("changes a plain item's qty at one location", () => {
    const next = withLocationQty([simple], 0, null, "gudang", 3, "gudang");
    expect(next![0]).toMatchObject({ qty: 3, breakdown: [{ location: "gudang", qty: 3 }] });
  });

  it("changes one colour", () => {
    const next = withLocationQty([warna], 0, "HITAM", "gudang", 4, "gudang");
    expect((next![0] as any).warna[0]).toMatchObject({ nama: "HITAM", qty: 4 });
    expect((next![0] as any).warna[1]).toEqual({ nama: "MERAH", qty: 2 });
  });

  it("asks to remove when the total reaches 0", () => {
    expect(withLocationQty([simple], 0, null, "gudang", 0, "gudang")).toBe("remove");
    expect(withLocationQty([warna], 0, "HITAM", "gudang", 0, "gudang")).toBe("remove");
  });

  it("does nothing for a wrong row", () => {
    expect(withLocationQty([simple], 5, null, "gudang", 1, "gudang")).toBeNull();
    expect(withLocationQty([simple], 0, "HITAM", "gudang", 1, "gudang")).toBeNull();
  });
});

describe("withoutPending / pendingRemoveFor", () => {
  it("labels what will be removed", () => {
    expect(pendingRemoveFor([simple], 0)).toEqual({ kind: "item", idx: 0, label: "D-01 — Midi" });
    expect(pendingRemoveFor([warna], 0, "HITAM")).toEqual({
      kind: "warna",
      itemIdx: 0,
      warnaName: "HITAM",
      label: "HITAM (D-02 — Gamis)",
    });
  });

  it("removes an item, but never the last one", () => {
    expect(withoutPending([simple, warna], { kind: "item", idx: 0 } as never)).toEqual([warna]);
    expect(withoutPending([simple], { kind: "item", idx: 0 } as never)).toBe("last-item");
  });

  it("removes a colour, and the item when it was its last colour", () => {
    const one = withoutPending([warna], { kind: "warna", itemIdx: 0, warnaName: "HITAM" } as never);
    expect((one[0] as any).warna).toEqual([{ nama: "MERAH", qty: 2 }]);
    const lastColour = { ...warna, warna: [{ nama: "HITAM", qty: 1 }] };
    expect(
      withoutPending([simple, lastColour], {
        kind: "warna",
        itemIdx: 1,
        warnaName: "HITAM",
      } as never),
    ).toEqual([simple]);
    expect(
      withoutPending([lastColour], { kind: "warna", itemIdx: 0, warnaName: "HITAM" } as never),
    ).toBe("last-item");
  });
});

describe("addItemToList", () => {
  const plainProduct = { kode: "D-01", nama: "A", hpp: 50000, warna: [] };
  const warnaProduct = { kode: "D-02", nama: "B", hpp: 90000, warna: ["HITAM", "MERAH"] };

  it("adds to an existing plain item at the sale location", () => {
    const next = addItemToList(
      [simple],
      { product: plainProduct, size: "Midi", harga: 100000, qty: 1, warnaQty: {} },
      "gudang",
    );
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ qty: 3, breakdown: [{ location: "gudang", qty: 3 }] });
  });

  it("adds a new plain item", () => {
    const next = addItemToList(
      [warna],
      { product: plainProduct, size: "Midi", harga: 120000, qty: 2, warnaQty: {} },
      "cideng",
    );
    expect(next[1]).toEqual({
      kode: "D-01",
      nama: "A",
      size: "Midi",
      harga: 120000,
      qty: 2,
      hpp: 50000,
      breakdown: [{ location: "cideng", qty: 2 }],
    });
  });

  it("adds colours to an existing colour item", () => {
    const next = addItemToList(
      [warna],
      {
        product: warnaProduct,
        size: "Gamis",
        harga: 200000,
        qty: 1,
        warnaQty: { HITAM: 2, PUTIH: 1 },
      },
      "gudang",
    );
    expect(next[0].warna).toEqual([
      { nama: "HITAM", qty: 3, breakdown: [{ location: "gudang", qty: 3 }] },
      { nama: "MERAH", qty: 2 },
      { nama: "PUTIH", qty: 1, breakdown: [{ location: "gudang", qty: 1 }] },
    ]);
  });

  it("ignores a colour product with nothing chosen", () => {
    const list = [simple];
    expect(
      addItemToList(
        list,
        { product: warnaProduct, size: "Gamis", harga: 1, qty: 1, warnaQty: { HITAM: 0 } },
        "gudang",
      ),
    ).toBe(list);
  });
});

describe("maxQtyByLocation", () => {
  it("has no limit for an unknown product", () => {
    expect(maxQtyByLocation(undefined, [], "X", "Midi", "_", "gudang")).toEqual({
      gudang: Infinity,
      cideng: Infinity,
      tegalgubug: Infinity,
    });
  });
});
