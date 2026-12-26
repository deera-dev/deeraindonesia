import { describe, expect, it } from "vitest";
import {
  buildPayload,
  canAddSeri,
  estimate,
  finishMessage,
  formatRp,
  initialForm,
  isFinished,
  MAX_SERI,
  missingSteps,
  progressCount,
  readySeri,
  roleLabel,
  sanitizeSearch,
  stepProblems,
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

describe("missingSteps", () => {
  it("lists everything missing on an empty form", () => {
    const steps = missingSteps(initialForm(), false);
    expect(steps).toContain("Pilih model.");
    expect(steps).toContain("Pilih pose.");
    expect(steps).toContain("Upload foto produk tampak depan.");
    expect(steps.some((s) => s.includes("Pose Belakang"))).toBe(false);
  });

  it("warns about a missing back pose and preset", () => {
    const f = formWith({
      modelId: "m",
      poseId: "p",
      backgroundMode: "preset",
      pickerMode: "sampel",
      productImages: { front: "f" },
    });
    const steps = missingSteps(f, false);
    expect(steps.some((s) => s.includes("Pose Belakang"))).toBe(true);
    expect(steps).toContain("Pilih gaya background.");
  });

  it("is empty when ready", () => {
    const f = formWith({
      modelId: "m",
      poseId: "p",
      productKode: "D-01",
      productImages: { front: "f" },
    });
    expect(missingSteps(f, true)).toEqual([]);
  });
});

describe("stepProblems", () => {
  it("checks only the step being shown", () => {
    const f = initialForm();
    expect(stepProblems(f, false, 0)).toEqual(["Pilih produk, atau ganti ke mode Sampel."]);
    expect(stepProblems(f, false, 1)).toEqual(["Upload foto produk tampak depan."]);
    expect(stepProblems(f, false, 2)).toEqual(["Pilih model.", "Pilih pose."]);
    expect(stepProblems(f, false, 3)).toEqual([]);
  });

  it("lets a sample skip the product choice", () => {
    expect(stepProblems(formWith({ pickerMode: "sampel" }), false, 0)).toEqual([]);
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
    });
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
    expect(roleLabel({ image_role: "seri", variant_warna: "MERAH" })).toBe("Seri Warna · MERAH");
    expect(roleLabel({ image_role: "lain", variant_warna: null })).toBe("lain");
  });

  it("finishMessage per status", () => {
    expect(finishMessage("completed")).toContain("Semua foto selesai");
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
