import { describe, expect, it } from "vitest";
import {
  buildPayload,
  canAddSeri,
  estimate,
  finishMessage,
  formatRp,
  initialForm,
  isFinished,
  LAST_PICK_KEY,
  loadLastPick,
  MAX_SERI,
  missingItems,
  optionsSummary,
  otherWarna,
  progressCount,
  readySeri,
  roleLabel,
  sanitizeSearch,
  saveLastPick,
  withMainWarna,
  withProduct,
  withSeriImage,
} from "./utils";

function formWith(patch: Record<string, unknown> = {}) {
  const f = initialForm();
  return {
    ...f,
    ...patch,
    productImages: { ...f.productImages, ...((patch.productImages as object) ?? {}) },
  };
}

describe("estimate", () => {
  it("counts utama + angle and 2 per ready seri", () => {
    const f = formWith({
      seriEntries: [
        { warna: "MERAH", image: "u" },
        { warna: "BIRU", image: null },
      ],
    });
    expect(estimate(f)).toEqual({ photos: 4, cost: 4 * 2685 });
  });
});

describe("readySeri", () => {
  it("keeps entries with a photo and trimmed warna", () => {
    const f = formWith({
      seriEntries: [
        { warna: " MERAH ", image: "u" },
        { warna: "  ", image: "x" },
      ],
    });
    expect(readySeri(f)).toEqual([{ warna: "MERAH", image: "u" }]);
  });
});

describe("missingItems", () => {
  it("lists everything missing on an empty form in short words", () => {
    expect(missingItems(initialForm(), false)).toEqual(["produk", "foto depan", "model", "pose"]);
  });

  it("names a missing back pose and preset", () => {
    const f = formWith({
      modelId: "m",
      poseId: "p",
      backgroundMode: "preset",
      pickerMode: "sampel",
      productImages: { front: "f" },
    });
    expect(missingItems(f, false)).toEqual(["pose belakang model", "gaya background"]);
  });

  it("asks for the main colour only when the product has colours", () => {
    const f = formWith({
      modelId: "m",
      poseId: "p",
      productKode: "D-01",
      productImages: { front: "f" },
    });
    expect(missingItems(f, true, ["HITAM", "BIRU"])).toEqual(["warna utama"]);
    expect(missingItems({ ...f, productWarna: "BIRU" }, true, ["HITAM", "BIRU"])).toEqual([]);
  });

  it("is empty when ready", () => {
    const f = formWith({
      modelId: "m",
      poseId: "p",
      productKode: "D-01",
      productImages: { front: "f" },
    });
    expect(missingItems(f, true)).toEqual([]);
  });
});

describe("optionsSummary", () => {
  it("names the background mode, counts accessories and mentions the pin", () => {
    expect(optionsSummary(initialForm())).toBe("Gaya otomatis");
    expect(optionsSummary(formWith({ backgroundMode: "ai_improvised" }))).toBe("Improvisasi AI");
    const f = formWith({
      backgroundMode: "preset",
      accessoryPresetIds: ["a", "b"],
      usePin: true,
    });
    expect(optionsSummary(f)).toBe("Gaya belum dipilih, 2 aksesoris, pakai pin");
    expect(optionsSummary(f, "Lounge")).toContain("Lounge, 2");
  });
});

describe("last pick", () => {
  it("saves and loads the model and pose", () => {
    localStorage.removeItem(LAST_PICK_KEY);
    expect(loadLastPick()).toEqual({ modelId: "", poseId: "" });
    saveLastPick({ modelId: "m1", poseId: "p1" });
    expect(loadLastPick()).toEqual({ modelId: "m1", poseId: "p1" });
    expect(initialForm(loadLastPick())).toMatchObject({ modelId: "m1", poseId: "p1" });
  });

  it("ignores broken data", () => {
    localStorage.setItem(LAST_PICK_KEY, "{not json");
    expect(loadLastPick()).toEqual({ modelId: "", poseId: "" });
    localStorage.setItem(LAST_PICK_KEY, JSON.stringify({ modelId: 1 }));
    expect(loadLastPick()).toEqual({ modelId: "", poseId: "" });
    localStorage.removeItem(LAST_PICK_KEY);
  });
});

