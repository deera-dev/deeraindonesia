import { describe, expect, it } from "vitest";
import { findMarket, MARKETS } from "./markets";
import {
  buildMarketJsonLd,
  buildProductJsonLd,
  buildProductMeta,
  garmentType,
  productColors,
  productLabel,
  sizeTexts,
} from "./seo";

const midi = [{ size: "Midi", ld: 110, pb: 130 }];

describe("productLabel", () => {
  it.each([
    [{ kode: "D-107-TEN", bahan: "TENCEL", variants: midi }, "Gamis Midi Tencel"],
    [
      { kode: "D-1-ZAH", bahan: "ZAHRA JACQUARD", variants: [{ size: "Gamis Jumbo" }] },
      "Gamis Jumbo Zahra Jacquard",
    ],
    [{ kode: "D-2-OSK", bahan: "Gamis Oskar", variants: [{ size: "Gamis" }] }, "Gamis Oskar"],
    [{ kode: "D-121-TUL", bahan: "TULLE", variants: midi }, "Gamis Midi Tulle"],
    [{ kode: "D-121-TUL", bahan: "D-121-TUL", variants: midi }, "Gamis Midi"],
    [{ kode: "D-121-TUL", bahan: null, variants: midi }, "Gamis Midi"],
    [{ kode: "D-3-SLK", bahan: "Silk by DEERA", variants: midi }, "Gamis Midi Silk by DEERA"],
    [{ kode: "M-1", bahan: "MUKENA SILK" }, "Mukena Silk"],
    [{ kode: "D-20-OSK" }, "Busana Muslim"],
    [{ kode: "D-20-OSK", nama: "Gamis Lama" }, "Busana Muslim"],
  ])("builds a readable label from %o", (product, expected) => {
    expect(productLabel(product)).toBe(expected);
  });
});

describe("garmentType", () => {
  it("does not call an unknown garment a gamis", () => {
    expect(garmentType({ kode: "X", variants: [{ size: "All Size" }] })).toBe("Busana Muslim");
  });
});

describe("buildProductMeta", () => {
  it("states material, sizes, colours and the wholesale terms", () => {
    const meta = buildProductMeta({
      kode: "D-107-TEN",
      bahan: "TENCEL",
      warna: ["Navy", "_"],
      variants: midi,
    });
    expect(meta.title).toBe("Grosir Gamis Midi Tencel D-107-TEN | Deera Indonesia");
    expect(meta.description).toBe(
      "Grosir Gamis Midi Tencel (D-107-TEN) dari Deera Indonesia. Bahan Tencel. Ukuran Midi. 1 seri isi 1 warna. Khusus pembelian per seri untuk toko & reseller.",
    );
  });

  it("does not repeat the code as a material", () => {
    const meta = buildProductMeta({
      kode: "D-121-TUL",
      bahan: "D-121-TUL",
      variants: midi,
    });
    expect(meta.title).toBe("Grosir Gamis Midi D-121-TUL | Deera Indonesia");
    expect(meta.material).toBeNull();
  });

  it("still gives a proper title when the product has no material and no sizes", () => {
    expect(buildProductMeta({ kode: "D-20-OSK" }).title).toBe(
      "Grosir Busana Muslim D-20-OSK | Deera Indonesia",
    );
  });
});

describe("buildProductJsonLd", () => {
  it("never carries a price, and skips images when there are none", () => {
    const jsonLd = buildProductJsonLd(
      { kode: "D-1", bahan: "TENCEL", variants: [{ size: "Midi", harga: 150000 }] },
      [],
    );
    expect(jsonLd.name).toBe("Grosir Gamis Midi Tencel (D-1)");
    expect(jsonLd).not.toHaveProperty("image");
    expect(JSON.stringify(jsonLd)).not.toMatch(/150000|price|offers/i);
  });
});

describe("product facts", () => {
  it("tolerates missing data", () => {
    expect(productColors({})).toEqual([]);
    expect(sizeTexts({})).toEqual([]);
  });

  it("formats each size with its measurements", () => {
    expect(sizeTexts({ variants: midi })).toEqual(["Midi, LD 110 cm, PB 130 cm"]);
  });
});

describe("markets", () => {
  it("finds a market by slug", () => {
    expect(findMarket("tegalgubug")?.name).toBe("Pasar Sandang Tegalgubug");
    expect(findMarket("lain")).toBeNull();
  });

  it("publishes address, hours and phone as structured data", () => {
    const jsonLd = buildMarketJsonLd(MARKETS[0]);
    expect(jsonLd.telephone).toBe("+62811947254");
    expect(jsonLd.address.addressLocality).toBe("Jakarta Pusat");
    expect(jsonLd.openingHoursSpecification[0].dayOfWeek).toEqual(["Monday", "Thursday"]);
  });
});
