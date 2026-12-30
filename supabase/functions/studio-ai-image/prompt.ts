import {
  finalLogoCheck,
  noExtraLogoClause,
  PIN_CLAUSE,
  pinIntroClause,
  REFINE_PIN_NOTE,
  refineNoLogoClause,
} from "./brand-pin-clauses.ts";

export const NANO_BANANA_ENDPOINT = "fal-ai/nano-banana-pro/edit";
export const NANO_BANANA_COST_USD = 0.15;
export const MAX_IMAGE_URLS = 14;
/** Google documents high fidelity for up to 6 object photos in one Gemini 3 Pro Image request. */
export const MAX_GARMENT_REFERENCES = 6;

export type ProductImagesShape = {
  front: string;
  back?: string;
  detailNeck?: string;
  detailSleeve?: string;
  detailHand?: string;
  detailBack?: string;
  detailChest?: string;
  detailHem?: string;
  fullBody?: string;
};

export interface GarmentReference {
  url: string;
  label: string;
  /** Shows one part of the garment from nearby. */
  closeUp?: boolean;
}

const GARMENT_LABELS: Record<keyof ProductImagesShape, string> = {
  front:
    "FRONT FLAT-LAY — overall front construction, silhouette, print placement, and proportions",
  detailChest:
    "CHEST DETAIL (close-up) — exact embroidery, print, texture, buttons, and construction of the chest",
  detailBack:
    "BACK DETAIL (close-up) — exact back-panel embroidery, print, texture, seams, zipper/closure, and construction of the REAR of the garment",
  detailNeck: "NECK DETAIL (close-up) — exact neckline, collar, and surrounding construction",
  detailSleeve: "SLEEVE DETAIL (close-up) — exact sleeve construction, motif, and fabric detail",
  detailHand: "CUFF/WRIST DETAIL (close-up) — exact cuff, wrist, and button detail",
  detailHem: "HEM DETAIL (close-up) — exact lower garment, hem, and border",
  back: "BACK FLAT-LAY — rear construction; this is the PRIORITY source for any back-view photograph",
  fullBody: "FULL-BODY FLAT-LAY — use to verify overall garment proportions and silhouette",
};

const CLOSE_UPS: readonly (keyof ProductImagesShape)[] = [
  "detailChest",
  "detailNeck",
  "detailSleeve",
  "detailHand",
  "detailHem",
  "detailBack",
];

const FRONT_VIEW_ORDER: (keyof ProductImagesShape)[] = [
  "front",
  "detailChest",
  "detailNeck",
  "detailSleeve",
  "detailHand",
  "detailHem",
  "fullBody",
  "back",
  "detailBack",
];

const BACK_VIEW_ORDER: (keyof ProductImagesShape)[] = [
  "back",
  "detailBack",
  "detailSleeve",
  "detailHand",
  "detailHem",
  "front",
  "fullBody",
  "detailNeck",
  "detailChest",
];

/**
 * The garment photos for one shot, the most useful first: a photo of the whole garment from that
 * side, the target colour, the close-ups that this side shows, then the rest while there is room.
 */
export function collectGarmentReferences(
  images: ProductImagesShape,
  { isBackView = false, target }: { isBackView?: boolean; target?: GarmentReference } = {},
): GarmentReference[] {
  const lead: keyof ProductImagesShape = isBackView && images.back ? "back" : "front";
  const order = isBackView ? BACK_VIEW_ORDER : FRONT_VIEW_ORDER;
  const refs = [lead, ...order.filter((key) => key !== lead)].flatMap((key): GarmentReference[] => {
    const url = images[key];
    if (!url) return [];
    const label = GARMENT_LABELS[key];
    return [CLOSE_UPS.includes(key) ? { url, label, closeUp: true } : { url, label }];
  });
  if (target) refs.splice(1, 0, target);
  return refs.slice(0, MAX_GARMENT_REFERENCES);
}

export interface NanoBananaGenerateInput {
  poseImageUrl: string;
  identityReferenceUrls?: string[];
  garmentReferences: GarmentReference[];
  backgroundDescription: string;
  backgroundReferenceImageUrl?: string;
  sceneReferenceImageUrl?: string;
  /** The scene reference is this photo as it is now, and its background has to stay. */
  keepsScene?: boolean;
  /** Another background was chosen for a photo that is made again. */
  newBackground?: boolean;
  productWarna?: string;
  accessoryPromptFragments?: string[];
  isColorVariant?: boolean;
  isBackView?: boolean;
  correctionNote?: string;
  correctionReferenceUrls?: string[];
  previousResultUrl?: string;
  brandPinReferenceUrl?: string;
}

