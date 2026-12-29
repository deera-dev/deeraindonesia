import { describe, expect, it } from "vitest";
import {
  buildBottomCaptionPrompt,
  parseBottomCaptionOutput,
  parseBottomCaptionRequest,
} from "./bottom-caption.ts";

describe("parseBottomCaptionRequest", () => {
  it("accepts a product, theme and the current headline", () => {
    expect(
      parseBottomCaptionRequest({
        productKode: " D-01 ",
        theme: "promo",
        extraNotes: " ",
        headlineText: " Anggun di Langkah ",
      }),
    ).toEqual({
      productKode: "D-01",
      theme: "promo",
      extraNotes: undefined,
      headlineText: "Anggun di Langkah",
    });
  });

  it("rejects missing product, unknown theme or a very long headline", () => {
    expect(() => parseBottomCaptionRequest({ theme: "promo" })).toThrow("Kode produk wajib diisi.");
    expect(() => parseBottomCaptionRequest({ productKode: "D-01", theme: "x" })).toThrow(
      "Tema konten tidak dikenal.",
    );
    expect(() =>
      parseBottomCaptionRequest({
        productKode: "D-01",
        theme: "promo",
        headlineText: "a".repeat(201),
      }),
    ).toThrow("Judul poster terlalu panjang");
  });
});

describe("buildBottomCaptionPrompt", () => {
  it("carries the headline mood and leaves out missing facts", () => {
    const prompt = buildBottomCaptionPrompt({
      product: { kode: "D-01", bahan: null },
      theme: "brand_story",
      headlineText: "Anggun di Langkah",
    });
    expect(prompt).toContain("- Kode: D-01");
    expect(prompt).not.toContain("- Nama:");
    expect(prompt).not.toContain("- Bahan:");
    expect(prompt).toContain('lanjutkan mood-nya): "Anggun di Langkah"');
    expect(prompt).not.toContain("CATATAN TAMBAHAN");
  });
});

describe("parseBottomCaptionOutput", () => {
  it("strips quotes and whitespace", () => {
    expect(parseBottomCaptionOutput('  "Untuk hari yang tenang."  ')).toEqual({
      bottomCaption: "Untuk hari yang tenang.",
    });
    expect(parseBottomCaptionOutput("\u201cPelan saja.\u201d")).toEqual({
      bottomCaption: "Pelan saja.",
    });
  });

  it("caps the length and rejects an empty answer", () => {
    expect(parseBottomCaptionOutput("a".repeat(250)).bottomCaption).toHaveLength(200);
    expect(() => parseBottomCaptionOutput(' "" ')).toThrow("AI tidak memberi kalimat");
  });
});
