import { describe, expect, it } from "vitest";
import {
  applyCorrection,
  buildPassInput,
  buildSampelNomor,
  EXPIRED_SUBMIT,
  EXPIRED_WAIT,
  type GenState,
  isOverdue,
  isPassRole,
  type PassContext,
  parseAddSeriRequest,
  parseGenerateSetRequest,
  parseRegenerateRequest,
  parseSetId,
  planGenerations,
  planPoll,
  planSeriGenerations,
  refineGarment,
  refineTarget,
  regenerateSeed,
  seedFromSetId,
  sortForDisplay,
  summarizeSet,
  withChosenBackground,
} from "./plan.ts";

const MODEL = "11111111-1111-4111-8111-111111111111";
const POSE = "22222222-2222-4222-8222-222222222222";
const BACK = "33333333-3333-4333-8333-333333333333";

const valid = {
  modelId: MODEL,
  poseId: POSE,
  productImages: { front: "https://x/front.jpg", back: "https://x/back.jpg", detailBack: "" },
  seriEntries: [{ warna: " MAROON ", image: "https://x/maroon.jpg" }],
};

describe("parseGenerateSetRequest", () => {
  it("accepts a valid request and fills defaults", () => {
    expect(parseGenerateSetRequest(valid)).toEqual({
      modelId: MODEL,
      poseId: POSE,
      productKode: undefined,
      backgroundMode: "auto",
      backgroundPresetId: undefined,
      accessoryPresetIds: [],
      productImages: { front: "https://x/front.jpg", back: "https://x/back.jpg" },
      productWarna: undefined,
      seriEntries: [{ warna: "MAROON", image: "https://x/maroon.jpg" }],
      usePin: false,
    });
  });

  it("keeps usePin only when it is exactly true", () => {
    expect(parseGenerateSetRequest({ ...valid, usePin: true }).usePin).toBe(true);
    expect(parseGenerateSetRequest({ ...valid, usePin: "true" }).usePin).toBe(false);
  });

  it("requires the front photo", () => {
    expect(() => parseGenerateSetRequest({ ...valid, productImages: {} })).toThrow(
      "tampak depan wajib",
    );
  });

  it("requires a model and pose", () => {
    expect(() => parseGenerateSetRequest({ ...valid, modelId: "x" })).toThrow("Pilih model dulu.");
    expect(() => parseGenerateSetRequest({ ...valid, poseId: undefined })).toThrow(
      "Pilih pose dulu.",
    );
  });

  it("rejects an unknown background mode", () => {
    expect(() => parseGenerateSetRequest({ ...valid, backgroundMode: "random" })).toThrow(
      "background tidak dikenal",
    );
  });

  it("rejects more than 6 seri colors", () => {
    const seriEntries = Array.from({ length: 7 }, (_, i) => ({
      warna: `W${i}`,
      image: "https://x/w.jpg",
    }));
    expect(() => parseGenerateSetRequest({ ...valid, seriEntries })).toThrow(
      "Maksimal 6 warna seri",
    );
  });

  it("needs a name and photo for each seri color", () => {
    expect(() =>
      parseGenerateSetRequest({ ...valid, seriEntries: [{ warna: "", image: "https://x/a.jpg" }] }),
    ).toThrow("nama warna");
    expect(() => parseGenerateSetRequest({ ...valid, seriEntries: [{ warna: "HITAM" }] })).toThrow(
      '"HITAM" belum diupload',
    );
  });

  it("rejects a product photo that is not a web address", () => {
    expect(() =>
      parseGenerateSetRequest({
        ...valid,
        productImages: { front: "https://x/f.jpg", back: "file.jpg" },
      }),
    ).toThrow("alamatnya tidak valid");
  });
});

