import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FONT_FILES,
  fromBase64,
  LOGO_FILE,
  loadTemplateAssets,
  TOP_BADGE_FILE,
  toBase64,
} from "./assets.ts";
import { ASSET_BASE64 } from "./assets-data.ts";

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

describe("assets-data", () => {
  it("decodes back to the original bytes", () => {
    expect(Array.from(fromBase64(toBase64(new Uint8Array([0, 255, 7]))))).toEqual([0, 255, 7]);
  });

  it("matches every asset file, so run build-assets.mjs after changing one", () => {
    const files = [TOP_BADGE_FILE, LOGO_FILE, ...FONT_FILES.map((f) => f.file)];
    expect(Object.keys(ASSET_BASE64).sort()).toEqual([...files].sort());
    for (const file of files) {
      const onDisk = readFileSync(`${import.meta.dirname}/assets/${file}`).toString("base64");
      expect(ASSET_BASE64[file]).toBe(onDisk);
    }
  });
});
