import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BRAND_PIN_PUBLIC_ID,
  brandPinUrl,
  getBrandPinUrl,
  parseSetBrandPinRequest,
  resetBrandPinCache,
  uploadBrandPin,
} from "./brand-pin.ts";
import {
  BACK_VIEW_NO_PIN_TEXT,
  finalLogoCheck,
  noExtraLogoClause,
  PIN_CLAUSE,
  pinIntroClause,
  REFINE_PIN_NOTE,
  refineNoLogoClause,
  setUsesPin,
} from "./brand-pin-clauses.ts";

const config = { cloudName: "deera", apiKey: "key", apiSecret: "secret" };
const PIN =
  "https://res.cloudinary.com/deera/image/upload/c_limit,w_1600,q_auto:good/v7/deera/studio/brand/pin.jpg";

function jsonResponse(body: unknown, ok = true) {
  return { ok, json: async () => body } as Response;
}

beforeEach(() => resetBrandPinCache());

describe("brand pin clauses", () => {
  it("numbers the pin reference", () => {
    expect(pinIntroClause(3)).toMatch(/^ \(3\) one PIN REFERENCE image/);
  });

  it("keeps the pin small, in place and never added", () => {
    expect(PIN_CLAUSE).toContain("never move it somewhere else");
    expect(PIN_CLAUSE).toContain("about 5 cm wide");
    expect(PIN_CLAUSE).toContain("do NOT copy its size");
    expect(PIN_CLAUSE).toContain("do not add one");
  });

  it("only allows the marks that were given", () => {
    expect(noExtraLogoClause({ hasPin: false, hasBackdropMark: false })).not.toContain(
      "ONLY brand marks allowed",
    );
    const pinOnly = noExtraLogoClause({ hasPin: true, hasBackdropMark: false });
    expect(pinOnly).toContain("brand pin on the garment");
    expect(pinOnly).not.toContain("BACKGROUND REFERENCE");
    expect(finalLogoCheck(true)).toContain("PIN REFERENCE");
    expect(finalLogoCheck(false)).toContain("clause 10");
    expect(refineNoLogoClause(false)).toContain("do not add any pin, brooch, or badge");
  });

  it("forbids adding a pin when none was sent", () => {
    expect(noExtraLogoClause({ hasPin: false, hasBackdropMark: false })).toContain(
      "Do not add any pin, brooch",
    );
    expect(noExtraLogoClause({ hasPin: true, hasBackdropMark: false })).not.toContain(
      "Do not add any pin, brooch",
    );
  });

  it("keeps the pin on the front or a cuff, never on the back", () => {
    expect(PIN_CLAUSE).toMatch(/only ever on the FRONT .* or on a sleeve CUFF, never on the back/);
    expect(REFINE_PIN_NOTE).toContain("shows a pin on the back, remove it");
  });

  it("forbids a pin on the back in a back view", () => {
    const back = noExtraLogoClause({ hasPin: false, hasBackdropMark: false, isBackView: true });
    expect(back.endsWith(BACK_VIEW_NO_PIN_TEXT)).toBe(true);
    expect(noExtraLogoClause({ hasPin: true, hasBackdropMark: false })).not.toContain(
      "This is a back view",
    );
  });

  it("reads usePin only when it is exactly true", () => {
    expect(setUsesPin({ front: "x", usePin: true })).toBe(true);
    expect(setUsesPin({ front: "x" })).toBe(false);
    expect(setUsesPin({ front: "x", usePin: "true" })).toBe(false);
    expect(setUsesPin(null)).toBe(false);
  });
});

describe("getBrandPinUrl", () => {
  it("reads the pin version from Cloudinary and caches it", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ version: 7 }));
    expect(await getBrandPinUrl(config, fetchFn, () => 0)).toBe(PIN);
    expect(await getBrandPinUrl(config, fetchFn, () => 1000)).toBe(PIN);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(
      `https://api.cloudinary.com/v1_1/deera/resources/image/upload/${BRAND_PIN_PUBLIC_ID}`,
    );
    expect((init.headers as Record<string, string>).Authorization).toBe(
      `Basic ${btoa("key:secret")}`,
    );
  });

  it("returns null when the pin is missing or Cloudinary is not set up", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ error: "not found" }, false));
    expect(await getBrandPinUrl(config, fetchFn, () => 0)).toBeNull();
    resetBrandPinCache();
    expect(await getBrandPinUrl(null, fetchFn, () => 0)).toBeNull();
  });

  it("asks again after a miss expires", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, false))
      .mockResolvedValueOnce(jsonResponse({ version: 7 }));
    expect(await getBrandPinUrl(config, fetchFn, () => 0)).toBeNull();
    expect(await getBrandPinUrl(config, fetchFn, () => 61_000)).toBe(PIN);
  });
});

describe("uploadBrandPin", () => {
  it("overwrites the pin with the uploaded photo", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ version: 9 }));
    const url = await uploadBrandPin(
      "https://res.cloudinary.com/x/image/upload/a.jpg",
      config,
      fetchFn,
    );
    expect(url).toBe(brandPinUrl("deera", 9));
    const form = (fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].body as FormData;
    expect(form.get("public_id")).toBe(BRAND_PIN_PUBLIC_ID);
    expect(form.get("overwrite")).toBe("true");
    expect(form.get("invalidate")).toBe("true");
    expect(await getBrandPinUrl(config, vi.fn())).toBe(url);
  });

  it("fails clearly when the upload fails or storage is missing", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({}, false));
    await expect(uploadBrandPin("https://a", config, fetchFn)).rejects.toThrow(
      "Upload foto pin gagal",
    );
    await expect(uploadBrandPin("https://a", null, fetchFn)).rejects.toThrow("belum diatur");
  });
});

describe("parseSetBrandPinRequest", () => {
  it("only accepts a Cloudinary photo", () => {
    const url = "https://res.cloudinary.com/x/image/upload/a.jpg";
    expect(parseSetBrandPinRequest({ imageUrl: ` ${url} ` })).toEqual({ imageUrl: url });
    expect(() => parseSetBrandPinRequest({ imageUrl: "https://evil/a.jpg" })).toThrow(
      "Upload foto pin dulu.",
    );
    expect(() => parseSetBrandPinRequest({})).toThrow("Upload foto pin dulu.");
  });
});
