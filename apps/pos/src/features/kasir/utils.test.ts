import { describe, expect, it } from "vitest";
import type { PosProduct } from "../../shared/types";
import type { CartItem } from "./schema";
import {
  addSeriToLine,
  nextSeri,
  removeSeriFromLine,
  sameDraft,
  seriLeft,
  sizeInfos,
  warnaSummary,
} from "./utils";

const gudang = { location: "gudang", gabungan: false };
const empty = { warna: {}, breakdown: {} };
const product: PosProduct = {
  kode: "D-01",
  warna: ["HITAM", "MERAH", "NAVY"],
  variants: [{ size: "Midi", harga: 100000 }],
  stokByWarna: {
    Midi: {
      HITAM: { gudang: 2, cideng: 1 },
      MERAH: { gudang: 1, cideng: 0 },
      NAVY: { gudang: 0, cideng: 3 },
    },
  },
};

describe("nextSeri", () => {
  it("skips colors without stock and stops at the stock", () => {
    const first = nextSeri(product, "Midi", empty, gudang);
    expect(first.warna).toEqual({ HITAM: 1, MERAH: 1 });
    expect(nextSeri(product, "Midi", first, gudang).warna).toEqual({ HITAM: 2, MERAH: 1 });
  });

  it("shares pieces that have no color yet between the colors", () => {
    const pending = { ...product, stokByWarna: { Midi: { _: { gudang: 2 } } } };
    expect(nextSeri(pending, "Midi", empty, gudang).warna).toEqual({ HITAM: 1, MERAH: 1 });
  });

  it("goes on in the next location when all locations count", () => {
    const all = { location: "gudang", gabungan: true };
    const draft = { warna: { HITAM: 2 }, breakdown: { HITAM: { gudang: 2 } } };
    const next = nextSeri(product, "Midi", draft, all);
    expect(next.warna).toEqual({ HITAM: 3, MERAH: 1, NAVY: 1 });
    expect(next.breakdown.HITAM).toEqual({ gudang: 2, cideng: 1, tegalgubug: 0 });
    expect(next.breakdown.NAVY).toEqual({ gudang: 0, cideng: 1, tegalgubug: 0 });
  });
});

describe("addSeriToLine", () => {
  it("returns null when nothing can be added", () => {
    const soldOut = { ...product, stokByWarna: {} };
    expect(addSeriToLine(soldOut, "Midi", undefined, gudang)).toBeNull();
  });

  it("never adds a seri that misses a color, however much of the others is left", () => {
    const line = { warna: addSeriToLine(product, "Midi", undefined, gudang) } as CartItem;
    expect(line.warna!.map((w) => [w.nama, w.qty])).toEqual([
      ["HITAM", 1],
      ["MERAH", 1],
    ]);
    expect(addSeriToLine(product, "Midi", line, gudang)).toBeNull();
  });
});

describe("seriLeft", () => {
  it("is set by the color with the least stock", () => {
    const stok = { HITAM: { gudang: 9 }, MERAH: { gudang: 4 }, NAVY: { gudang: 2 } };
    const full = { ...product, stokByWarna: { Midi: stok } };
    expect(seriLeft(full, "Midi", empty, gudang)).toBe(2);
    const picked = { warna: { NAVY: 1 }, breakdown: {} };
    expect(seriLeft(full, "Midi", picked, gudang)).toBe(1);
  });

  it("lets pieces without a color fill up a short color", () => {
    const stok = { HITAM: { gudang: 1 }, MERAH: { gudang: 1 }, NAVY: { gudang: 1 } };
    const pending = { ...product, stokByWarna: { Midi: { ...stok, _: { gudang: 4 } } } };
    expect(seriLeft(pending, "Midi", empty, gudang)).toBe(2);
  });

  it("counts other locations when they are on", () => {
    expect(seriLeft(product, "Midi", empty, { location: "gudang", gabungan: true })).toBe(1);
  });
});