describe("buildPayload", () => {
  it("builds a produk payload with only filled images", () => {
    const f = formWith({
      modelId: "m",
      poseId: "p",
      productKode: "D-01",
      productWarna: " HITAM ",
      productImages: { front: "f", back: "b" },
      seriEntries: [{ warna: "MERAH", image: "r" }],
      accessoryPresetIds: ["a1"],
    });
    expect(buildPayload(f)).toEqual({
      modelId: "m",
      poseId: "p",
      productKode: "D-01",
      backgroundMode: "auto",
      accessoryPresetIds: ["a1"],
      productImages: { front: "f", back: "b" },
      productWarna: "HITAM",
      seriEntries: [{ warna: "MERAH", image: "r" }],
      usePin: false,
    });
    expect(buildPayload({ ...f, usePin: true }).usePin).toBe(true);
  });

  it("drops product kode in sampel mode and adds the preset id", () => {
    const f = formWith({
      modelId: "m",
      poseId: "p",
      pickerMode: "sampel",
      productKode: "D-01",
      backgroundMode: "preset",
      backgroundPresetId: "bg1",
      productImages: { front: "f" },
    });
    const payload = buildPayload(f);
    expect(payload.productKode).toBeUndefined();
    expect(payload.backgroundPresetId).toBe("bg1");
    expect(payload.productWarna).toBeUndefined();
  });

  it("throws without a front photo", () => {
    expect(() => buildPayload(initialForm())).toThrow("Upload foto produk tampak depan.");
  });
});

describe("canAddSeri", () => {
  it("rejects empty, duplicate and over the limit", () => {
    const f = formWith({ seriEntries: [{ warna: "Merah", image: null }] });
    expect(canAddSeri(f, " ")).toBe(false);
    expect(canAddSeri(f, "MERAH")).toBe(false);
    expect(canAddSeri(f, "Biru")).toBe(true);
    const full = formWith({
      seriEntries: Array.from({ length: MAX_SERI }, (_, i) => ({ warna: `W${i}`, image: null })),
    });
    expect(canAddSeri(full, "Baru")).toBe(false);
  });
});

describe("progress helpers", () => {
  it("isFinished", () => {
    expect(isFinished("processing")).toBe(false);
    expect(isFinished(undefined)).toBe(false);
    expect(isFinished("partial")).toBe(true);
  });

  it("progressCount counts completed and failed", () => {
    const gens = [{ status: "completed" }, { status: "failed" }, { status: "queued" }];
    expect(progressCount(gens as never)).toEqual({ done: 2, total: 3 });
  });

  it("roleLabel adds the warna", () => {
    expect(roleLabel({ image_role: "utama", variant_warna: null })).toBe("Utama");
    expect(roleLabel({ image_role: "seri", variant_warna: "MERAH" })).toBe("Seri · MERAH");
    expect(roleLabel({ image_role: "lain", variant_warna: null })).toBe("lain");
  });

  it("finishMessage per status", () => {
    expect(finishMessage("completed")).toContain("Semua foto selesai");
    expect(finishMessage("completed")).toContain("Hasil Foto");
    expect(finishMessage("partial")).toContain("Sebagian");
    expect(finishMessage("failed")).toContain("gagal");
  });
});

describe("format helpers", () => {
  it("sanitizeSearch removes filter characters", () => {
    expect(sanitizeSearch(" a%b,(c) ")).toBe("a b  c");
  });

  it("formatRp", () => {
    expect(formatRp(10740)).toBe("Rp 10.740");
  });
});

describe("otherWarna", () => {
  it("offers every product colour once that is not the main one or chosen yet", () => {
    const f = formWith({
      productWarna: "HITAM",
      seriEntries: [
        { warna: "Navy", image: null },
        { warna: "KHAKI", image: null },
      ],
    });
    expect(otherWarna(f, ["HITAM", "MAROON", "NAVY", "maroon", " ", "MOCCA"])).toEqual([
      "MAROON",
      "MOCCA",
    ]);
  });
});