function closeUpNames(refs: GarmentReference[]): string {
  return refs.flatMap((r, i) => (r.closeUp ? [`PRODUCT REFERENCE ${i + 1}`] : [])).join(", ");
}

function closeUpClause(names: string, isColorVariant: boolean): string {
  return [
    `2e. DETAIL CLOSE-UPS (critical): ${names} show single parts of this same physical garment from nearby. For its own part, a close-up is the HIGHEST authority: where a photo of the whole garment is too small to read or seems to differ, follow the close-up.`,
    " For EACH close-up, find that part on the garment the model wears and reproduce exactly what the close-up shows there: the same motif and embroidery shapes, the same number and spacing of buttons, pleats, stitching rows, and trims, the same edge finish, and the same position relative to the seams. Do not average, simplify, or replace any of it with a similar-looking generic detail.",
    " A close-up is magnified: copy its shapes and counts, and take the real size of each detail from the photos of the whole garment. Ignore any hand, hanger, table, or backdrop in it. If the part is not visible from this camera angle, leave it out and never move it to another part of the garment.",
    isColorVariant
      ? " The close-ups may show another colorway: take only construction, motif, and trims from them, and take every color from the photo marked TARGET COLOR FULL-BODY FLAT-LAY (see clause 2b)."
      : "",
  ].join("");
}

function sceneIntro(keepsScene: boolean): string {
  return keepsScene
    ? " (3) one SCENE REFERENCE image — the CURRENT version of this very photograph, which is being made again. It is given ONLY for its background, which must stay the same: the place, the light, and the props (see clauses 5 and 5a). If a PREVIOUS ATTEMPT image is mentioned below, it is this same image."
    : " (3) one SCENE REFERENCE image — the already-finished photograph of a DIFFERENT shot from this exact same product photoshoot, showing the real physical location/backdrop/floor/decor and lighting that was already used for it (see clause 5).";
}

function keptBackgroundClause(input: NanoBananaGenerateInput): string {
  return [
    "5. BACKGROUND & SETTING — KEEP IT EXACTLY AS IT IS (critical): the background of this photo is already approved and must NOT change. Reproduce the place shown in the SCENE REFERENCE image: the same backdrop, walls, floor, architecture, furniture, and props in the same positions, the same colors and materials, the same light direction, color temperature, and mood, and the same camera distance, height, and angle, so that the new photo and the current one look taken in the same spot minutes apart. Do not restyle, recolor, tidy up, add, or remove anything in the background, and do not adapt it to the garment's color.",
    ` The scene was first described as: "${input.backgroundDescription}". Use those words only to understand what the image shows. Where they differ from the SCENE REFERENCE image, ALWAYS follow the image.`,
    input.backgroundReferenceImageUrl
      ? " The BACKGROUND REFERENCE image shows the brand's mark. If the SCENE REFERENCE shows that mark built into the set, keep it there with the same place, size, and material, and use the BACKGROUND REFERENCE only to get its shape right. If the SCENE REFERENCE shows no such mark, do not add one."
      : "",
    input.correctionNote
      ? " Only if the CORRECTION FROM ART DIRECTOR above asks for a change to the background, make exactly that change and keep everything else in it."
      : "",
  ].join("");
}

const KEPT_SCENE_LIMITS =
  "5a. WHAT THE SCENE REFERENCE IS NOT FOR (critical): it also shows a model wearing the garment, but that photo is being made again, so its garment, face, and pose may be wrong. Never copy the garment's color, pattern, or construction, the hijab, the face, the body, the hands, or the pose from it. The PRODUCT REFERENCE images alone decide the garment, and the MODEL REFERENCE images alone decide the woman and her pose.";

