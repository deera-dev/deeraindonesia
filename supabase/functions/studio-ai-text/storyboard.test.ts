import { describe, expect, it } from "vitest";
import {
  buildStoryboardPrompt,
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
      product: { kode: "D-01", nama: "Gamis Osaka", warna: ["HITAM"] },
      theme: "promo",
      extraNotes: "Lebaran",
      sceneCount: 4,
    });
    expect(prompt).toContain("(sceneCount): 4");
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
