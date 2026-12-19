import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ASSET_BASE_URL,
  assetUrl,
  FONT_FILES,
  fetchAsset,
  LOGO_FILE,
  loadTemplateAssets,
  TOP_BADGE_FILE,
  toBase64,
} from "./assets.ts";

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

describe("fetchAsset", () => {
  it("points at the asset files of a fixed commit", () => {
    expect(ASSET_BASE_URL).toMatch(
      /^https:\/\/raw\.githubusercontent\.com\/deera-dev\/deeraindonesia\/[0-9a-f]{40}\/supabase\/functions\/studio-template\/assets$/,
    );
    expect(assetUrl(LOGO_FILE)).toBe(`${ASSET_BASE_URL}/logo-mark.png`);
  });

  it("returns the downloaded bytes", async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string) => {
      urls.push(url);
      return new Response(new Uint8Array([1, 2, 3]));
    }) as typeof fetch;
    const bytes = await fetchAsset(fetchFn)(TOP_BADGE_FILE);
    expect(Array.from(bytes)).toEqual([1, 2, 3]);
    expect(urls).toEqual([assetUrl(TOP_BADGE_FILE)]);
  });

  it("explains a failed download", async () => {
    const fetchFn = (async () => new Response("nope", { status: 503 })) as typeof fetch;
    await expect(fetchAsset(fetchFn)(LOGO_FILE)).rejects.toThrow(
      "Font atau logo template gagal diambil (503). Coba lagi sebentar.",
    );
  });

  it("has every asset file the template needs in the repo", () => {
    for (const file of [TOP_BADGE_FILE, LOGO_FILE, ...FONT_FILES.map((f) => f.file)]) {
      expect(readFileSync(`${import.meta.dirname}/assets/${file}`).length).toBeGreaterThan(0);
    }
  });
});