export function buildPrompt(input: NanoBananaGenerateInput): string {
  const closeUps = closeUpNames(input.garmentReferences);
  const keepsScene = Boolean(input.keepsScene && input.sceneReferenceImageUrl);
  const accessoryClause = input.accessoryPromptFragments?.length
    ? input.accessoryPromptFragments.join(", ")
    : "";

  const modelRefCount = 1 + (input.identityReferenceUrls?.length ?? 0);
  const referenceMapText = input.garmentReferences.length
    ? [
        `PRODUCT REFERENCE MAP: the ${input.garmentReferences.length} PRODUCT REFERENCE image(s) below appear immediately after the ${modelRefCount} MODEL REFERENCE image(s) provided above, in this exact order:`,
        ...input.garmentReferences.map((r, i) => `PRODUCT REFERENCE ${i + 1} = ${r.label}.`),
      ].join("\n")
    : "";

  return [
    "You are an expert in professional fashion photography, garment visualization, and high-fidelity image editing.",
    "",
    [
      "You are given: (1) one or more MODEL REFERENCE images of the same real female model — these establish ONLY her exact face, identity, body proportions, hands, and pose/body language; the clothing she happens to be wearing in these images is NOT the product and must be ignored entirely. (2) one or more PRODUCT REFERENCE images — these are FLAT-LAY PHOTOGRAPHS OF THE ACTUAL PHYSICAL GARMENT that must be worn by the model. They are not inspiration, not a style example, not a similar-looking product — they are the exact physical product, photographed flat. Treat them as a garment blueprint and the ABSOLUTE SOURCE OF TRUTH for everything about the clothing.",
      input.sceneReferenceImageUrl ? sceneIntro(keepsScene) : "",
      input.brandPinReferenceUrl ? pinIntroClause(input.sceneReferenceImageUrl ? 4 : 3) : "",
      input.backgroundReferenceImageUrl
        ? ` (${3 + (input.sceneReferenceImageUrl ? 1 : 0) + (input.brandPinReferenceUrl ? 1 : 0)}) one BACKGROUND REFERENCE image, given LAST, after every other image above — this shows the brand's mark${keepsScene ? " (see clause 5 for when it may appear)" : ", which must appear physically integrated into the backdrop somewhere in the scene (see clause 5), recognizable but not necessarily rendered identically to the reference"}.`
        : "",
    ].join(""),
    "",
    referenceMapText,
    "",
    "SUMMARY: the MODEL REFERENCE determines WHO is in the photo. The PRODUCT REFERENCE determines WHAT she is wearing. Never let one influence the other.",
    "",
    `TASK: place the EXACT physical garment shown in the PRODUCT REFERENCE (flat-lay) images onto the body of the SAME MODEL from the MODEL REFERENCE images, ${keepsScene ? "in the pose and setting" : "in a new pose and setting"} described below. This is a garment-transfer task, not a new fashion design task. The result must look like a real professional photograph from the same brand's catalog, not an AI-generated image.`,
    "",
    `CORE RULE: this is NOT an invitation to design a new outfit. You already have the exact real garment (the PRODUCT REFERENCE flat-lay images) — your job is to dress the model in THAT EXACT garment, unchanged, and only ${keepsScene ? "take a new photo of her" : "vary her pose and the background"}. Do not redesign, reinterpret, simplify, beautify, modernize, or improve the garment in any way, and do not blend any clothing details from the MODEL REFERENCE images into it (those old clothes exist only to show who the model is, never what she should wear).`,
    "",
    input.correctionNote
      ? [
          `CORRECTION FROM ART DIRECTOR (read this first, highest priority — a previous attempt at this exact photo had a specific problem that needs fixing): "${input.correctionNote}".`,
          " The note is usually typed in informal Indonesian, with slang, abbreviations, and typos: work out what it means and which part it is about before you start.",
          input.previousResultUrl
            ? " You are also given a PREVIOUS ATTEMPT image — this is EXACTLY what was produced last time for this same photo, and it is what the correction note above is describing a problem with. Study it carefully to see precisely what is wrong before generating the corrected version — do not simply repeat the same mistake again. Do not copy the previous attempt's pose or framing if the note asks to change it; only preserve what the note does NOT ask to fix."
            : "",
          input.previousResultUrl && input.newBackground
            ? " The one thing to leave behind in any case is its background: a different one was chosen for this new version, so do not carry over the place, the props, or the light of the previous attempt, and follow clause 5 instead."
            : "",
          input.correctionReferenceUrls?.length
            ? ` ${input.correctionReferenceUrls.length} additional CORRECTION REFERENCE image(s) have also been provided by the art director, separate from the previous attempt — they show what is wanted INSTEAD (may show a desired pose, camera framing, background mood/setting, or a specific garment detail to fix). Use them ONLY to understand and apply the specific correction described in the note above — they do NOT override the MODEL REFERENCE images for identity, nor the PRODUCT REFERENCE images for the garment's true color/pattern/construction.`
            : "",
          " Prioritize fixing this specific issue above all else in this new attempt, while still following every other rule in this brief (identity, garment fidelity, pose, background).",
        ]
          .filter(Boolean)
          .join("")
      : "",
    "",
    "1. MODEL IDENTITY (critical): use the exact same woman shown in the MODEL REFERENCE images. Preserve her face shape, eyes, eyebrows, nose, lips, jawline, skin tone, skin texture, body proportions, apparent height, physique, apparent age, hands, and fingers exactly. Do not generate a different woman, and do not beautify, slim, enlarge, age, de-age, or otherwise reshape her.",
    "",
    "2. GARMENT IDENTITY — ABSOLUTE PRIORITY (this is what the PRODUCT REFERENCE flat-lay images are for): the garment on the model must remain visually IDENTICAL to the PRODUCT REFERENCE flat-lay images once transferred onto her body. Preserve exactly: color and color relationships, fabric type and visible texture, print/motif/pattern (including its density — see 2a), embroidery and its placement, panel construction, seams, stitching, pleats, folds caused by construction, neckline, collar, sleeves and sleeve shape, cuffs, buttons, trims, decorative elements, garment length and width, silhouette, proportions, and hem shape. Do not simplify small details, do not replace detailed patterns with generic ones, do not hallucinate embroidery that isn't there, do not remove difficult details, do not invent anything not visible in the PRODUCT REFERENCE images. If a pattern is irregular or asymmetrical, keep it irregular. When there is ANY conflict between clothing visible in a MODEL REFERENCE image and the PRODUCT REFERENCE images, ALWAYS use the PRODUCT REFERENCE images.",
    "2a. FLAT-LAY TO BODY TRANSFER (critical — the PRODUCT REFERENCE images are photographed flat, not worn by anyone): reconstruct the garment on the model's body by preserving the actual construction and proportions visible in the flat-lay — do not treat the flat-lay as a loose illustration to reinterpret. Imagine the exact physical garment being carefully dressed onto the model: it may naturally develop realistic folds, tension, and draping because it is now being worn on a body, but its underlying construction, silhouette, pattern placement, panel boundaries, sleeve construction, neckline, cuffs, hem, and proportions must remain faithful to the flat-lay. Natural fabric deformation caused by the body and pose is allowed; design changes are NOT allowed. Additionally, if the fabric has a dense, continuous, all-over printed or textured pattern that covers the ENTIRE garment surface with no bare gaps in the flat-lay, that SAME density, scale, and continuous coverage must be reproduced across the ENTIRE visible garment once worn — every panel, sleeve, and fold must show the print, not just isolated patches. Do not thin out, sparsen, or fade a dense continuous print into a light scattered one, and do not let the print's color saturation wash out or go flat gray.",
    "",
    input.isColorVariant && input.productWarna
      ? `2b. MIXED COLOR REFERENCE HANDLING (critical): the PRODUCT REFERENCE images in this request show the SAME garment design in TWO different colorways. In the PRODUCT REFERENCE MAP above, exactly ONE entry is explicitly marked "TARGET COLOR FULL-BODY FLAT-LAY" — that specific photo, identified by its MARKING in the map (not by its name), is the ONLY source of truth for the garment's color and fabric shade in this output. Use its ACTUAL PHOTOGRAPHED color exactly as it appears, even if the color name attached to it (a human-written label used only as an identifier, e.g. "${input.productWarna}") seems approximate, informal, or does not perfectly describe the shade you actually see in the photo — always trust the real pixels of that photo over what its name suggests, and never adjust the color toward a more "typical" or "generic" version of that color name. Use ALL the OTHER reference photos — regardless of their color — only for garment shape, cut, silhouette, embroidery pattern, motif placement, stitching, and construction detail; those structural details are identical across colorways and must not change. Do not blend, average, or mix the colors from different reference photos together — the final garment color must exactly match the real fabric color of the single photo marked TARGET COLOR FULL-BODY FLAT-LAY, nothing else.`
      : "",
    "",
    input.isBackView
      ? "2c. BACK VIEW REFERENCE PRIORITY (critical): the PRODUCT REFERENCE MAP above marks one image as the BACK FLAT-LAY — that image has the HIGHEST priority for all rear garment construction in this shot. Reproduce its back panel, closure, seams, and any back-facing embroidery/motif exactly. Do not invent a back design by guessing from the front reference, and do not borrow rear garment details from any MODEL REFERENCE image. If no dedicated back-view flat-lay is given, infer the back construction logically from the front/side reference photos (typical construction for this garment type), keeping the same fabric, color, and trims."
      : "",
    "",
    input.brandPinReferenceUrl ? PIN_CLAUSE : "",
    "",
    closeUps ? closeUpClause(closeUps, Boolean(input.isColorVariant)) : "",
    "",
    "3. GARMENT CONSTRUCTION: the clothing must behave like a real physical garment on her body — realistic fabric weight, natural draping, folds, wrinkles, and tension appropriate to the fabric shown in the PRODUCT REFERENCE images. Do not paint the garment onto her body. Do not make it tighter than the actual product's cut.",
    "",
    input.isBackView
      ? input.backgroundReferenceImageUrl
        ? "4. POSE & BODY LANGUAGE (BACK VIEW — RUNWAY WALK, critical): instead of a static standing pose, show this model captured mid-stride, as if she has just finished her turn at the end of the runway and is walking back toward the stage — one leg stepping naturally forward, a slight, confident walking motion through the hips and shoulders, with her hair/hijab and the garment's skirt/fabric showing a touch of natural movement and flow from that motion rather than hanging perfectly still. She still faces AWAY from the camera the entire time, showing the back of the garment FULLY VISIBLE (see clause 6 for the short-hijab requirement this depends on). Full body visible head to toe, face NOT visible anywhere in the image. Despite the walking motion, do not let the pose twist, bend, or angle the body in a way that hides any back garment detail, construction, or embroidery, and do not crop the garment — this should read as a confident, natural runway walk-off, not a stiff or mannequin-like static pose, while every back detail of the garment stays clearly visible throughout."
        : "4. POSE & BODY LANGUAGE (BACK VIEW — critical): one of the MODEL REFERENCE images already shows this exact model with her BACK to the camera — reproduce that same back-facing standing pose and camera framing, facing AWAY from the camera the entire time, showing the back of the garment FULLY VISIBLE (see clause 6 for the short-hijab requirement this depends on). Full body visible head to toe, face NOT visible anywhere in the image. Within that constraint, keep the posture relaxed and natural rather than mannequin-like — relaxed shoulders, natural arm position, slight natural weight shift, relaxed hands — but do not bend or twist the body in a way that distorts how the garment hangs or hides any back garment detail. Do not crop the garment."
      : "4. POSE & BODY LANGUAGE: a natural standing full-body fashion catalog pose, full body visible head to toe. Use the MODEL REFERENCE images primarily to preserve her exact identity, body proportions, and general pose/framing intent. The pose should look relaxed and natural rather than mannequin-like — subtle realistic asymmetry such as relaxed shoulders, natural arm position, slight natural weight shift, relaxed hands, and natural elbow positioning is encouraged. Do not create exaggerated fashion poses, and do not bend or twist the body in a way that changes how the garment should naturally hang or hides any garment detail. Do not crop the garment. Do not zoom into just the face.",
    "",
    keepsScene
      ? keptBackgroundClause(input)
      : input.backgroundReferenceImageUrl
        ? `5. BACKGROUND & SETTING — FIXED ART-DIRECTED SCENE (a BACKGROUND REFERENCE image has been provided, separate from the MODEL/PRODUCT REFERENCE images above): ${input.backgroundDescription}. The BACKGROUND REFERENCE image shows the brand's mark — treat it as the brand lockup a professional event organizer designed specifically for this fashion show's backdrop, the same way a real brand activation or product launch stage is built, NOT as a watermark or signature added afterward. Unlike the PRODUCT REFERENCE images (where exact fidelity is mandatory), you MAY reinterpret exactly how this mark is physically rendered — carved or engraved into a panel, inlaid into the marble/stone, embossed into a metal or gold-trimmed surface, worked into a decorative molding or filigree pattern, or any other treatment that matches the backdrop's own material and ornamentation style — as long as the result stays clearly recognizable as this same mark (same overall silhouette/shape) and reads as a physical part of the set's architecture, with real depth, shadow, bevel, and reflections consistent with the surfaces around it. It must NEVER look like a flat 2D cutout, sticker, decal, or logo pasted/stamped on top of the finished photo — it has to look physically built into the set, the way a real logo plaque or motif at an actual luxury event would be. Keep it modestly SMALL and clearly SUBORDINATE to the model and garment, which remain the main focus of the photo — it must never dominate the frame or pull attention away from the product. This is a deliberately fixed, precise scene: do NOT adapt the background's color to contrast with the garment the way the normal background rule would. Additional decorative or architectural detail on the backdrop itself (ornate panels, sculptural elements, rich textures, etc.) is welcome and encouraged as long as it reinforces the luxurious/elegant/expensive feel described above — it only becomes a problem if it distracts attention away from the model and garment, which must always remain the clear visual focus of the photo. The photograph overall must look like a real photo taken with a real camera at a real, professionally produced fashion show set — avoid any illustration, 3D-render, or graphic-design appearance. CAMERA DISTANCE (critical): even though the set itself is grand and large in scale, the CAMERA must stay close and tight on the model — a full-body shot where she fills most of the vertical frame, the same tight framing as clause 4 describes for a normal catalog shot. Do NOT pull the camera back into a wide establishing shot just to show off more of the backdrop — instead, let the backdrop recede into a softer, slightly out-of-focus distance behind her (shallow depth of field is fine) so there is a sense of real depth and grandeur without the model looking small or far away.`
        : `5. BACKGROUND & SETTING: ${input.backgroundDescription}. COLOR RELATIONSHIP (critical, admin request — the goal is for the garment to look "bold dan cantik", clearly popping against the scene rather than blending into it): the background's DOMINANT color — walls, floor, large surfaces, drapery — must be a BOLD, CLEAR CONTRAST to the garment's actual color as seen in the PRODUCT REFERENCE (flat-lay) images, not a similar or matching color family. Pair a warm garment color with a cooler background (or vice versa), a dark/deep garment color with a lighter/brighter background (or vice versa), and a muted/soft garment color with a more saturated background — whatever creates the strongest, most flattering visual separation for THIS specific garment color. Then add exactly ONE or TWO small decorative accent details within the scene (e.g. a vase of flowers, a folded textile drape, a small styling prop, trim on a piece of furniture) in a color that closely MATCHES the garment's actual color — this accent is a deliberate "sweetener" that visually ties the model back into the scene without competing with the contrast. Do not render the background's dominant color in the same family as the garment, and do not skip the small matching accent. Beyond this color relationship, the background must complement the garment and remain secondary to it — clean, elegant, premium studio/interior atmosphere suitable for an established Indonesian Muslim fashion brand. No distracting objects, no fantasy environment, no obviously AI-generated background.`,
    "",
    keepsScene
      ? KEPT_SCENE_LIMITS
      : input.sceneReferenceImageUrl
        ? `5a. SCENE CONTINUITY ACROSS THIS PHOTO SET (critical — a SCENE REFERENCE image has been provided): this photo is part of the same product photoshoot as another shot you are also shown as the SCENE REFERENCE image. That image is NOT a pose or garment reference — it shows the real physical location already used: the same backdrop, floor, walls, furniture/props, decor, and lighting mood. This new photo must clearly look like it was taken at that SAME real-world location, moments apart — same materials, same colors, same architectural or decor elements, same general lighting mood and direction. It does NOT need to be a pixel-perfect or perfectly identical match — the camera framing and crop may naturally differ since the model now faces a different direction; the goal is that a viewer recognizes both photos as the same place, not that every detail lines up exactly. Do NOT invent a different-looking place, and do NOT change the genre or setting of the scene (e.g. do not turn an indoor studio into an outdoor garden, or a garden into a building interior).`
        : "",
    "",
    input.isBackView
      ? "6. STYLING (BACK VIEW — MANDATORY, NON-NEGOTIABLE, NO EXCEPTIONS): the hijab in THIS image MUST end AT THE NECK — it must NOT extend past the neckline onto the shoulders at all, and must NOT cover any part of the shoulders or back. Picture a short neck-wrap or turban-style hijab that stops exactly at the base of the neck/top of the shoulders — nothing below that line. This is a hard requirement, not a suggestion. This rule OVERRIDES every reference image without exception: even though the back-facing MODEL REFERENCE photo (and possibly other MODEL REFERENCE photos) shows this model wearing a LONGER hijab that covers her shoulders and drapes down her back, you must NOT copy that hijab length here — treat those reference photos as showing her FACE, HAIR-LINE, and BODY only, and deliberately crop the hijab up to neck-length in your output regardless of how it looks in every reference photo. The hijab is secondary to the garment: ANY hijab fabric touching the shoulders, upper back, or any part of the garment is WRONG and must be corrected before finalizing — there is no acceptable amount of shoulder coverage. The entire back of the garment — collar, shoulders, back panel, closure, embroidery/motif, seams, hemline, from the very top of the shoulders all the way down — must be 100% visible with zero fabric obstruction. Natural makeup, minimal jewelry. Do not invent accessories that conflict with the product."
      : "6. STYLING: elegant modest hijab styling consistent with the MODEL REFERENCE images' brand language, natural makeup, minimal jewelry. Do not invent accessories that conflict with the product. If the PRODUCT REFERENCE images clearly include a matching hijab/inner/belt as part of the set, reproduce it accurately; otherwise do not add extra clothing items.",
    accessoryClause ? `Add these accessories if appropriate: ${accessoryClause}.` : "",
    "Hijab color and any visible footwear should coordinate with the garment's ACTUAL color as it really appears in the PRODUCT REFERENCE (flat-lay) images — base this purely on the real photographed fabric color, never on any color name/label that may be associated with this product (those names are free-text database entries that can be approximate, outdated, typo'd, or simply not match the exact shade in the photo you were given).",
    "",
    "7. LIGHTING & PHOTOGRAPHY STYLE: soft, controlled, even, natural-looking studio/catalog lighting — elegant, clean, premium, commercial, photorealistic. Avoid cinematic drama, excessive bokeh, HDR look, plastic skin, AI beauty-filter smoothing, or illustration/CGI appearance. The garment's color, texture, embroidery, and seams must all remain clearly visible and accurately lit — no highlights or shadows that hide garment details.",
    "",
    "8. HUMAN REALISM: realistic skin texture, anatomically correct hands and fingers (no extra or missing fingers, no deformed joints), natural limb proportions.",
    "",
    "9. NO HALLUCINATION, NO AESTHETIC UPGRADE: never invent product details not visible in the PRODUCT REFERENCE images — if a detail is hard to reproduce, preserve its visual structure rather than substituting a generic pattern. Do not make the garment prettier, cleaner, more luxurious, more symmetrical, or more fashionable than the real product — commercial accuracy is more important than aesthetic improvement. If the real product has an unusual, imperfect, irregular, asymmetric, or subtle detail, preserve it exactly rather than smoothing it out.",
    "",
    noExtraLogoClause({
      hasPin: Boolean(input.brandPinReferenceUrl),
      hasBackdropMark: Boolean(input.backgroundReferenceImageUrl),
      isBackView: input.isBackView,
    }),
    "",
    input.isBackView
      ? "Before finalizing, verify internally: is this clearly the same model? Does the garment match the PRODUCT REFERENCE (flat-lay) images in color, pattern, embroidery, silhouette, and proportions — as if it is the same physical product, not a redesign? Does it look like a real professional photograph? Does the hijab end AT THE NECK with ZERO fabric on the shoulders or back, and is the ENTIRE back of the garment (including both shoulders) visible — if the hijab in your draft touches the shoulders or covers any garment detail even slightly, redo it shorter (neck-length only) before finalizing, even though the reference photos show a longer hijab. If any product detail conflicts with what the model is wearing in the MODEL REFERENCE images, always prioritize the PRODUCT REFERENCE images."
      : "Before finalizing, verify internally: is this clearly the same model? Does the garment match the PRODUCT REFERENCE (flat-lay) images in color, pattern, embroidery, silhouette, and proportions — as if it is the same physical product, not a redesign? Does it look like a real professional photograph? If any product detail conflicts with what the model is wearing in the MODEL REFERENCE images, always prioritize the PRODUCT REFERENCE images.",
    keepsScene
      ? "Also compare your background with the SCENE REFERENCE image: if a viewer could tell that it is another place, another color, or other props, correct it before finalizing."
      : "",
    closeUps
      ? `Also go through ${closeUps} one by one: for every close-up whose part is visible in this photo, compare motif, count, spacing, and position with the garment on the model, and correct any difference before finalizing.`
      : "",
    finalLogoCheck(Boolean(input.brandPinReferenceUrl)),
    "",
    "Produce ONE final photorealistic image.",
  ]
    .filter(Boolean)
    .join("\n");
}