describe("parseAddSeriRequest", () => {
  const SET = "44444444-4444-4444-8444-444444444444";

  it("accepts a set id with seri entries", () => {
    expect(
      parseAddSeriRequest({
        setId: SET,
        seriEntries: [{ warna: " navy ", image: "https://x/n.jpg" }],
      }),
    ).toEqual({ setId: SET, seriEntries: [{ warna: "navy", image: "https://x/n.jpg" }] });
  });

  it("passes an explicit usePin choice", () => {
    const entries = [{ warna: "navy", image: "https://x/n.jpg" }];
    expect(parseAddSeriRequest({ setId: SET, seriEntries: entries, usePin: true }).usePin).toBe(
      true,
    );
    expect(parseAddSeriRequest({ setId: SET, seriEntries: entries }).usePin).toBeUndefined();
  });

  it("requires at least one entry", () => {
    expect(() => parseAddSeriRequest({ setId: SET, seriEntries: [] })).toThrow(
      "Tambahkan minimal 1 warna seri beserta fotonya.",
    );
  });

  it("rejects a bad set id and duplicate warna", () => {
    expect(() => parseAddSeriRequest({ setId: "x", seriEntries: [] })).toThrow(
      "Set foto tidak ditemukan.",
    );
    expect(() =>
      parseAddSeriRequest({
        setId: SET,
        seriEntries: [
          { warna: "Navy", image: "https://x/1.jpg" },
          { warna: "NAVY", image: "https://x/2.jpg" },
        ],
      }),
    ).toThrow('Warna seri "NAVY" dobel.');
  });
});

describe("planSeriGenerations", () => {
  it("plans a front and back pass per warna, all queued", () => {
    const plan = planSeriGenerations([{ warna: "NAVY", image: "https://x/n.jpg" }], BACK);
    expect(plan).toEqual([
      {
        image_role: "seri",
        pose_id: null,
        variant_warna: "NAVY",
        variant_product_images: { image: "https://x/n.jpg" },
        status: "queued",
      },
      {
        image_role: "seri_angle",
        pose_id: BACK,
        variant_warna: "NAVY",
        variant_product_images: { image: "https://x/n.jpg" },
        status: "queued",
      },
    ]);
  });
});

describe("parseSetId", () => {
  it("returns a valid id and rejects others", () => {
    expect(parseSetId({ setId: MODEL })).toBe(MODEL);
    expect(() => parseSetId({ setId: "abc" })).toThrow("Set foto tidak ditemukan.");
  });
});

describe("buildSampelNomor", () => {
  it("uses the date and a 4-character code", () => {
    expect(buildSampelNomor(new Date("2026-12-19T03:00:00Z"), () => 0)).toBe("GEN-20261219-0000");
    expect(buildSampelNomor(new Date("2026-12-19T03:00:00Z"), () => 0.5)).toMatch(
      /^GEN-20261219-[0-9A-Z]{4}$/,
    );
  });
});

describe("seedFromSetId", () => {
  it("is stable for the same set", () => {
    expect(seedFromSetId(MODEL)).toBe(seedFromSetId(MODEL));
    expect(seedFromSetId(MODEL)).toBe(0x11111111 % 1_000_000_000);
  });
});

describe("planGenerations", () => {
  it("plans utama, angle and two photos per seri color", () => {
    const plan = planGenerations(parseGenerateSetRequest(valid), BACK);
    expect(plan.map((g) => [g.image_role, g.pose_id, g.variant_warna, g.status])).toEqual([
      ["utama", POSE, null, "processing"],
      ["angle", BACK, null, "queued"],
      ["seri", null, "MAROON", "queued"],
      ["seri_angle", BACK, "MAROON", "queued"],
    ]);
    expect(plan[2].variant_product_images).toEqual({ image: "https://x/maroon.jpg" });
  });
});

