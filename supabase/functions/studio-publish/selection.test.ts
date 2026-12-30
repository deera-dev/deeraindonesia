import { describe, expect, it } from "vitest";
import {
  deleteBlockReason,
  deriveDefaultImageIds,
  mainWarnaToSave,
  mergeWarnaImages,
  parseDeleteInput,
  parseTransferInput,
  slugifyWarna,
  withoutMainPhoto,
} from "./selection.ts";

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

describe("mainWarnaToSave", () => {
  const colors = ["HITAM", "BIRU"];

  it("saves the chosen colour in the product's spelling", () => {
    expect(mainWarnaToSave(" biru ", colors)).toBe("BIRU");
  });

  it("saves nothing when the first colour already names the photo right, or nothing fits", () => {
    expect(mainWarnaToSave("Hitam", colors)).toBeNull();
    expect(mainWarnaToSave("KHAKI", colors)).toBeNull();
    expect(mainWarnaToSave(null, colors)).toBeNull();
    expect(mainWarnaToSave("BIRU", null)).toBeNull();
  });
});

describe("withoutMainPhoto", () => {
  it("forgets the colour that pointed at the overwritten main photo", () => {
    const folder = "https://res.cloudinary.com/x/image/upload/v1/deera/products/D-1";
    const hijau = { image: `${folder}/ai-seri-hijau.jpg` };
    expect(withoutMainPhoto({ BIRU: { image: `${folder}/ai-utama.jpg` }, HIJAU: hijau })).toEqual({
      HIJAU: hijau,
    });
    expect(withoutMainPhoto(null)).toEqual({});
  });
});

describe("mergeWarnaImages", () => {
  it("overwrites the same color and keeps colors from other sets", () => {
    expect(
      mergeWarnaImages(
        { HITAM: { image: "old" }, MERAH: { image: "other-set" } },
        { HITAM: "old" },
        [{ warna: "HITAM", url: "new" }],
      ),
    ).toEqual({ HITAM: { image: "new" }, MERAH: { image: "other-set" } });
  });

  it("drops colors this set published before that are gone now", () => {
    expect(
      mergeWarnaImages(
        { HITAM: { image: "a" }, MERAH: { image: "b" } },
        { HITAM: "a", MERAH: "b" },
        [{ warna: "HITAM", url: "a2" }],
      ),
    ).toEqual({ HITAM: { image: "a2" } });
  });

  it("keeps a color another set has since replaced", () => {
    expect(mergeWarnaImages({ MERAH: { image: "other" } }, { MERAH: "old" }, [])).toEqual({
      MERAH: { image: "other" },
    });
  });

  it("works without earlier data", () => {
    expect(mergeWarnaImages(null, null, [{ warna: "X", url: "u" }])).toEqual({ X: { image: "u" } });
  });
});

describe("deleteBlockReason", () => {
  it("blocks the utama photo and photos still running", () => {
    expect(deleteBlockReason({ image_role: "utama", status: "completed" })).not.toBeNull();
    expect(deleteBlockReason({ image_role: "angle", status: "queued" })).not.toBeNull();
    expect(
      deleteBlockReason({ image_role: "kolase_pilihan", status: "processing" }),
    ).not.toBeNull();
  });

  it("allows finished or failed non-utama photos", () => {
    expect(deleteBlockReason({ image_role: "kolase_pilihan", status: "completed" })).toBeNull();
    expect(deleteBlockReason({ image_role: "seri", status: "failed" })).toBeNull();
  });
});

describe("parseDeleteInput", () => {
  it("requires a generationId", () => {
    expect(() => parseDeleteInput({})).toThrow();
    expect(parseDeleteInput({ generationId: " g1 " })).toEqual({ generationId: "g1" });
  });
});
