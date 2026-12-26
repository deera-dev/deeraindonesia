import { describe, expect, it } from "vitest";
import { applyReturs, buildReturView, linkReturs, returRefOf } from "./returUtils";

const sale = {
  id: "s1",
  client_ref: "ref-1",
  type: "sale",
  date: "2026-12-11",
  created_at: "2026-12-11T08:00:00Z",
  pelanggan_id: "p1",
  buyer_name: "DUTA SQUARE",
  discount: 0,
  total: 440000 + 660000,
  items: [
    { kode: "D-093-ZAH", size: "Midi", harga: 220000, warna: [{ nama: "COKLAT TUA", qty: 2 }] },
    { kode: "D-094-ZAH", size: "Midi", harga: 220000, warna: [{ nama: "UNGU", qty: 3 }] },
  ],
};

const oldRetur = {
  id: "r1",
  type: "retur",
  date: "2026-12-21",
  created_at: "2026-12-21T07:50:00Z",
  pelanggan_id: null,
  buyer_name: "Duta Square",
  total: 220000,
  items: [
    { kode: "D-093-ZAH", size: "Midi", harga: 220000, warna: [{ nama: "COKLAT TUA", qty: 1 }] },
  ],
};

describe("returRefOf", () => {
  it("prefers client_ref, then supabase_id, then a uuid id", () => {
    expect(returRefOf({ client_ref: "c", supabase_id: "s", id: 5 })).toBe("c");
    expect(returRefOf({ supabase_id: "s", id: 5 })).toBe("s");
    expect(returRefOf({ id: "uuid" })).toBe("uuid");
    expect(returRefOf({ id: 5 })).toBeNull();
  });
});

describe("linkReturs", () => {
  it("links an old retur without reference to the latest matching sale of the same buyer", () => {
    const older = { ...sale, id: "s0", client_ref: "ref-0", created_at: "2026-12-01T08:00:00Z" };
    const links = linkReturs([older, sale, oldRetur]);
    expect(links.retursFor(sale)).toEqual([oldRetur]);
    expect(links.retursFor(older)).toEqual([]);
    expect(links.originOf(oldRetur)).toBe(sale);
  });

  it("skips a sale that does not hold the returned item", () => {
    const other = {
      ...sale,
      id: "s2",
      client_ref: "ref-2",
      created_at: "2026-12-15T08:00:00Z",
      items: [{ kode: "D-01-DNM", size: "Midi", harga: 190000, qty: 1 }],
    };
    const links = linkReturs([sale, other, oldRetur]);
    expect(links.retursFor(sale)).toEqual([oldRetur]);
    expect(links.retursFor(other)).toEqual([]);
  });

  it("uses retur_dari when present, also for an extra retur list", () => {
    const retur = {
      ...oldRetur,
      id: "r2",
      items: oldRetur.items.map((i) => ({ ...i, retur_dari: "ref-1" })),
    };
    const links = linkReturs([sale], [retur as never]);
    expect(links.retursFor(sale)).toEqual([retur]);
  });

  it("does not guess when retur_dari points to a sale that is not loaded", () => {
    const retur = {
      ...oldRetur,
      items: oldRetur.items.map((i) => ({ ...i, retur_dari: "other" })),
    };
    expect(linkReturs([sale, retur]).retursFor(sale)).toEqual([]);
  });

  it("ignores a retur made before the sale", () => {
    const early = { ...oldRetur, created_at: "2026-12-01T00:00:00Z" };
    expect(linkReturs([sale, early]).retursFor(sale)).toEqual([]);
  });
});

describe("applyReturs", () => {
  it("reduces item qty and total and adds retur_info", () => {
    const out = applyReturs(sale, [oldRetur]);
    expect(out.items[0].warna).toEqual([{ nama: "COKLAT TUA", qty: 1 }]);
    expect(out.items[1]).toEqual(sale.items[1]);
    expect(out.total).toBe(sale.total - 220000);
    expect(out.retur_info).toEqual({ count: 1, pcs: 1, total: 220000 });
    expect(sale.items[0].warna[0].qty).toBe(2);
  });

  it("drops colors and items that are fully returned", () => {
    const full = {
      ...oldRetur,
      total: 440000,
      items: [{ ...oldRetur.items[0], warna: [{ nama: "COKLAT TUA", qty: 2 }] }],
    };
    const out = applyReturs(sale, [full]);
    expect(out.items).toHaveLength(1);
    expect(out.items[0].kode).toBe("D-094-ZAH");
  });

  it("handles items without warna", () => {
    const s = {
      ...sale,
      total: 300000,
      items: [{ kode: "A", size: "Midi", harga: 100000, qty: 3 }],
    };
    const r = {
      ...oldRetur,
      total: 100000,
      items: [{ kode: "A", size: "Midi", harga: 100000, qty: 1 }],
    };
    const out = applyReturs(s, [r]);
    expect(out.items[0].qty).toBe(2);
    expect(out.total).toBe(200000);
  });

  it("shrinks the discount so subtotal minus discount equals the new total", () => {
    const s = { ...sale, total: 1100000 - 110000, discount: 110000 };
    const r = { ...oldRetur, total: 198000 };
    const out = applyReturs(s, [r]);
    const subtotal = out.items.reduce(
      (sum, i) => sum + i.warna.reduce((a, w) => a + w.qty, 0) * i.harga,
      0,
    );
    expect(out.total).toBe(990000 - 198000);
    expect(subtotal - out.discount).toBe(out.total);
  });

  it("returns the sale unchanged when there is no retur", () => {
    expect(applyReturs(sale, [])).toBe(sale);
  });
});

describe("buildReturView", () => {
  it("leaves retur rows as they are and nets the original sale", () => {
    const view = buildReturView([oldRetur, sale]);
    expect(view.viewOf(oldRetur)).toBe(oldRetur);
    expect(view.viewOf(sale).total).toBe(sale.total - 220000);
    expect(view.originOf(oldRetur)).toBe(sale);
  });
});
