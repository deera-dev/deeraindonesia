import { describe, expect, it } from "vitest";
import {
  buildGroupStoryboardPrompt,
  buildStoryboardPrompt,
  parseGroupStoryboardRequest,
  parseStoryboardOutput,
  parseStoryboardRequest,
} from "./storyboard.ts";

describe("parseStoryboardRequest", () => {
  it("accepts a product, theme and scene count", () => {
    expect(
      parseStoryboardRequest({ productKode: " D-01 ", theme: "brand_story", sceneCount: 3 }),
    ).toEqual({ productKode: "D-01", theme: "brand_story", extraNotes: undefined, sceneCount: 3 });
  });

  it("rejects a bad scene count, product or theme", () => {
    expect(() =>
      parseStoryboardRequest({ productKode: "D-01", theme: "promo", sceneCount: 0 }),
    ).toThrow("Jumlah foto harus 1 sampai 10.");
    expect(() =>
      parseStoryboardRequest({ productKode: "D-01", theme: "promo", sceneCount: 11 }),
    ).toThrow("Jumlah foto");
    expect(() =>
      parseStoryboardRequest({ productKode: "D-01", theme: "promo", sceneCount: 2.5 }),
    ).toThrow("Jumlah foto");
    expect(() => parseStoryboardRequest({ theme: "promo", sceneCount: 2 })).toThrow(
      "Kode produk wajib diisi.",
    );
    expect(() =>
      parseStoryboardRequest({ productKode: "D-01", theme: "x", sceneCount: 2 }),
    ).toThrow("Tema konten tidak dikenal.");
  });
});

describe("buildStoryboardPrompt", () => {
  it("asks for the exact number of scenes", () => {
    const prompt = buildStoryboardPrompt({
      product: { kode: "D-01", warna: ["HITAM"] },
      theme: "promo",
      extraNotes: "Lebaran",
      sceneCount: 4,
    });
    expect(prompt).toContain("(sceneCount): 4");
    expect(prompt).toContain("- Kode: D-01");
    expect(prompt).not.toContain("- Nama:");
    expect(prompt).toContain("- Warna tersedia: HITAM");
    expect(prompt).toContain("Lebaran");
  });
});

describe("parseStoryboardOutput", () => {
  it("reads scenes, fills a missing label and trims to the count", () => {
    const raw = `\`\`\`json\n${JSON.stringify({
      scenes: [
        { label: " Bersiap ", sceneIdea: " morning light " },
        { sceneIdea: "walking in a garden" },
        { label: "Kosong", sceneIdea: "" },
        { label: "Lebih", sceneIdea: "extra" },
      ],
    })}\n\`\`\``;
    expect(parseStoryboardOutput(raw, 2)).toEqual({
      scenes: [
        { label: "Bersiap", sceneIdea: "morning light" },
        { label: "Scene", sceneIdea: "walking in a garden" },
      ],
    });
  });

  it("finds JSON inside extra text and rejects empty or broken output", () => {
    expect(
      parseStoryboardOutput('Ini dia: {"scenes":[{"label":"A","sceneIdea":"b"}]} semoga suka', 3)
        .scenes,
    ).toHaveLength(1);
    expect(() => parseStoryboardOutput('{"scenes":[]}', 2)).toThrow("AI tidak memberi alur cerita");
    expect(() => parseStoryboardOutput("bukan json", 2)).toThrow("tidak bisa dibaca");
  });
});

describe("parseGroupStoryboardRequest", () => {
  it("dedupes products and accepts 1-6 scenes", () => {
    expect(
      parseGroupStoryboardRequest({
        productKodes: [" D-01 ", "D-02", "D-01"],
        theme: "brand_story",
        sceneCount: 6,
      }),
    ).toEqual({
      productKodes: ["D-01", "D-02"],
      theme: "brand_story",
      extraNotes: undefined,
      sceneCount: 6,
    });
  });

  it("rejects too few or too many products and bad counts", () => {
    const base = { theme: "promo", sceneCount: 2 };
    expect(() => parseGroupStoryboardRequest({ ...base, productKodes: ["D-01", "D-01"] })).toThrow(
      "Pilih 2 sampai 5 produk",
    );
    expect(() =>
      parseGroupStoryboardRequest({ ...base, productKodes: ["a", "b", "c", "d", "e", "f"] }),
    ).toThrow("Pilih 2 sampai 5 produk");
    expect(() => parseGroupStoryboardRequest({ ...base, productKodes: ["a", 1] })).toThrow(
      "Kode produk tidak valid.",
    );
    expect(() =>
      parseGroupStoryboardRequest({ ...base, productKodes: ["a", "b"], sceneCount: 7 }),
    ).toThrow("Jumlah foto harus 1 sampai 6.");
    expect(() =>
      parseGroupStoryboardRequest({ ...base, productKodes: ["a", "b"], theme: "x" }),
    ).toThrow("Tema konten tidak dikenal.");
  });
});

describe("buildGroupStoryboardPrompt", () => {
  it("lists each person by product code only", () => {
    const prompt = buildGroupStoryboardPrompt({
      productKodes: ["D-01", "D-02"],
      theme: "promo",
      sceneCount: 2,
    });
    expect(prompt).toContain("- Orang ke-1: D-01");
    expect(prompt).toContain("- Orang ke-2: D-02");
    expect(prompt).toContain("(sceneCount): 2");
    expect(prompt).not.toContain("CATATAN TAMBAHAN");
  });
});