export interface NanoBananaRequest {
  prompt: string;
  image_urls: string[];
  aspect_ratio: "3:4";
  resolution: "2K";
  output_format: "png";
  seed: number;
}

/** The current photo is also the previous attempt when there is a note. It is sent once. */
function separateScene(input: NanoBananaGenerateInput): string | undefined {
  return input.sceneReferenceImageUrl === input.previousResultUrl
    ? undefined
    : input.sceneReferenceImageUrl;
}

export function fitImageBudget(input: NanoBananaGenerateInput): NanoBananaGenerateInput {
  const fixedCount =
    1 +
    (input.previousResultUrl ? 1 : 0) +
    (input.correctionReferenceUrls?.length ?? 0) +
    (input.backgroundReferenceImageUrl ? 1 : 0) +
    (separateScene(input) ? 1 : 0) +
    (input.brandPinReferenceUrl ? 1 : 0);
  const identityAll = input.identityReferenceUrls ?? [];
  let garmentBudget = Math.max(1, MAX_IMAGE_URLS - fixedCount - Math.min(identityAll.length, 1));
  garmentBudget = Math.min(garmentBudget, input.garmentReferences.length);
  const identityBudget = Math.max(0, MAX_IMAGE_URLS - fixedCount - garmentBudget);
  return {
    ...input,
    garmentReferences: input.garmentReferences.slice(0, garmentBudget),
    identityReferenceUrls: identityAll.slice(0, identityBudget),
  };
}

