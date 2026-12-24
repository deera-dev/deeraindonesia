import { describe, expect, it } from "vitest";
import {
  buildNanoBananaRequest,
  buildPrompt,
  buildRefineRequest,
  collectGarmentReferences,
  fitImageBudget,
  MAX_IMAGE_URLS,
  type NanoBananaGenerateInput,
  prioritizeReference,
} from "./prompt.ts";

const base: NanoBananaGenerateInput = {
  poseImageUrl: "https://x/pose.jpg",
  identityReferenceUrls: ["https://x/id1.jpg", "https://x/id2.jpg"],
  garmentReferences: collectGarmentReferences({
    front: "https://x/front.jpg",
    back: "https://x/back.jpg",
  }),
  backgroundDescription: "lounge butik mewah",
};

describe("collectGarmentReferences", () => {
  it("keeps the fixed order and labels each photo", () => {
    const refs = collectGarmentReferences({
      front: "https://x/front.jpg",
      back: "https://x/back.jpg",
      detailBack: "https://x/db.jpg",
      detailNeck: "https://x/neck.jpg",
    });
    expect(refs.map((r) => r.url)).toEqual([
      "https://x/front.jpg",
      "https://x/neck.jpg",
      "https://x/back.jpg",
      "https://x/db.jpg",
    ]);
    expect(refs[0].label).toContain("FRONT FLAT-LAY");
    expect(refs[2].label).toContain("BACK FLAT-LAY");
  });
});

describe("prioritizeReference", () => {
  const refs = collectGarmentReferences({ front: "https://x/f.jpg", back: "https://x/b.jpg" });

  it("moves the matching photo to the front", () => {
    expect(prioritizeReference(refs, "https://x/b.jpg").map((r) => r.url)).toEqual([
      "https://x/b.jpg",
      "https://x/f.jpg",
    ]);
  });

  it("leaves the list alone when nothing matches", () => {
    expect(prioritizeReference(refs, undefined)).toBe(refs);
    expect(prioritizeReference(refs, "https://x/none.jpg")).toBe(refs);
  });
});

describe("buildPrompt", () => {
  it("lists every product photo in the reference map", () => {
    const prompt = buildPrompt(base);
    expect(prompt).toContain(
      "PRODUCT REFERENCE MAP: the 2 PRODUCT REFERENCE image(s) below appear immediately after the 3 MODEL REFERENCE image(s)",
    );
    expect(prompt).toContain("PRODUCT REFERENCE 1 = FRONT FLAT-LAY");
    expect(prompt).toContain("5. BACKGROUND & SETTING: lounge butik mewah.");
    expect(prompt).not.toContain("2b. MIXED COLOR");
    expect(prompt).not.toContain("2c. BACK VIEW");
    expect(prompt.endsWith("Produce ONE final photorealistic image.")).toBe(true);
  });

  it("adds the back-view and short-hijab rules for back photos", () => {
    const prompt = buildPrompt({ ...base, isBackView: true });
    expect(prompt).toContain("2c. BACK VIEW REFERENCE PRIORITY");
    expect(prompt).toContain("MUST end AT THE NECK");
  });

  it("adds the color rule for seri photos", () => {
    const prompt = buildPrompt({ ...base, isColorVariant: true, productWarna: "MAROON" });
    expect(prompt).toContain("2b. MIXED COLOR REFERENCE HANDLING");
    expect(prompt).toContain('"MAROON"');
  });

  it("explains the scene and background reference images", () => {
    const prompt = buildPrompt({
      ...base,
      sceneReferenceImageUrl: "https://x/utama.png",
      backgroundReferenceImageUrl: "https://x/logo.png",
    });
    expect(prompt).toContain("5a. SCENE CONTINUITY");
    expect(prompt).toContain("(4) one BACKGROUND REFERENCE image, given LAST");
  });

  it("adds the brand pin rule and its place in the image list", () => {
    const prompt = buildPrompt({
      ...base,
      sceneReferenceImageUrl: "https://x/utama.png",
      brandPinReferenceUrl: "https://x/pin.jpg",
      backgroundReferenceImageUrl: "https://x/logo.png",
    });
    expect(prompt).toContain("(4) one PIN REFERENCE image");
    expect(prompt).toContain("(5) one BACKGROUND REFERENCE image, given LAST");
    expect(prompt).toContain("2d. BRAND PIN");
    expect(prompt).toContain(
      "brand pin on the garment described in clause 2d and the backdrop mark",
    );
  });

  it("always forbids extra logos, even without a pin", () => {
    const prompt = buildPrompt(base);
    expect(prompt).toContain("10. NO EXTRA LOGOS OR TEXT");
    expect(prompt).not.toContain("2d. BRAND PIN");
    expect(prompt).not.toContain("ONLY brand marks allowed");
  });

  it("adds accessories when given", () => {
    expect(buildPrompt({ ...base, accessoryPromptFragments: ["tas kecil", "bros"] })).toContain(
      "Add these accessories if appropriate: tas kecil, bros.",
    );
  });
});

