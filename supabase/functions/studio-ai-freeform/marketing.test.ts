import { describe, expect, it } from "vitest";
import {
  buildComboInput,
  buildMarketingInput,
  buildMarketingPrompt,
  comboLabel,
  marketingLabel,
  parseComboRequest,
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

describe("parseComboRequest", () => {
  it("dedupes photos and keeps the scene", () => {
    expect(
      parseComboRequest({
        sourceImageUrls: ["https://img/a.jpg", "https://img/b.jpg", "https://img/a.jpg"],
        sceneDescription: " friends at tea ",
      }),
    ).toEqual({
      sourceImageUrls: ["https://img/a.jpg", "https://img/b.jpg"],
      sceneDescription: "friends at tea",
    });
  });

  it("needs 2-5 different photos and a scene", () => {
    const one = {
      sourceImageUrls: ["https://img/a.jpg", "https://img/a.jpg"],
      sceneDescription: "x",
    };
    expect(() => parseComboRequest(one)).toThrow("2 sampai 5 foto berbeda");
    const six = {
      sourceImageUrls: ["a", "b", "c", "d", "e", "f"].map((n) => `https://img/${n}.jpg`),
      sceneDescription: "x",
    };
    expect(() => parseComboRequest(six)).toThrow("2 sampai 5 foto berbeda");
    expect(() => parseComboRequest({ sourceImageUrls: ["x", "y"], sceneDescription: "x" })).toThrow(
      "Foto produk tidak valid",
    );
    expect(() =>
      parseComboRequest({
        sourceImageUrls: ["https://img/a.jpg", "https://img/b.jpg"],
        sceneDescription: "",
      }),
    ).toThrow("Tulis arahan suasana dulu.");
  });
});

describe("buildComboInput", () => {
  it("names every person in the prompt and sends all photos", () => {
    const input = buildComboInput(
      {
        sourceImageUrls: ["https://img/a.jpg", "https://img/b.jpg", "https://img/c.jpg"],
        sceneDescription: "a picnic",
      },
      7,
    );
    expect(input.image_urls).toHaveLength(3);
    expect(input.aspect_ratio).toBe("4:5");
    expect(input.prompt).toContain("given 3 separate source photographs");
    expect(input.prompt).toContain("woman from Photo third");
    expect(input.prompt).not.toContain("Photo fourth");
    expect(input.prompt).toContain("SCENE & STORY: a picnic.");
    expect(comboLabel("a picnic")).toBe("Foto gabungan: a picnic");
  });
});
