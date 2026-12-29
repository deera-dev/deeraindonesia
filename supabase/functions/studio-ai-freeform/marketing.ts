export const MARKETING_ASPECT_RATIO = "4:5";
export const MAX_SCENE_LENGTH = 1000;

export interface MarketingRequest {
  sourceImageUrl: string;
  sceneDescription: string;
}

export interface MarketingFalInput {
  prompt: string;
  image_urls: string[];
  aspect_ratio: typeof MARKETING_ASPECT_RATIO;
  resolution: "2K";
  output_format: "png";
  seed: number;
}

const IDENTITY_AND_GARMENT_LOCK = [
  "You are an expert editorial fashion photo director specializing in transforming a plain studio product photo into a natural, story-driven lifestyle photograph — the kind of candid-feeling image a premium fashion brand posts on Instagram, not a static catalog shot.",
  "You are given ONE source photograph of a real woman wearing a real garment, currently photographed in a plain/studio setting, standing in a static catalog pose.",
  "TASK: reimagine this as a genuine editorial moment in the new scene described below — the same woman, wearing the exact same garment, now naturally living inside that moment/story rather than posing for a catalog photo.",
  "MUST STAY IDENTICAL (non-negotiable): her face and facial identity — face shape, eyes, eyebrows, nose, lips, jawline, skin tone, skin texture — must clearly be the same person. Her hijab/headscarf color and general style must stay the same. And reproduce the exact garment color, fabric appearance, texture, lace, embroidery, motifs, printed or woven patterns, borders, trims, stitching, seams, silhouette, and proportions exactly as shown in the source photo — do not simplify, redesign, or hallucinate any garment detail, and do not let a new pose distort or hide the garment's true construction.",
  "MAY CHANGE to fit the story (encouraged, this is the point): her exact pose, body language, gesture, gaze direction, and the framing/crop — a natural candid moment (walking, mid-turn, glancing toward something, sitting, interacting with her surroundings) is preferred over a static frontal standing pose, as long as she is unmistakably the same person wearing the unmistakably same garment.",
  "Do not add, remove, or change any accessories/jewelry already on her, and do not swap the garment for a different design.",
].join(" ");

function isUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function parseMarketingRequest(raw: unknown): MarketingRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  if (!isUrl(body.sourceImageUrl)) throw new Error("Foto produk tidak valid. Pilih ulang fotonya.");
  const scene = typeof body.sceneDescription === "string" ? body.sceneDescription.trim() : "";
  if (!scene) throw new Error("Tulis arahan suasana dulu.");
  if (scene.length > MAX_SCENE_LENGTH) {
    throw new Error(`Arahan suasana maksimal ${MAX_SCENE_LENGTH} huruf.`);
  }
  return { sourceImageUrl: body.sourceImageUrl, sceneDescription: scene };
}

export function buildMarketingPrompt(sceneDescription: string): string {
  return [
    IDENTITY_AND_GARMENT_LOCK,
    "",
    `SCENE & STORY: ${sceneDescription}.`,
    "",
    "Bring this scene to life as a genuine editorial moment — natural implied activity, ambient life, or context (soft-focus figures, motion, environment interaction, props being used) where the scene description calls for it, rather than an empty, static, perfectly tidy room with the woman just standing in it. Blend her naturally into the scene with realistic lighting direction, color temperature, shadows, depth of field, and perspective consistent with a premium editorial fashion photograph for Instagram.",
    "",
    "PHOTOGRAPHY STYLE: photorealistic, high-end editorial fashion photography, natural and elegant, premium modest-fashion brand aesthetic. No text, no watermark, no logo anywhere in the image. Avoid an obviously AI-generated, stiff/static, or illustration/CGI look.",
    "",
    "Before finalizing, verify internally: is this still unmistakably the same woman? Does the garment still match the source photo exactly in color, pattern, embroidery, and silhouette even in the new pose? Does it feel like a real candid editorial moment rather than a product cutout pasted onto a nice background? If the garment looks even slightly different, fix it — garment fidelity always wins over pose creativity.",
    "",
    "Produce ONE final photorealistic image.",
  ].join("\n");
}

export function marketingLabel(sceneDescription: string): string {
  return `Foto marketing: ${sceneDescription}`;
}

export function buildMarketingInput(request: MarketingRequest, seed: number): MarketingFalInput {
  return {
    prompt: buildMarketingPrompt(request.sceneDescription),
    image_urls: [request.sourceImageUrl],
    aspect_ratio: MARKETING_ASPECT_RATIO,
    resolution: "2K",
    output_format: "png",
    seed,
  };
}