describe("buildPassInput", () => {
  const ctx: PassContext = {
    productImages: {
      front: "https://x/front.jpg",
      back: "https://x/back.jpg",
      detailBack: "https://x/db.jpg",
    },
    productWarna: "HITAM",
    backgroundDescription: "taman",
    accessoryPromptFragments: [],
    utamaPoseUrl: "https://x/pose-utama.jpg",
    posesById: new Map([[BACK, "https://x/pose-back.jpg"]]),
    identityPool: [
      "https://x/pose-utama.jpg",
      "https://x/id1.jpg",
      "https://x/id2.jpg",
      "https://x/id3.jpg",
    ],
    utamaResultUrl: "https://x/utama-result.png",
  };

  it("builds the utama photo without a scene reference", () => {
    const input = buildPassInput(
      { image_role: "utama", pose_id: POSE, variant_warna: null, variant_product_images: null },
      ctx,
    );
    expect(input.poseImageUrl).toBe("https://x/pose-utama.jpg");
    expect(input.identityReferenceUrls).toEqual(["https://x/id1.jpg", "https://x/id2.jpg"]);
    expect(input.sceneReferenceImageUrl).toBeUndefined();
    expect(input.isBackView).toBe(false);
    expect(input.productWarna).toBe("HITAM");
    expect(input.brandPinReferenceUrl).toBeUndefined();
  });

  it("passes the brand pin through to the photo", () => {
    const input = buildPassInput(
      { image_role: "utama", pose_id: POSE, variant_warna: null, variant_product_images: null },
      { ...ctx, brandPinUrl: "https://x/pin.jpg" },
    );
    expect(input.brandPinReferenceUrl).toBe("https://x/pin.jpg");
  });

  it("puts the back photos first for the angle photo", () => {
    const input = buildPassInput(
      { image_role: "angle", pose_id: BACK, variant_warna: null, variant_product_images: null },
      ctx,
    );
    expect(input.poseImageUrl).toBe("https://x/pose-back.jpg");
    expect(input.garmentReferences.map((r) => r.url)).toEqual([
      "https://x/back.jpg",
      "https://x/db.jpg",
      "https://x/front.jpg",
    ]);
    expect(input.sceneReferenceImageUrl).toBe("https://x/utama-result.png");
    expect(input.isBackView).toBe(true);
  });

  it.each([
    ["utama", POSE],
    ["angle", BACK],
  ])("keeps the background of the current %s photo when it is made again", (role, pose) => {
    const input = buildPassInput(
      { image_role: role, pose_id: pose, variant_warna: null, variant_product_images: null },
      { ...ctx, currentPhotoUrl: "https://x/current.png" },
    );
    expect(input.sceneReferenceImageUrl).toBe("https://x/current.png");
    expect(input.keepsScene).toBe(true);
    expect(
      buildPassInput(
        { image_role: role, pose_id: pose, variant_warna: null, variant_product_images: null },
        ctx,
      ).keepsScene,
    ).toBe(false);
  });

  it("leaves the main photo's place out when another background is chosen", () => {
    const chosen = withChosenBackground(ctx, {
      description: "runway",
      referenceImageUrl: "https://x/logo.png",
    });
    const input = buildPassInput(
      { image_role: "angle", pose_id: BACK, variant_warna: null, variant_product_images: null },
      chosen,
    );
    expect(input.sceneReferenceImageUrl).toBeUndefined();
    expect(input.backgroundDescription).toBe("runway");
    expect(input.backgroundReferenceImageUrl).toBe("https://x/logo.png");
    expect(input.newBackground).toBe(true);
    const random = withChosenBackground(
      { ...ctx, backgroundReferenceImageUrl: "https://x/old-logo.png" },
      { description: "taman" },
    );
    expect(random.backgroundReferenceImageUrl).toBeUndefined();
  });

  it("never sends the pin photo for a back view", () => {
    const input = buildPassInput(
      { image_role: "angle", pose_id: BACK, variant_warna: null, variant_product_images: null },
      { ...ctx, brandPinUrl: "https://x/pin.jpg" },
    );
    expect(input.brandPinReferenceUrl).toBeUndefined();
  });

  it("adds the target color photo for seri", () => {
    const input = buildPassInput(
      {
        image_role: "seri",
        pose_id: null,
        variant_warna: "MAROON",
        variant_product_images: { image: "https://x/maroon.jpg" },
      },
      ctx,
    );
    expect(input.poseImageUrl).toBe("https://x/pose-utama.jpg");
    expect(input.isColorVariant).toBe(true);
    expect(input.productWarna).toBe("MAROON");
    const [front, target] = input.garmentReferences;
    expect(front.url).toBe("https://x/front.jpg");
    expect(target.url).toBe("https://x/maroon.jpg");
    expect(target.label).toContain('TARGET COLOR FULL-BODY FLAT-LAY ("MAROON")');
  });

  it("fails when the pose photo is missing", () => {
    expect(() =>
      buildPassInput(
        {
          image_role: "angle",
          pose_id: "missing",
          variant_warna: null,
          variant_product_images: null,
        },
        ctx,
      ),
    ).toThrow("Foto pose");
  });

  it("fails when a seri photo has no color image", () => {
    expect(() =>
      buildPassInput(
        {
          image_role: "seri",
          pose_id: null,
          variant_warna: "MAROON",
          variant_product_images: null,
        },
        ctx,
      ),
    ).toThrow("Foto warna seri");
  });
});

