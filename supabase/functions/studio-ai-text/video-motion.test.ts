import { describe, expect, it } from "vitest";
import {
  buildVideoMotionPrompt,
  parseVideoMotionOutput,
  parseVideoMotionRequest,
} from "./video-motion.ts";

describe("parseVideoMotionRequest", () => {
  it("takes the product, the clip length and the notes", () => {
    expect(
      parseVideoMotionRequest({ productKode: " D-01 ", durationSeconds: 7, extraNotes: " pelan " }),
    ).toEqual({ productKode: "D-01", durationSeconds: 7, extraNotes: "pelan" });
    expect(parseVideoMotionRequest({ productKode: "D-01", extraNotes: " " })).toEqual({
      productKode: "D-01",
      durationSeconds: 5,
      extraNotes: undefined,
    });
  });

  it("rejects a missing product or a clip length Kling cannot make", () => {
    expect(() => parseVideoMotionRequest(null)).toThrow("Kode produk wajib diisi.");
    for (const durationSeconds of [2, 16, 5.5, "5"]) {
      expect(() => parseVideoMotionRequest({ productKode: "D-01", durationSeconds })).toThrow(
        "3 sampai 15 detik",
      );
    }
  });
});

describe("buildVideoMotionPrompt", () => {
  it("gives the material, the notes and the clip length", () => {
    const prompt = buildVideoMotionPrompt({
      bahan: "Silk",
      durationSeconds: 5,
      extraNotes: "angin lembut",
    });
    expect(prompt).toContain("- Bahan: Silk");
    expect(prompt).toContain("angin lembut");
    expect(prompt).toContain("DURASI KLIP: 5 detik.");
  });

  it("leaves out what is not known", () => {
    const prompt = buildVideoMotionPrompt({ bahan: null, durationSeconds: 3 });
    expect(prompt).not.toContain("Bahan");
    expect(prompt).not.toContain("CATATAN");
  });
});

describe("parseVideoMotionOutput", () => {
  it("strips quotes, caps the length and rejects an empty answer", () => {
    expect(parseVideoMotionOutput(' "Fabric sways gently." ')).toEqual({
      motionPrompt: "Fabric sways gently.",
    });
    expect(parseVideoMotionOutput("a".repeat(1200)).motionPrompt).toHaveLength(1000);
    expect(() => parseVideoMotionOutput('""')).toThrow("AI tidak memberi gerakan");
  });
});
