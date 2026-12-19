import { describe, expect, it } from "vitest";
import {
  buildMarketingInput,
  buildMarketingPrompt,
  marketingLabel,
  parseMarketingRequest,
} from "./marketing.ts";

describe("parseMarketingRequest", () => {
  it("accepts a photo and a scene", () => {
    expect(
      parseMarketingRequest({
        sourceImageUrl: "https://img/a.jpg",
        sceneDescription: "  garden  ",
      }),
    ).toEqual({ sourceImageUrl: "https://img/a.jpg", sceneDescription: "garden" });
  });

  it("rejects a bad photo, an empty scene or a very long scene", () => {
    expect(() => parseMarketingRequest({ sourceImageUrl: "x", sceneDescription: "a" })).toThrow(
      "Foto produk tidak valid",
    );
    expect(() =>
      parseMarketingRequest({ sourceImageUrl: "https://img/a.jpg", sceneDescription: " " }),
    ).toThrow("Tulis arahan suasana dulu.");
    expect(() =>
      parseMarketingRequest({
        sourceImageUrl: "https://img/a.jpg",
        sceneDescription: "a".repeat(1001),
      }),
    ).toThrow("maksimal 1000");
  });
});

describe("buildMarketingInput", () => {
  it("edits the one source photo at 4:5 with the scene in the prompt", () => {
    const input = buildMarketingInput(
      { sourceImageUrl: "https://img/a.jpg", sceneDescription: "a sunlit courtyard" },
      42,
    );
    expect(input).toMatchObject({
      image_urls: ["https://img/a.jpg"],
      aspect_ratio: "4:5",
      resolution: "2K",
      output_format: "png",
      seed: 42,
    });
    expect(input.prompt).toBe(buildMarketingPrompt("a sunlit courtyard"));
    expect(input.prompt).toContain("SCENE & STORY: a sunlit courtyard.");
    expect(input.prompt).toContain("MUST STAY IDENTICAL");
  });

  it("labels the history row so it is recognisable", () => {
    expect(marketingLabel("garden")).toBe("Foto marketing: garden");
  });
});