describe("removeSeriFromLine", () => {
  it("takes one of each color and leaves loose pieces", () => {
    const line = {
      warna: [
        { nama: "HITAM", qty: 2, breakdown: [{ location: "gudang", qty: 2 }] },
        { nama: "MERAH", qty: 1, breakdown: [{ location: "gudang", qty: 1 }] },
      ],
    } as CartItem;
    expect(removeSeriFromLine(product, "Midi", line, gudang)).toEqual([
      { nama: "HITAM", qty: 1, breakdown: [{ location: "gudang", qty: 1 }] },
    ]);
  });

  it("gives other locations their pieces back first", () => {
    const line = {
      warna: [
        {
          nama: "HITAM",
          qty: 3,
          breakdown: [
            { location: "gudang", qty: 2 },
            { location: "cideng", qty: 1 },
          ],
        },
      ],
    } as CartItem;
    const all = { location: "gudang", gabungan: true };
    expect(removeSeriFromLine(product, "Midi", line, all)).toEqual([
      { nama: "HITAM", qty: 2, breakdown: [{ location: "gudang", qty: 2 }] },
    ]);
  });
});

describe("a line built at another location", () => {
  const atGudang = {
    key: "D-01-Midi",
    kode: "D-01",
    size: "Midi",
    harga: 1,
    hpp: 0,
    qty: null,
    warna: ["HITAM", "MERAH"].map((nama) => ({
      nama,
      qty: 2,
      breakdown: [{ location: "gudang", qty: 2 }],
    })),
  } satisfies CartItem;
  const cideng = { location: "cideng", gabungan: false };

  it("still counts as the seri it was, and minus takes from where it came from", () => {
    expect(sizeInfos(product, [atGudang], cideng)[0]).toMatchObject({ pcs: 4 });
    expect(removeSeriFromLine(product, "Midi", atGudang, cideng)).toEqual([
      { nama: "HITAM", qty: 1, breakdown: [{ location: "gudang", qty: 1 }] },
      { nama: "MERAH", qty: 1, breakdown: [{ location: "gudang", qty: 1 }] },
    ]);
  });
});

describe("sizeInfos", () => {
  it("counts stock, colors in a seri, pieces and complete seri in the cart", () => {
    const line = {
      key: "D-01-Midi",
      kode: "D-01",
      size: "Midi",
      harga: 1,
      hpp: 0,
      qty: null,
      warna: [
        { nama: "HITAM", qty: 2 },
        { nama: "MERAH", qty: 1 },
      ],
    } satisfies CartItem;
    expect(sizeInfos(product, [line], gudang)).toEqual([
      {
        variant: { size: "Midi", harga: 100000 },
        stok: 3,
        sellable: true,
        warnaAda: 2,
        pcs: 3,
        seri: 1,
        lebih: 1,
        seriMax: 1,
        seriLeft: 0,
        adaSisa: false,
      },
    ]);
  });

  it("lists a size that has stock but no price, not for sale", () => {
    const noPrice = { ...product, variants: [] };
    expect(sizeInfos(noPrice, [], gudang)[0]).toMatchObject({
      variant: { size: "Midi", harga: 0 },
      sellable: false,
    });
  });
});

describe("sameDraft", () => {
  const a = { warna: { HITAM: 2 }, breakdown: { HITAM: { gudang: 2 } } };
  const moved = { warna: { HITAM: 2, NAVY: 0 }, breakdown: { HITAM: { cideng: 2 } } };

  it("ignores zeros, and locations unless all locations count", () => {
    expect(sameDraft(a, moved, false)).toBe(true);
    expect(sameDraft(a, moved, true)).toBe(false);
    expect(sameDraft(a, { warna: { HITAM: 1 }, breakdown: {} }, false)).toBe(false);
  });
});

describe("warnaSummary", () => {
  it("a single color is never a seri", () => {
    expect(warnaSummary([{ nama: "HITAM MUDA", qty: 3 }], 1)).toBe("Hitam Muda 3");
  });
});