describe("planPoll", () => {
  const NOW = Date.parse("2026-12-19T01:00:00Z");
  const recent = new Date(NOW - 60_000).toISOString();
  const gen = (
    id: string,
    image_role: string,
    status: string,
    fal_request_id: string | null = null,
    created_at = recent,
  ): GenState => ({
    id,
    image_role,
    status,
    fal_request_id,
    cost: null,
    created_at,
  });

  it("only checks utama while it runs", () => {
    const plan = planPoll(
      [gen("u", "utama", "processing", "r1"), gen("a", "angle", "queued")],
      NOW,
    );
    expect(plan.check.map((g) => g.id)).toEqual(["u"]);
    expect(plan.submit).toEqual([]);
  });

  it("submits the queued photos once utama is done", () => {
    const plan = planPoll(
      [
        gen("u", "utama", "completed"),
        gen("a", "angle", "queued"),
        gen("s", "seri", "processing", "r2"),
      ],
      NOW,
    );
    expect(plan.submit.map((g) => g.id)).toEqual(["a"]);
    expect(plan.check.map((g) => g.id)).toEqual(["s"]);
  });

  it("still submits the rest when utama failed", () => {
    expect(
      planPoll([gen("u", "utama", "failed"), gen("a", "angle", "queued")], NOW).submit,
    ).toHaveLength(1);
  });

  it("expires a photo stuck before it was sent", () => {
    const old = new Date(NOW - 20 * 60_000).toISOString();
    const plan = planPoll([gen("u", "utama", "processing", null, old)], NOW);
    expect(plan.expire).toEqual([
      { gen: gen("u", "utama", "processing", null, old), reason: EXPIRED_SUBMIT },
    ]);
  });

  it("still asks fal about a sent photo after an hour, because it may be paid for", () => {
    const old = new Date(NOW - 61 * 60_000).toISOString();
    const sent = gen("u", "utama", "processing", "r1", old);
    const plan = planPoll([sent], NOW);
    expect(plan.check).toEqual([sent]);
    expect(plan.expire).toEqual([]);
    expect(isOverdue(sent, NOW)).toBe(true);
  });

  it("expires a photo that was never sent for more than an hour", () => {
    const old = new Date(NOW - 61 * 60_000).toISOString();
    const plan = planPoll(
      [gen("u", "utama", "completed"), gen("a", "angle", "queued", null, old)],
      NOW,
    );
    expect(plan.expire[0].reason).toBe(EXPIRED_WAIT);
    expect(plan.submit).toEqual([]);
  });
});

describe("summarizeSet", () => {
  it("is processing while any photo runs", () => {
    expect(
      summarizeSet([
        { status: "completed", cost: 2685 },
        { status: "queued", cost: null },
      ]),
    ).toEqual({
      status: "processing",
      totalCost: 2685,
    });
  });

  it("is completed, partial or failed once all photos end", () => {
    expect(
      summarizeSet([
        { status: "completed", cost: 10 },
        { status: "completed", cost: 10 },
      ]),
    ).toEqual({ status: "completed", totalCost: 20 });
    expect(
      summarizeSet([
        { status: "completed", cost: 10 },
        { status: "failed", cost: null },
      ]).status,
    ).toBe("partial");
    expect(summarizeSet([{ status: "failed", cost: null }]).status).toBe("failed");
  });
});

