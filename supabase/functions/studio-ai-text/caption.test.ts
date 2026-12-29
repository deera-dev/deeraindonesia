import { describe, expect, it } from "vitest";
import {
  buildCaptionPrompt,
  parseCaptionOutput,
  parseCaptionRequest,
  productContextFromRow,
} from "./caption.ts";

const product = productContextFromRow({
  kode: "D-07-OSK",
  bahan: "Oscar",
  warna: ["HITAM", "MAROON"],
  variants: [
    { size: "Midi", harga: 185000 },
    { size: "Gamis", harga: 215000 },
  ],
});

describe("parseCaptionRequest", () => {
  it("accepts a valid request", () => {
    expect(
      parseCaptionRequest({ productKode: " D-07 ", theme: "promo", contentType: "carousel" }),
    ).toEqual({
      productKode: "D-07",
      theme: "promo",
      contentType: "carousel",
      extraNotes: undefined,
      additionalProductKodes: undefined,
    });
  });

  it("rejects bad input", () => {
    expect(() => parseCaptionRequest({ theme: "promo", contentType: "reel" })).toThrow(
      /Kode produk/,
    );
    expect(() =>
      parseCaptionRequest({ productKode: "D", theme: "jualan", contentType: "reel" }),
    ).toThrow(/Tema/);
    expect(() =>
      parseCaptionRequest({ productKode: "D", theme: "promo", contentType: "story" }),
    ).toThrow(/Jenis/);
    expect(() =>
      parseCaptionRequest({
        productKode: "D",
        theme: "promo",
        contentType: "reel",
        additionalProductKodes: ["a", "b", "c", "d", "e"],
      }),
    ).toThrow(/Maksimal 4/);
  });
});

describe("productContextFromRow", () => {
  it("derives sizes and the price range from variants", () => {
    expect(product).toMatchObject({
      ukuran: ["Midi", "Gamis"],
      hargaMin: 185000,
      hargaMax: 215000,
      warna: ["HITAM", "MAROON"],
    });
    expect(productContextFromRow({ kode: "K", variants: null })).toMatchObject({
      ukuran: [],
      hargaMin: null,
      warna: null,
    });
  });
});

describe("buildCaptionPrompt", () => {
  it("never carries a product name, even from an old row", () => {
    const old = productContextFromRow({ kode: "D-07-OSK", nama: "Gamis Aruna" } as never);
    expect(old).not.toHaveProperty("nama");
    const input = { product: old, theme: "promo", contentType: "reel" } as const;
    expect(buildCaptionPrompt(input)).not.toMatch(/Gamis Aruna|- Nama:/);
  });

  it("lists product facts, theme guidance and the reply format", () => {
    const prompt = buildCaptionPrompt({
      product,
      theme: "produk_highlight",
      contentType: "carousel",
      extraNotes: "  Diskon 10% sampai Jumat ",
    });
    expect(prompt).toContain("- Kode: D-07-OSK");
    expect(prompt).toContain("- Bahan: Oscar");
    expect(prompt).toContain("- Warna tersedia: HITAM, MAROON");
    expect(prompt).toMatch(/- Harga: Rp185\.000 - Rp215\.000/);
    expect(prompt).toContain("TEMA POSTINGAN: Highlight Produk");
    expect(prompt).toContain("swipe untuk lihat detailnya");
    expect(prompt).toContain("Diskon 10% sampai Jumat");
    expect(prompt).toContain("HASHTAGS: #tag1");
  });

  it("lists only the codes in group content and hides product specs", () => {
    const prompt = buildCaptionPrompt({
      product,
      theme: "brand_awareness",
      contentType: "feed_single",
      additionalProducts: [{ kode: "D-09" }],
    });
    expect(prompt).toContain("- D-07-OSK\n- D-09\n");
    expect(prompt).not.toContain("Oscar");
    expect(prompt).not.toContain("- Kode:");
    expect(prompt).not.toContain("- Harga:");
    expect(prompt).not.toContain("CATATAN TAMBAHAN");
  });
});

describe("parseCaptionOutput", () => {
  it("splits caption and hashtags", () => {
    expect(
      parseCaptionOutput(
        "CAPTION:\nPagi yang tenang.\nHASHTAGS: #deera #gamisSyari bukan #muslimah_id",
      ),
    ).toEqual({
      caption: "Pagi yang tenang.",
      hashtags: ["#deera", "#gamisSyari", "#muslimah_id"],
    });
  });

  it("keeps plain text without a hashtag line and rejects empty output", () => {
    expect(parseCaptionOutput("Hanya caption")).toEqual({ caption: "Hanya caption", hashtags: [] });
    expect(() => parseCaptionOutput("CAPTION:\nHASHTAGS: #a")).toThrow(
      /tidak mengembalikan caption/,
    );
  });
});
