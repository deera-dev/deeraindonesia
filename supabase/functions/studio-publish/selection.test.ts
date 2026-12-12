import { describe, expect, it } from "vitest";
import { deriveDefaultImageIds, parseTransferInput, slugifyWarna } from "./selection.ts";

const gen = (id: string, image_role: string, status = "completed") => ({ id, image_role, status });

describe("deriveDefaultImageIds", () => {
  it("returns null without a utama row", () => {
    expect(deriveDefaultImageIds([gen("a", "angle")])).toBeNull();
  });

  it("puts every non-utama non-seri row in detail and seri rows in seri", () => {
    const result = deriveDefaultImageIds([
      gen("u", "utama"),
      gen("a", "angle"),
      gen("k", "kolase_gabungan"),
      gen("s1", "seri"),
      gen("s2", "seri"),
    ]);
    expect(result).toEqual({
      imageIds: { utama: "u", detail: ["a", "k"], seri: ["s1", "s2"] },
      allCompleted: true,
    });
  });

  it("flags allCompleted false when any row is not completed", () => {
    const result = deriveDefaultImageIds([gen("u", "utama"), gen("s", "seri", "failed")]);
    expect(result?.allCompleted).toBe(false);
  });
});

describe("slugifyWarna", () => {
  it("lowercases and dashes", () => {
    expect(slugifyWarna(" MERAH MARUN ")).toBe("merah-marun");
    expect(slugifyWarna("Hijau/Sage!")).toBe("hijau-sage");
  });
});

describe("parseTransferInput", () => {
  it("trims and returns both fields", () => {
    expect(parseTransferInput({ generationSetId: " s1 ", newKode: " D-07-OSK " })).toEqual({
      generationSetId: "s1",
      newKode: "D-07-OSK",
    });
  });

  it("rejects missing fields", () => {
    expect(() => parseTransferInput({ newKode: "D-1" })).toThrow("generationSetId");
    expect(() => parseTransferInput({ generationSetId: "s1", newKode: "  " })).toThrow(
      "Kode produk tujuan",
    );
    expect(() => parseTransferInput(null)).toThrow();
  });
});