export const MIN_COMBO_PHOTOS = 2;
export const MAX_COMBO_PHOTOS = 5;

export interface ComboRequest {
  sourceImageUrls: string[];
  sceneDescription: string;
}

export interface ComboFalInput extends Omit<MarketingFalInput, "image_urls"> {
  image_urls: string[];
}

const ORDINALS = ["first", "second", "third", "fourth", "fifth"];

export function parseComboRequest(raw: unknown): ComboRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const urls = body.sourceImageUrls;
  if (!Array.isArray(urls) || !urls.every(isUrl)) {
    throw new Error("Foto produk tidak valid. Pilih ulang fotonya.");
  }
  const unique = [...new Set(urls)];
  if (unique.length < MIN_COMBO_PHOTOS || unique.length > MAX_COMBO_PHOTOS) {
    throw new Error(
      `Foto gabungan butuh ${MIN_COMBO_PHOTOS} sampai ${MAX_COMBO_PHOTOS} foto berbeda.`,
    );
  }
  const { sceneDescription } = parseMarketingRequest({
    sourceImageUrl: unique[0],
    sceneDescription: body.sceneDescription,
  });
  return { sourceImageUrls: unique, sceneDescription };
}

function comboIdentityRules(count: number): string {
  const lines = [
    `You are an expert editorial fashion photo director. You are given ${count} separate source photographs, each showing ONE real woman wearing ONE real garment (Photo ${ORDINALS.slice(0, count).join(", ")} are ${count} different women with ${count} different garments, currently photographed separately in plain/studio settings).`,
    `TASK: compose a SINGLE new photorealistic photograph that shows ALL ${count} women together in the SAME new scene/moment described below, as if they had all been photographed together at the same time and place — like a group of friends or models appearing together in one premium editorial fashion photograph.`,
  ];
  for (let i = 0; i < count; i++) {
    lines.push(
      `MUST STAY IDENTICAL for the woman from Photo ${ORDINALS[i]} (non-negotiable): her face and facial identity (face shape, eyes, eyebrows, nose, lips, jawline, skin tone, skin texture), her hijab/headscarf color and general style, and the exact garment from Photo ${ORDINALS[i]} — color, fabric, texture, lace, embroidery, motifs, patterns, trims, stitching, silhouette, proportions — reproduced exactly, not redesigned or simplified.`,
    );
  }
  lines.push(
    "Do not blend, mix, or swap any facial features or garment details between the women — each keeps HER OWN face and HER OWN garment exactly as shown in her respective source photo.",
    "MAY CHANGE to fit the composed scene (encouraged): every woman's pose, body language, gesture, gaze direction, their positions/framing relative to each other, and how they interact (standing together, walking side by side, sitting and chatting, arranged in a natural group composition, etc.) — a natural, candid-feeling composition is preferred over stiff catalog poses simply pasted next to each other.",
    "The lighting, color grade, shadows, and perspective on every woman must be consistent with each other and with the new scene, as if genuinely photographed together in one shot.",
    `If ${count} people is a lot to fit naturally in one frame, prefer a believable, well-composed group arrangement (slightly staggered depth, natural clustering) over cramming everyone stiffly in a single flat row.`,
  );
  return lines.join(" ");
}

export function buildComboPrompt(count: number, sceneDescription: string): string {
  return [
    comboIdentityRules(count),
    "",
    `SCENE & STORY: ${sceneDescription}.`,
    "",
    "Bring this scene to life as a genuine editorial moment featuring everyone together — natural implied activity, ambient life, or context where the scene description calls for it, rather than an empty, static studio backdrop. Photorealistic, high-end editorial fashion photography, premium modest-fashion brand aesthetic. No text, no watermark, no logo anywhere in the image.",
    "",
    `Before finalizing, verify internally: are these still unmistakably the same ${count} women from the ${count} source photos? Does each garment still match its own source photo exactly in color, pattern, embroidery, and silhouette? Does it look like one real photograph of everyone together, not images crudely merged? If any face or garment detail drifted, fix it — identity and garment fidelity for EVERYONE always wins over composition creativity.`,
    "",
    `Produce ONE final photorealistic image containing all ${count} women together in the same frame.`,
  ].join("\n");
}

export function comboLabel(sceneDescription: string): string {
  return `Foto gabungan: ${sceneDescription}`;
}

export function buildComboInput(request: ComboRequest, seed: number): ComboFalInput {
  return {
    prompt: buildComboPrompt(request.sourceImageUrls.length, request.sceneDescription),
    image_urls: request.sourceImageUrls,
    aspect_ratio: MARKETING_ASPECT_RATIO,
    resolution: "2K",
    output_format: "png",
    seed,
  };
}