describe("parseRegenerateRequest", () => {
  const GEN = "44444444-4444-4444-8444-444444444444";

  it("accepts a plain re-roll", () => {
    expect(parseRegenerateRequest({ generationId: GEN })).toEqual({
      generationId: GEN,
      note: undefined,
      referenceImageUrls: [],
      lockGarment: false,
    });
  });

  it("passes an explicit usePin choice", () => {
    expect(parseRegenerateRequest({ generationId: GEN, usePin: false }).usePin).toBe(false);
    expect(parseRegenerateRequest({ generationId: GEN }).usePin).toBeUndefined();
  });

  it("accepts a note with references", () => {
    expect(
      parseRegenerateRequest({
        generationId: GEN,
        note: "  lengan kurang panjang ",
        referenceImageUrls: ["https://x/1.jpg"],
      }),
    ).toEqual({
      generationId: GEN,
      note: "lengan kurang panjang",
      referenceImageUrls: ["https://x/1.jpg"],
      lockGarment: false,
    });
  });

  it("locks the product only with a note", () => {
    expect(
      parseRegenerateRequest({
        generationId: GEN,
        note: "background lebih terang",
        lockGarment: true,
      }).lockGarment,
    ).toBe(true);
    expect(() => parseRegenerateRequest({ generationId: GEN, lockGarment: true })).toThrow(
      "Tulis dulu apa yang mau diubah",
    );
  });

  it("keeps the background unless another one is chosen, also for older pages", () => {
    expect(parseRegenerateRequest({ generationId: GEN }).background).toBeUndefined();
    const older = parseRegenerateRequest({ generationId: GEN, backgroundMode: "auto" });
    expect(older.background).toBeUndefined();
  });

  it("reads the background choice and ignores it when the product is locked", () => {
    const PRESET = "55555555-5555-4555-8555-555555555555";
    const random = parseRegenerateRequest({ generationId: GEN, backgroundMode: "random" });
    expect(random.background).toEqual({ mode: "auto" });
    expect(
      parseRegenerateRequest({
        generationId: GEN,
        backgroundMode: "preset",
        backgroundPresetId: PRESET,
      }).background,
    ).toEqual({ mode: "preset", presetId: PRESET });
    expect(() => parseRegenerateRequest({ generationId: GEN, backgroundMode: "preset" })).toThrow(
      "Pilih preset background dulu.",
    );
    expect(
      parseRegenerateRequest({
        generationId: GEN,
        note: "pose",
        lockGarment: true,
        backgroundMode: "random",
      }).background,
    ).toBeUndefined();
    expect(parseRegenerateRequest({ generationId: GEN }).background).toBeUndefined();
  });

  it("refines the previous photo only when locked, noted and already made", () => {
    expect(refineTarget({ lockGarment: true, note: "x" }, "https://img/old.png")).toEqual({
      note: "x",
      previousResultUrl: "https://img/old.png",
    });
    expect(refineTarget({ lockGarment: false, note: "x" }, "https://img/old.png")).toBeNull();
    expect(refineTarget({ lockGarment: true, note: undefined }, "https://img/old.png")).toBeNull();
    expect(refineTarget({ lockGarment: true, note: "x" }, null)).toBeNull();
  });

  it("rejects bad input with clear messages", () => {
    expect(() => parseRegenerateRequest({})).toThrow("Foto tidak ditemukan.");
    expect(() => parseRegenerateRequest({ generationId: GEN, note: "a".repeat(501) })).toThrow(
      "maksimal 500 huruf",
    );
    expect(() =>
      parseRegenerateRequest({
        generationId: GEN,
        note: "x",
        referenceImageUrls: ["https://a", "https://b", "https://c", "https://d"],
      }),
    ).toThrow("maksimal 3");
    expect(() =>
      parseRegenerateRequest({ generationId: GEN, note: "x", referenceImageUrls: ["bukan url"] }),
    ).toThrow("Upload ulang");
    expect(() =>
      parseRegenerateRequest({ generationId: GEN, referenceImageUrls: ["https://x/1.jpg"] }),
    ).toThrow("Tulis catatan perbaikan");
  });
});