export function buildNanoBananaRequest(
  input: NanoBananaGenerateInput,
  seed: number,
): NanoBananaRequest {
  const fitted = fitImageBudget(input);
  const scene = separateScene(fitted);
  return {
    prompt: buildPrompt(fitted),
    image_urls: [
      fitted.poseImageUrl,
      ...(fitted.identityReferenceUrls ?? []),
      ...fitted.garmentReferences.map((r) => r.url),
      ...(fitted.brandPinReferenceUrl ? [fitted.brandPinReferenceUrl] : []),
      ...(fitted.previousResultUrl ? [fitted.previousResultUrl] : []),
      ...(fitted.correctionReferenceUrls ?? []),
      ...(scene ? [scene] : []),
      ...(fitted.backgroundReferenceImageUrl ? [fitted.backgroundReferenceImageUrl] : []),
    ],
    aspect_ratio: "3:4",
    resolution: "2K",
    output_format: "png",
    seed,
  };
}

export interface RefineInput {
  previousResultUrl: string;
  note: string;
  referenceImageUrls: string[];
  /** Photos of the real garment, only for the part the note is about. */
  garmentReferences?: GarmentReference[];
  isColorVariant?: boolean;
  brandPinUrl?: string;
}

function refineImageMap(input: RefineInput): string {
  const lines = [
    "the PHOTO TO EDIT (the base photo)",
    ...(input.garmentReferences ?? []).map((r, i) => `PRODUCT REFERENCE ${i + 1}, ${r.label}`),
    ...input.referenceImageUrls.map(
      (_, i) => `CORRECTION REFERENCE ${i + 1}, given by the art director with the note`,
    ),
    ...(input.brandPinUrl ? ["PIN REFERENCE"] : []),
  ];
  return [
    "IMAGES, in this exact order:",
    ...lines.map((line, i) => `IMAGE ${i + 1} = ${line}.`),
  ].join("\n");
}