const colors = ["HITAM", "NAVY", "MAROON"];

describe("withSeriImage", () => {
  it("fills and clears the photo of a chosen colour", () => {
    const f = formWith({
      productWarna: "HITAM",
      seriEntries: [
        { warna: "NAVY", image: null },
        { warna: "MAROON", image: null },
      ],
    });
    const filled = withSeriImage(f, "navy", "n");
    expect(readySeri(filled)).toEqual([{ warna: "NAVY", image: "n" }]);
    expect(readySeri(withSeriImage(filled, "NAVY", null))).toEqual([]);
  });

  it("drops an upload that ends after its colour became the main one or was removed", () => {
    const main = formWith({ productWarna: "NAVY", seriEntries: [{ warna: "Navy", image: null }] });
    expect(withSeriImage(main, "NAVY", "late")).toBe(main);
    const f = formWith({ productWarna: "HITAM" });
    expect(withSeriImage(f, "KHAKI", "late")).toBe(f);
  });
});

describe("withMainWarna", () => {
  it("only renames when the colour has no photo yet", () => {
    const f = formWith({ productWarna: "HITAM", productImages: { front: "h", back: "b" } });
    const next = withMainWarna(f, "NAVY");
    expect(next.productWarna).toBe("NAVY");
    expect(next.productImages.front).toBe("h");
    expect(next.productImages.back).toBe("b");
  });

  it("swaps the photos and keeps every back photo with its own colour", () => {
    const f = formWith({
      productWarna: "HITAM",
      productImages: { front: "h", back: "b" },
      seriEntries: [{ warna: "NAVY", image: "n" }],
    });
    const next = withMainWarna(f, "NAVY");
    expect(next.productImages.front).toBe("n");
    expect(next.productImages.back).toBeNull();
    expect(next.seriEntries).toEqual([{ warna: "HITAM", image: "h", back: "b" }]);
    expect(buildPayload(next).productImages).toEqual({ front: "n" });
    expect(buildPayload(next).seriEntries).toEqual([{ warna: "HITAM", image: "h" }]);
    const again = withMainWarna(next, "HITAM");
    expect(again.productImages).toMatchObject({ front: "h", back: "b" });
    expect(again.seriEntries).toEqual([{ warna: "NAVY", image: "n", back: null }]);
  });
});

describe("withProduct", () => {
  const next = { kode: "D-02", warna: ["HITAM", "NAVY"], image: null };

  it("empties the photos when moving from one code to another", () => {
    const f = formWith({
      productKode: "D-01",
      modelId: "m",
      productImages: { front: "a", detailHem: "h" },
      seriEntries: [{ warna: "NAVY", image: "n" }],
    });
    const moved = withProduct(f, next);
    expect(moved).toMatchObject({ productKode: "D-02", productWarna: "", modelId: "m" });
    expect(Object.values(moved.productImages).filter(Boolean)).toEqual([]);
    expect(moved.seriEntries).toEqual([]);
  });

  it("chooses the main colour by itself only when there is one", () => {
    expect(withProduct(formWith(), { ...next, warna: ["NAVY"] }).productWarna).toBe("NAVY");
    expect(withProduct(formWith(), { ...next, warna: null }).productWarna).toBe("");
    const sample = formWith({ pickerMode: "sampel", productWarna: "Olive" });
    expect(withProduct(sample, next).productWarna).toBe("");
    expect(withProduct(sample, { ...next, warna: null }).productWarna).toBe("Olive");
  });

  it("keeps a sample's photos under the product's own colour names", () => {
    const f = formWith({
      pickerMode: "sampel",
      productWarna: "navy",
      productImages: { front: "a" },
      seriEntries: [
        { warna: "Hitam", image: "h" },
        { warna: "Olive", image: "o" },
      ],
    });
    expect(withProduct(f, next)).toMatchObject({
      pickerMode: "produk",
      productKode: "D-02",
      productWarna: "NAVY",
      productImages: { front: "a" },
      seriEntries: [
        { warna: "HITAM", image: "h" },
        { warna: "Olive", image: "o" },
      ],
    });
  });
});
