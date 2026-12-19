import { describe, expect, it } from "vitest";
import { FONT_FILES, LOGO_FILE, loadTemplateAssets, TOP_BADGE_FILE, toBase64 } from "./assets.ts";

describe("toBase64", () => {
  it("encodes bytes", () => {
    expect(toBase64(new Uint8Array([104, 105]))).toBe("aGk=");
  });

  it("handles inputs larger than one chunk", () => {
    const big = new Uint8Array(70_000).fill(65);
    expect(atob(toBase64(big)).length).toBe(70_000);
  });
});

describe("loadTemplateAssets", () => {
  it("reads the badge and every font", async () => {
    const read = async (file: string) => new TextEncoder().encode(file);
    const assets = await loadTemplateAssets(read);
    expect(assets.topBadgeDataUri).toBe(`data:image/png;base64,${btoa(TOP_BADGE_FILE)}`);
    expect(assets.logoDataUri).toBe(`data:image/png;base64,${btoa(LOGO_FILE)}`);
    expect(assets.fonts.map((f) => [f.name, f.weight])).toEqual(
      FONT_FILES.map((f) => [f.name, f.weight]),
    );
    expect(new TextDecoder().decode(assets.fonts[1].data)).toBe("Poppins-SemiBold.ttf");
  });
});