describe("isPassRole", () => {
  it("allows only the four AI photo roles", () => {
    expect(isPassRole("utama")).toBe(true);
    expect(isPassRole("seri_angle")).toBe(true);
    expect(isPassRole("detail")).toBe(false);
    expect(isPassRole("kolase_pilihan")).toBe(false);
  });
});

describe("refineGarment", () => {
  const images = { front: "https://x/front.jpg", back: "https://x/back.jpg" };
  const gen = (image_role: string, warna: string | null = null, image?: string) => ({
    image_role,
    pose_id: null,
    variant_warna: warna,
    variant_product_images: image ? { image } : null,
  });
  const urls = (g: ReturnType<typeof gen>) =>
    refineGarment(g, images).garmentReferences.map((r) => r.url);

  it("starts with the side the photo shows", () => {
    expect(urls(gen("utama"))[0]).toBe("https://x/front.jpg");
    expect(urls(gen("angle"))[0]).toBe("https://x/back.jpg");
  });

  it("adds a colour's own photo, and sends nothing when that is missing", () => {
    const own = "https://x/maroon.jpg";
    expect(urls(gen("seri", "MAROON", own))).toContain(own);
    expect(refineGarment(gen("seri_angle", "MAROON", own), images).isColorVariant).toBe(true);
    expect(urls(gen("seri", "MAROON"))).toEqual([]);
  });

  it("copes with a set that has no product photos", () => {
    expect(refineGarment(gen("utama"), null).garmentReferences).toEqual([]);
  });
});

describe("applyCorrection", () => {
  const input = {
    poseImageUrl: "https://x/pose.jpg",
    garmentReferences: [],
    backgroundDescription: "studio",
  };

  it("leaves the input alone without a note", () => {
    expect(
      applyCorrection(input, { referenceImageUrls: [], previousResultUrl: "https://x/old.jpg" }),
    ).toBe(input);
  });

  it("adds the note, references and previous result", () => {
    expect(
      applyCorrection(input, {
        note: "perbaiki kerah",
        referenceImageUrls: ["https://x/r.jpg"],
        previousResultUrl: "https://x/old.jpg",
      }),
    ).toMatchObject({
      correctionNote: "perbaiki kerah",
      correctionReferenceUrls: ["https://x/r.jpg"],
      previousResultUrl: "https://x/old.jpg",
    });
    expect(
      applyCorrection(input, { note: "x", referenceImageUrls: [] }).correctionReferenceUrls,
    ).toBeUndefined();
  });
});

describe("regenerateSeed", () => {
  it("makes a whole seed from the random source", () => {
    expect(regenerateSeed(() => 0.5)).toBe(500_000_000);
    expect(regenerateSeed(() => 0)).toBe(0);
  });
});

describe("sortForDisplay", () => {
  it("puts utama and angle first, then seri pairs by colour", () => {
    const gens = [
      { image_role: "seri_angle", variant_warna: "NAVY" },
      { image_role: "utama", variant_warna: null },
      { image_role: "seri", variant_warna: "MAROON" },
      { image_role: "angle", variant_warna: null },
      { image_role: "seri", variant_warna: "NAVY" },
      { image_role: "seri_angle", variant_warna: "MAROON" },
    ];
    expect(sortForDisplay(gens).map((g) => `${g.image_role}:${g.variant_warna}`)).toEqual([
      "utama:null",
      "angle:null",
      "seri:MAROON",
      "seri_angle:MAROON",
      "seri:NAVY",
      "seri_angle:NAVY",
    ]);
  });
});

describe("summarizeSet with regenerated photos", () => {
  it("keeps the cost of a photo whose regenerate failed", () => {
    expect(
      summarizeSet([
        { status: "completed", cost: 10 },
        { status: "failed", cost: 10 },
      ]),
    ).toEqual({ status: "partial", totalCost: 20 });
  });
});
