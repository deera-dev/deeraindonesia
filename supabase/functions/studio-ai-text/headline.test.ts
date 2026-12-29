import { describe, expect, it } from "vitest";
import { buildHeadlinePrompt, parseHeadlineOutput, parseHeadlineRequest } from "./headline.ts";

describe("parseHeadlineRequest", () => {
  it("accepts a product and theme", () => {
    expect(
      parseHeadlineRequest({ productKode: " D-01 ", theme: "promo", extraNotes: "  " }),
    ).toEqual({ productKode: "D-01", theme: "promo", extraNotes: undefined });
  });

  it("rejects missing product or unknown theme", () => {
    expect(() => parseHeadlineRequest({ theme: "promo" })).toThrow("Kode produk wajib diisi.");
    expect(() => parseHeadlineRequest({ productKode: "D-01", theme: "x" })).toThrow(
      "Tema konten tidak dikenal.",
    );
  });
});

describe("buildHeadlinePrompt", () => {
  it("includes only the facts that exist", () => {
    const prompt = buildHeadlinePrompt({
      product: { kode: "D-01", bahan: null, warna: ["HITAM"] },
      theme: "brand_awareness",
      extraNotes: "Lebaran 2027",
    });
    expect(prompt).toContain("- Kode: D-01");
    expect(prompt).not.toContain("- Nama:");
    expect(prompt).toContain("- Warna tersedia: HITAM");
    expect(prompt).not.toContain("- Bahan:");
    expect(prompt).toContain("Lebaran 2027");
  });
});

describe("parseHeadlineOutput", () => {
  it("reads JSON, also inside a code fence or extra text", () => {
    const json = JSON.stringify({
      headline: [{ text: " Anggun di " }, { text: "Langkah", script: true }, { text: "" }],
      subtitle: "",
      bottomCaption: "Untuk hari yang tenang.",
    });
    const expected = {
      headline: [
        { text: "Anggun di", script: false },
        { text: "Langkah", script: true },
      ],
      subtitle: undefined,
      bottomCaption: "Untuk hari yang tenang.",
    };
    expect(parseHeadlineOutput(json)).toEqual(expected);
    expect(parseHeadlineOutput(`\`\`\`json\n${json}\n\`\`\``)).toEqual(expected);
    expect(parseHeadlineOutput(`Berikut sarannya: ${json}`)).toEqual(expected);
  });

  it("fails clearly when nothing usable comes back", () => {
    expect(() => parseHeadlineOutput("maaf")).toThrow("tidak bisa dibaca");
    expect(() => parseHeadlineOutput('{"headline":[]}')).toThrow("tidak memberi judul");
  });
});