describe("buildNanoBananaRequest", () => {
  it("sends images in the order the prompt describes", () => {
    const request = buildNanoBananaRequest(
      {
        ...base,
        sceneReferenceImageUrl: "https://x/scene.png",
        backgroundReferenceImageUrl: "https://x/logo.png",
      },
      42,
    );
    expect(request.image_urls).toEqual([
      "https://x/pose.jpg",
      "https://x/id1.jpg",
      "https://x/id2.jpg",
      "https://x/front.jpg",
      "https://x/back.jpg",
      "https://x/scene.png",
      "https://x/logo.png",
    ]);
    expect(request).toMatchObject({
      aspect_ratio: "3:4",
      resolution: "2K",
      output_format: "png",
      seed: 42,
    });
  });
});

describe("buildNanoBananaRequest with the brand pin", () => {
  it("sends the pin right after the product photos", () => {
    const request = buildNanoBananaRequest(
      {
        ...base,
        brandPinReferenceUrl: "https://x/pin.jpg",
        backgroundReferenceImageUrl: "https://x/logo.png",
      },
      1,
    );
    expect(request.image_urls.slice(-3)).toEqual([
      "https://x/back.jpg",
      "https://x/pin.jpg",
      "https://x/logo.png",
    ]);
  });

  it("counts the pin in the 14 image limit", () => {
    const many = collectGarmentReferences({
      front: "https://x/1.jpg",
      back: "https://x/2.jpg",
      detailBack: "https://x/3.jpg",
      detailNeck: "https://x/4.jpg",
    });
    const fitted = fitImageBudget({
      ...base,
      garmentReferences: [...many, ...many, ...many, ...many],
      brandPinReferenceUrl: "https://x/pin.jpg",
    });
    const total =
      1 + (fitted.identityReferenceUrls?.length ?? 0) + fitted.garmentReferences.length + 1;
    expect(total).toBeLessThanOrEqual(MAX_IMAGE_URLS);
  });
});

describe("fitImageBudget", () => {
  it("never sends more than 14 images and keeps one identity photo", () => {
    const many = collectGarmentReferences({
      front: "https://x/1",
      back: "https://x/2",
      detailNeck: "https://x/3",
      detailSleeve: "https://x/4",
      detailHand: "https://x/5",
      detailBack: "https://x/6",
      detailChest: "https://x/7",
      detailHem: "https://x/8",
      fullBody: "https://x/9",
    });
    const input = {
      ...base,
      garmentReferences: [...many, ...many.map((r) => ({ ...r, url: `${r.url}b` }))],
      sceneReferenceImageUrl: "https://x/scene",
      backgroundReferenceImageUrl: "https://x/logo",
    };
    const fitted = fitImageBudget(input);
    expect(fitted.identityReferenceUrls).toHaveLength(1);
    expect(fitted.garmentReferences).toHaveLength(MAX_IMAGE_URLS - 3 - 1);
    expect(buildNanoBananaRequest(input, 1).image_urls).toHaveLength(MAX_IMAGE_URLS);
  });

  it("keeps everything when it fits", () => {
    expect(fitImageBudget(base)).toEqual(base);
  });
});

describe("buildRefineRequest", () => {
  it("edits only the previous photo, with the note in the prompt", () => {
    const req = buildRefineRequest(
      {
        previousResultUrl: "https://img/old.png",
        note: "lengan lebih panjang",
        referenceImageUrls: [],
      },
      5,
    );
    expect(req.image_urls).toEqual(["https://img/old.png"]);
    expect(req).toMatchObject({
      aspect_ratio: "3:4",
      resolution: "2K",
      output_format: "png",
      seed: 5,
    });
    expect(req.prompt).toContain(
      'ONLY apply this specific correction, as narrowly as possible: "lengan lebih panjang"',
    );
    expect(req.prompt).not.toContain("CORRECTION REFERENCE");
  });

  it("adds reference photos after the previous photo", () => {
    const req = buildRefineRequest(
      {
        previousResultUrl: "https://img/old.png",
        note: "pose",
        referenceImageUrls: ["https://img/r.jpg"],
      },
      1,
    );
    expect(req.image_urls).toEqual(["https://img/old.png", "https://img/r.jpg"]);
    expect(req.prompt).toContain("CORRECTION REFERENCE");
  });
});

describe("buildRefineRequest with the brand pin", () => {
  it("sends the pin last and keeps it in place", () => {
    const req = buildRefineRequest(
      {
        previousResultUrl: "https://img/old.png",
        note: "pose",
        referenceImageUrls: ["https://img/r.jpg"],
        brandPinUrl: "https://img/pin.jpg",
      },
      1,
    );
    expect(req.image_urls).toEqual([
      "https://img/old.png",
      "https://img/r.jpg",
      "https://img/pin.jpg",
    ]);
    expect(req.prompt).toContain("PIN REFERENCE image is also provided last");
    expect(req.prompt).toContain("The only brand mark allowed is the small pin");
  });

  it("forbids new logos without a pin", () => {
    const req = buildRefineRequest(
      { previousResultUrl: "https://img/old.png", note: "pose", referenceImageUrls: [] },
      1,
    );
    expect(req.prompt).toContain("Do not add any logo");
    expect(req.prompt).not.toContain("PIN REFERENCE");
  });
});