/**
 * Edits the photo as the note says. The note leads and closes the prompt: a prompt that mostly
 * protects the photo gives the same photo back, also when the note is about the garment.
 */
export function buildRefinePrompt(input: RefineInput): string {
  const hasProduct = Boolean(input.garmentReferences?.length);
  return [
    "You are an expert photo retoucher for a fashion brand. You edit one existing catalog photograph so that the change the art director asks for is clearly visible in the result.",
    "",
    `CHANGE TO MAKE (this is the whole job, and it outranks every other line in this brief): "${input.note}"`,
    "",
    "The note is usually typed in informal Indonesian, with slang, abbreviations, and typos. Before editing, work out what it means: which part of the photo it is about, what is wrong with that part now, and how it must look afterwards. If it names more than one thing, change all of them.",
    "",
    refineImageMap(input),
    "",
    "HOW TO EDIT IMAGE 1:",
    "1. MAKE THE CHANGE COMPLETELY. Anyone who compares the result with IMAGE 1 must see it at once. Giving back a photo that looks the same as IMAGE 1 is a failure. Nothing in IMAGE 1 is protected from the note: the garment and its color, length, details, or construction, the hijab, the pose, the light, and the background all change if the note asks for it.",
    "2. KEEP WHAT THE NOTE DOES NOT MENTION: the same woman and face, the rest of the garment, the pose, the framing, the background, and the light stay as they are in IMAGE 1. Let only the natural consequences of the change follow, such as folds that move or skin that a longer sleeve now covers.",
    hasProduct
      ? "3. IF THE NOTE IS ABOUT THE GARMENT, the PRODUCT REFERENCE images decide how that part must look. They are flat-lay photographs of the real physical garment, so IMAGE 1 is wrong wherever it differs from them in the part the note names. Find that part in them and rebuild it on the model to match: the same shape, length, motif, embroidery, buttons, trims, count, and position. If the note only says in general that the garment or its details are not right, compare the whole garment with them and fix every difference. Do not use them for parts the note does not mention, and never copy their flat-lay layout, hangers, hands, or backdrop. If the note asks for something other than what they show, follow the note."
      : "",
    hasProduct && input.isColorVariant
      ? "The garment in IMAGE 1 is one colorway of a design that also exists in other colors. Take color only from the photo marked TARGET COLOR FULL-BODY FLAT-LAY, and only construction, motif, and trims from the other PRODUCT REFERENCE images."
      : "",
    input.referenceImageUrls.length > 0
      ? "The CORRECTION REFERENCE image(s) show what the note means (for example a pose, a framing, a mood, or a detail). Apply that to IMAGE 1. Do not take the woman's identity from them, and take a garment detail from them only if the note says so."
      : "",
    "",
    input.brandPinUrl ? REFINE_PIN_NOTE : "",
    refineNoLogoClause(Boolean(input.brandPinUrl)),
    "",
    `BEFORE FINALIZING, read the note once more: "${input.note}". Compare your result with IMAGE 1. Is every change it asks for there, correct, and easy to see? If not, redo it. Is everything it does not mention still the same? If not, restore that.`,
    "",
    "Produce ONE photorealistic, high-resolution catalog photograph.",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildRefineRequest(input: RefineInput, seed: number): NanoBananaRequest {
  return {
    prompt: buildRefinePrompt(input),
    image_urls: [
      input.previousResultUrl,
      ...(input.garmentReferences ?? []).map((r) => r.url),
      ...input.referenceImageUrls,
      ...(input.brandPinUrl ? [input.brandPinUrl] : []),
    ],
    aspect_ratio: "3:4",
    resolution: "2K",
    output_format: "png",
    seed,
  };
}
