import { describe, expect, it } from "vitest";
import {
  buildNanoBananaRequest,
  buildPrompt,
  buildRefineRequest,
  collectGarmentReferences,
  fitImageBudget,
  MAX_IMAGE_URLS,
  type NanoBananaGenerateInput,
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

const photo = (name: string) => `https://x/${name}.jpg`;
/** What the Generate page can send when every box is filled. */
const allPhotos = {
  front: photo("front"),
  back: photo("back"),
  detailBack: photo("detailBack"),
  detailSleeve: photo("detailSleeve"),
  detailHand: photo("detailHand"),
  detailHem: photo("detailHem"),
  fullBody: photo("fullBody"),
};
const target = { url: photo("target"), label: 'TARGET COLOR FULL-BODY FLAT-LAY ("NAVY")' };
const names = (refs: { url: string }[]) => refs.map((r) => r.url.slice(10, -4));

describe("collectGarmentReferences", () => {
  it("labels each photo and marks the close-ups", () => {
    const refs = collectGarmentReferences({
      front: photo("front"),
      back: photo("back"),
      detailBack: photo("db"),
      detailNeck: photo("neck"),
    });
    expect(names(refs)).toEqual(["front", "neck", "back", "db"]);
    expect(refs[0].label).toContain("FRONT FLAT-LAY");
    expect(refs[2].label).toContain("BACK FLAT-LAY");
    expect(refs.map((r) => Boolean(r.closeUp))).toEqual([false, true, false, true]);
  });

  it("sends at most 6 photos, the ones the shot shows first", () => {
    expect(names(collectGarmentReferences(allPhotos))).toEqual([
      "front",
      "detailSleeve",
      "detailHand",
      "detailHem",
      "fullBody",
      "back",
    ]);
    expect(names(collectGarmentReferences(allPhotos, { isBackView: true }))).toEqual([
      "back",
      "detailBack",
      "detailSleeve",
      "detailHand",
      "detailHem",
      "front",
    ]);
  });

  it("always keeps the target colour and every close-up the shot shows", () => {
    expect(names(collectGarmentReferences(allPhotos, { target }))).toEqual([
      "front",
      "target",
      "detailSleeve",
      "detailHand",
      "detailHem",
      "fullBody",
    ]);
    expect(names(collectGarmentReferences(allPhotos, { isBackView: true, target }))).toEqual([
      "back",
      "target",
      "detailBack",
      "detailSleeve",
      "detailHand",
      "detailHem",
    ]);
  });

  it("starts a back view with the front photo when there is no back photo", () => {
    const { back: _back, ...noBack } = allPhotos;
    expect(names(collectGarmentReferences(noBack, { isBackView: true }))).toEqual([
      "front",
      "detailBack",
      "detailSleeve",
      "detailHand",
      "detailHem",
      "fullBody",
    ]);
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

  it("makes each close-up the authority for its own part and checks them one by one", () => {
    const garmentReferences = collectGarmentReferences(allPhotos);
    const prompt = buildPrompt({ ...base, garmentReferences });
    const closeUps = "PRODUCT REFERENCE 2, PRODUCT REFERENCE 3, PRODUCT REFERENCE 4";
    expect(prompt).toContain("PRODUCT REFERENCE 2 = SLEEVE DETAIL (close-up)");
    expect(prompt).toContain(`2e. DETAIL CLOSE-UPS (critical): ${closeUps} show`);
    expect(prompt).toContain(`Also go through ${closeUps} one by one`);
    expect(prompt).not.toContain("may show another colorway");
    expect(buildPrompt(base)).not.toContain("DETAIL CLOSE-UPS");
  });

  it("takes only the construction from close-ups in another colour", () => {
    const prompt = buildPrompt({
      ...base,
      garmentReferences: collectGarmentReferences(allPhotos, { target }),
      isColorVariant: true,
      productWarna: "NAVY",
    });
    expect(prompt).toContain("The close-ups may show another colorway");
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

describe("keeping the background", () => {
  const current = "https://x/current.png";
  const kept = { ...base, sceneReferenceImageUrl: current, keepsScene: true };

  it("takes the place from the current photo and nothing else", () => {
    const prompt = buildPrompt(kept);
    expect(prompt).toContain("5. BACKGROUND & SETTING — KEEP IT EXACTLY AS IT IS");
    expect(prompt).toContain('first described as: "lounge butik mewah"');
    expect(prompt).toContain("5a. WHAT THE SCENE REFERENCE IS NOT FOR");
    expect(prompt).not.toContain("DIFFERENT shot");
    expect(prompt).not.toContain("SCENE CONTINUITY");
    expect(prompt).not.toContain("BOLD, CLEAR CONTRAST");
    expect(prompt).not.toContain("undefined");
  });

  it("doesn't add the brand mark to a place that has none", () => {
    const prompt = buildPrompt({ ...kept, backgroundReferenceImageUrl: "https://x/logo.png" });
    expect(prompt).toContain("If the SCENE REFERENCE shows no such mark, do not add one");
    expect(prompt).not.toContain("FIXED ART-DIRECTED SCENE");
    expect(prompt).not.toContain("must appear physically integrated");
  });

  it("lets a note change the background, and sends the current photo once", () => {
    const input = { ...kept, correctionNote: "lampunya lebih terang", previousResultUrl: current };
    expect(buildPrompt(input)).toContain("Only if the CORRECTION FROM ART DIRECTOR above asks");
    const { image_urls } = buildNanoBananaRequest(input, 1);
    expect(image_urls.filter((url) => url === current)).toHaveLength(1);
    expect(buildNanoBananaRequest(kept, 1).image_urls).toContain(current);
  });

  it("changes nothing for a first photo or another shot of the set", () => {
    expect(buildPrompt({ ...base, keepsScene: true })).toBe(buildPrompt(base));
    expect(buildPrompt({ ...base, sceneReferenceImageUrl: current })).toContain(
      "5a. SCENE CONTINUITY",
    );
  });

  it("doesn't let the previous attempt bring back a background that was replaced", () => {
    const noted = { ...base, correctionNote: "kerah", previousResultUrl: current };
    expect(buildPrompt({ ...noted, newBackground: true })).toContain(
      "The one thing to leave behind in any case is its background",
    );
    expect(buildPrompt(noted)).not.toContain("leave behind");
    expect(buildPrompt({ ...base, newBackground: true })).toBe(buildPrompt(base));
  });

  it("stays within the image limit with everything filled in", () => {
    const { image_urls } = buildNanoBananaRequest(
      {
        ...kept,
        garmentReferences: collectGarmentReferences(allPhotos, { target }),
        correctionNote: "x",
        previousResultUrl: photo("previous"),
        correctionReferenceUrls: [photo("c1"), photo("c2"), photo("c3")],
        backgroundReferenceImageUrl: photo("logo"),
        brandPinReferenceUrl: photo("pin"),
      },
      1,
    );
    expect(image_urls).toHaveLength(MAX_IMAGE_URLS);
    expect(image_urls).toContain(current);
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

  it("keeps the target colour in the fullest request", () => {
    const fitted = fitImageBudget({
      ...base,
      garmentReferences: collectGarmentReferences(allPhotos, { isBackView: true, target }),
      previousResultUrl: photo("previous"),
      correctionReferenceUrls: [photo("c1"), photo("c2"), photo("c3")],
      sceneReferenceImageUrl: photo("scene"),
      backgroundReferenceImageUrl: photo("logo"),
      brandPinReferenceUrl: photo("pin"),
    });
    expect(names(fitted.garmentReferences)).toContain("target");
    expect(fitted.identityReferenceUrls).toHaveLength(1);
  });

  it("keeps everything when it fits", () => {
    expect(fitImageBudget(base)).toEqual(base);
  });
});

describe("buildRefineRequest", () => {
  const previous = "https://img/old.png";
  const garment = collectGarmentReferences(allPhotos, { target });
  const minimal = {
    previousResultUrl: previous,
    note: "lengannya kependekan",
    referenceImageUrls: [],
  };

  it("edits the previous photo, with the note first and again at the end", () => {
    const req = buildRefineRequest(minimal, 5);
    expect(req.image_urls).toEqual([previous]);
    expect(req).toMatchObject({
      aspect_ratio: "3:4",
      resolution: "2K",
      output_format: "png",
      seed: 5,
    });
    const lines = req.prompt.split("\n");
    expect(lines[1]).toContain("CHANGE TO MAKE");
    expect(lines[1]).toContain('"lengannya kependekan"');
    expect(lines.at(-2)).toContain(
      'BEFORE FINALIZING, read the note once more: "lengannya kependekan"',
    );
    expect(req.prompt).toContain("informal Indonesian");
    expect(req.prompt).not.toMatch(/narrowly|small, targeted|pixel-faithful|ALREADY-APPROVED/);
    expect(req.prompt).not.toMatch(/PRODUCT REFERENCE|CORRECTION REFERENCE|PIN REFERENCE/);
    expect(req.prompt).not.toContain("undefined");
  });

  it("sends the real garment, only for the part the note is about", () => {
    const req = buildRefineRequest({ ...minimal, garmentReferences: garment }, 1);
    expect(req.image_urls).toEqual([previous, ...garment.map((r) => r.url)]);
    expect(req.prompt).toContain(`IMAGE 2 = PRODUCT REFERENCE 1, ${garment[0].label}`);
    expect(req.prompt).toContain("IF THE NOTE IS ABOUT THE GARMENT");
    expect(req.prompt).not.toContain("Take color only from");
  });

  it("takes the colour of a colour photo from its own product photo", () => {
    const { prompt } = buildRefineRequest(
      { ...minimal, garmentReferences: garment, isColorVariant: true },
      1,
    );
    expect(prompt).toContain("Take color only from the photo marked TARGET COLOR");
  });

  it("names every picture in the order it is sent, within the limit", () => {
    const req = buildRefineRequest(
      {
        ...minimal,
        garmentReferences: garment,
        referenceImageUrls: [photo("c1"), photo("c2"), photo("c3")],
        brandPinUrl: photo("pin"),
      },
      1,
    );
    expect(req.image_urls.length).toBeLessThanOrEqual(MAX_IMAGE_URLS);
    const named = req.prompt.split("\n").filter((line) => /^IMAGE \d+ = /.test(line));
    expect(named).toHaveLength(req.image_urls.length);
    const place = (url: string) => named[req.image_urls.indexOf(url)];
    expect(place(previous)).toContain("PHOTO TO EDIT");
    expect(place(photo("target"))).toContain("TARGET COLOR");
    expect(place(photo("c2"))).toContain("CORRECTION REFERENCE 2");
    expect(place(photo("pin"))).toContain("PIN REFERENCE");
    expect(req.prompt).toContain("The only brand mark allowed is the small pin");
  });

  it("forbids new logos without a pin", () => {
    expect(buildRefineRequest(minimal, 1).prompt).toContain("Do not add any logo");
  });
});
