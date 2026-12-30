import { el, type VNode } from "./vdom.ts";

export const LINEUP_STYLES = ["hanger", "fanned", "folded", "flatlay", "vertical"] as const;
export type LineupStyle = (typeof LINEUP_STYLES)[number];
export const LINEUP_ENDPOINT = "fal-ai/nano-banana-pro/edit";
export const LINEUP_COST_USD = 0.15;
export const MIN_LINEUP_COLORS = 2;
export const MAX_LINEUP_COLORS = 7;
export const LINEUP_WIDTH = 1080;
export const LINEUP_CAPTION_HEIGHT = 130;
const BACKDROP = "#F7F2E9";
const INK = "#1F2A1C";
const MUTED = "#8A8272";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface LineupColor {
  warna: string;
  image: string;
}

export interface LineupStartRequest {
  setId: string;
  colors: LineupColor[];
  style: LineupStyle;
  styleNote?: string;
}

export interface LineupFinishRequest {
  setId: string;
  requestId: string;
  style: LineupStyle;
}

function isUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function parseSetId(value: unknown): string {
  if (typeof value !== "string" || !UUID.test(value)) throw new Error("Set foto tidak ditemukan.");
  return value;
}

function parseStyle(value: unknown): LineupStyle {
  const style = value ?? "hanger";
  if (!LINEUP_STYLES.includes(style as LineupStyle))
    throw new Error("Gaya Seri Warna tidak dikenal.");
  return style as LineupStyle;
}

export function parseLineupStartRequest(raw: unknown): LineupStartRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const setId = parseSetId(body.setId);
  const list = Array.isArray(body.colors) ? body.colors : [];
  const colors = list.map((c) => {
    const item = (c ?? {}) as Record<string, unknown>;
    const warna = typeof item.warna === "string" ? item.warna.trim().toUpperCase() : "";
    if (!warna) throw new Error("Nama warna wajib diisi.");
    if (warna.length > 40) throw new Error("Nama warna maksimal 40 huruf.");
    if (!isUrl(item.image)) throw new Error(`Foto warna ${warna} belum diupload.`);
    return { warna, image: item.image };
  });
  if (new Set(colors.map((c) => c.warna)).size !== colors.length) {
    throw new Error("Ada nama warna yang dobel.");
  }
  if (colors.length < MIN_LINEUP_COLORS || colors.length > MAX_LINEUP_COLORS) {
    throw new Error(`Seri Warna butuh ${MIN_LINEUP_COLORS} sampai ${MAX_LINEUP_COLORS} warna.`);
  }
  const note = typeof body.styleNote === "string" ? body.styleNote.trim() : "";
  if (note.length > 300) throw new Error("Catatan gaya maksimal 300 huruf.");
  return { setId, colors, style: parseStyle(body.style), styleNote: note || undefined };
}

export function parseLineupFinishRequest(raw: unknown): LineupFinishRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const requestId = typeof body.requestId === "string" ? body.requestId.trim() : "";
  if (!requestId || requestId.length > 100) throw new Error("Permintaan Seri Warna tidak dikenal.");
  return { setId: parseSetId(body.setId), requestId, style: parseStyle(body.style) };
}

function styleClause(style: LineupStyle, count: number): string {
  const clauses: Record<LineupStyle, string> = {
    hanger: `Arrange all ${count} garments hanging neatly side by side on a single horizontal rail, evenly spaced, each on a matching wooden or matte black hanger. Every garment must be fully visible from a consistent front-facing angle (collar/neckline down to hem), hanging naturally with realistic fabric weight and drape — no garment overlapping or obscuring another.`,
    fanned: `Arrange all ${count} garments standing upright in a gentle overlapping/cascading fan formation from left to right (each slightly behind and offset from the previous one, like a fanned deck), so every garment's front is still fully visible — collar, buttons, sleeve, and hem — even where they overlap. Realistic soft fabric folds and natural standing silhouette for each, as if each were worn by an invisible mannequin.`,
    folded: `Fold each of the ${count} garments neatly into a compact rectangular stack (as if freshly folded for a boutique display) and arrange all ${count} stacks in a single neat row, evenly spaced with a small gap between each. Photograph from a gentle top-down/three-quarter angle so the top surface AND the folded front edge of every stack are both clearly visible — this must legibly show each garment's fabric print, texture, and color across its folded surface, not just a flat colored rectangle. Slight natural variation in fold height between stacks is fine for an effortless, hand-styled look, but keep every stack tidy and rectangular, not messy or crumpled.`,
    flatlay: `Lay each of the ${count} garments fully flat and fully extended (unfolded, not hanging, not standing) on a clean flat surface, arranged in a single neat horizontal row with even spacing between each garment and no overlap. Shoot from directly overhead (true top-down flat-lay angle) so each garment's complete silhouette — collar, both sleeves, and full hem — is visible in one unbroken outline, with soft natural fabric creases only, no styling folds.`,
    vertical: `Fold each of the ${count} garments neatly into a compact rectangular stack (as if freshly folded for a boutique display), then arrange all ${count} folded stacks in a single vertical column from top to bottom, each stack overlapping/shingled over the one directly below it — like a staggered stack of folded sweaters, or roofing shingles, seen from above — so a clear strip of every stack's top surface remains visible between its own leading edge and the stack above it. No stack may be fully hidden, and garments must NOT be arranged side by side.\n\nCAMERA ANGLE (critical): photograph from directly overhead, straight down (a true top-down bird's-eye angle, camera pointing straight at the pile) — NOT an angled, elevated, or three-quarter view. This top-down angle must still clearly show each stack's full top surface (fabric print, texture, color), not just a thin sliver.\n\nFRAMING (critical): fill the entire tall portrait frame edge-to-edge with the stacked column of garments — no empty background space showing at the top, bottom, or sides, and no garment or stack cropped/cut off by the frame edge. Size and space the stacks so the whole column fits efficiently within frame with nothing wasted and nothing missing.\n\nKeep every fold tidy and rectangular, not messy or crumpled. This is a TALL, PORTRAIT-oriented composition (taller than it is wide), not a wide horizontal row.`,
  };
  return clauses[style];
}

export function buildLineupPrompt(
  labels: string[],
  style: LineupStyle,
  styleNote?: string,
): string {
  const count = labels.length;
  const referenceMap = labels.map((label, i) => `COLOR REFERENCE ${i + 1} = "${label}"`).join("\n");
  return [
    "You are an expert in premium fashion e-commerce and catalog product photography, specifically 'colorway lineup' shots that present the SAME garment design in multiple color options within a single elegant image, with no model present.",
    "",
    `You are given ${count} REFERENCE images. Each one is a photograph of the ACTUAL PHYSICAL GARMENT in one specific colorway — not inspiration, not a similar product, but the exact real product. Treat each reference photo as a blueprint and absolute source of truth for that specific garment's construction, print, and color.`,
    "",
    `PRODUCT REFERENCE MAP (in the exact order the reference images are provided):\n${referenceMap}`,
    "",
    `TASK: create ONE new photorealistic, premium product photograph that displays ALL ${count} colorways of this garment TOGETHER in one elegant, editorial-quality scene, so a customer can compare every color option at a glance. This is a STYLING/COMPOSITING task, not a redesign task — you already have the exact real garments, your job is to present them beautifully together.`,
    "",
    "CORE RULE (critical, highest priority): every garment's design — silhouette, cut, construction, print/pattern, embroidery, buttons, pleats, trims, proportions, and length — must be reproduced EXACTLY as shown in its own reference photo. Only the ARRANGEMENT, presentation, lighting, and background of the scene may change. Do not redesign, simplify, modernize, or beautify any garment. Do not swap or blend details between colorways. Since this is the same product design across all colors, the construction/silhouette must look IDENTICAL across every garment in the lineup — only the fabric color/print differs, exactly matching each garment's own reference photo. THE PRODUCT ITSELF MUST NOT CHANGE IN ANY WAY — you are photographing the same real garments in a nicer setting, not creating new ones.",
    "",
    `STYLING & ARRANGEMENT: ${styleClause(style, count)}`,
    "",
    "BACKGROUND & MOOD: a soft, warm, neutral premium studio backdrop — a gentle gradient of cream, warm grey, or softly lit plain wall (avoid a harsh flat pure-white look). You may include ONE small tasteful styling prop (e.g. a small potted plant, a folded textile, a simple wooden stool or side table) placed unobtrusively to one side — it must never overlap or obscure any garment. Soft, even, flattering directional studio lighting with a gentle natural shadow beneath each garment. The background/lighting/props must never be warmer, cooler, or more saturated in a way that shifts how any garment's color reads — the studio setting supports the garments, it must never tint them. The overall mood should feel more refined, elegant, and premium than a typical flat product photo — think high-end fashion e-commerce hero imagery.",
    "",
    "COLOR ACCURACY (critical, equal priority to CORE RULE above): each garment's fabric color/print in the output MUST match its own reference photo EXACTLY — same hue, same saturation, same depth/darkness, same pattern colorway. This is the single most important quality check for this image: a customer will be choosing between colors based on this photo, so if a color is even slightly off (too light, too dark, too warm, too cool, desaturated, or shifted toward a neighboring color) the photo has failed its purpose. Do not let studio lighting warm/cool-tint any garment away from its true reference color. Do not average, blend, or make colors look more similar to each other than they actually are — if two colorways are genuinely close (e.g. two shades of brown), preserve that same subtle distinction faithfully rather than pushing them apart OR collapsing them together. No color cast or tint bleeding from the background onto any garment, no garment appearing washed out, over-saturated, or shifted in hue relative to its reference.",
    "",
    "NO TEXT: do not render any text, labels, price tags, logos, or watermarks anywhere in the image — text will be added separately afterward.",
    "",
    "NO HALLUCINATION: do not invent garment details not visible in the reference photos. If a reference photo shows a dense, continuous all-over print or texture, reproduce that same density and continuity across the entire visible garment — do not thin it out or simplify it into a sparser pattern.",
    "",
    styleNote ? `ADDITIONAL MOOD/STYLE NOTE from the art director: ${styleNote}.` : "",
    "",
    "Before finalizing, verify internally, in this order: (1) Is every garment's construction, silhouette, and every design detail IDENTICAL to its own reference photo — nothing added, removed, or altered? (2) Does every garment's color/print match its own reference photo EXACTLY, with no hue/saturation/brightness shift from lighting or background? (3) Does the scene look premium, elegant, and editorial rather than a plain flat product shot? Checks (1) and (2) are non-negotiable — the product must not change, and the colors must be exactly right.",
    "",
    "Produce ONE final photorealistic image.",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildLineupInput(request: LineupStartRequest, seed: number) {
  return {
    prompt: buildLineupPrompt(
      request.colors.map((c) => c.warna),
      request.style,
      request.styleNote,
    ),
    image_urls: request.colors.map((c) => c.image),
    aspect_ratio: request.style === "vertical" ? "3:4" : "1:1",
    resolution: "2K",
    output_format: "png",
    seed,
  };
}

export function lineupHeroHeight(style: LineupStyle): number {
  return style === "vertical" ? Math.round((LINEUP_WIDTH * 4) / 3) : LINEUP_WIDTH;
}

export function lineupHeight(style: LineupStyle): number {
  return lineupHeroHeight(style) + LINEUP_CAPTION_HEIGHT;
}

/** The strip under a colour lineup with the colour names and the code. */
export function buildCaptionBar(input: { productKode: string; labels: string[] }): VNode {
  return el(
    "div",
    {
      style: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: LINEUP_WIDTH,
        height: LINEUP_CAPTION_HEIGHT,
        backgroundColor: BACKDROP,
      },
    },
    el(
      "span",
      {
        style: {
          display: "flex",
          fontFamily: "Poppins",
          fontWeight: 600,
          fontSize: 22,
          letterSpacing: 1,
          color: INK,
        },
      },
      input.labels.join("   ·   "),
    ),
    el(
      "span",
      {
        style: {
          display: "flex",
          marginTop: 8,
          fontFamily: "Poppins",
          fontWeight: 400,
          fontSize: 13,
          letterSpacing: 2,
          color: MUTED,
          textTransform: "uppercase",
        },
      },
      input.productKode,
    ),
  );
}

export function buildLineupCaption(input: {
  heroUrl: string;
  productKode: string;
  labels: string[];
  style: LineupStyle;
}): VNode {
  const heroHeight = lineupHeroHeight(input.style);
  return el(
    "div",
    {
      style: {
        width: LINEUP_WIDTH,
        height: lineupHeight(input.style),
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        fontFamily: "Poppins",
        backgroundColor: BACKDROP,
      },
    },
    el(
      "div",
      { style: { display: "flex", width: LINEUP_WIDTH, height: heroHeight, overflow: "hidden" } },
      el("img", {
        src: input.heroUrl,
        width: LINEUP_WIDTH,
        height: heroHeight,
        style: { width: LINEUP_WIDTH, height: heroHeight, objectFit: "cover" },
      }),
    ),
    buildCaptionBar(input),
  );
}

export interface LineupRow {
  id: string;
  status: string;
  output_image_url: string | null;
  variant_product_images: unknown;
}

export function finishedLineup(row: LineupRow | null, requestId: string): LineupRow | null {
  if (!row || row.status !== "completed" || !row.output_image_url) return null;
  const meta = (row.variant_product_images ?? {}) as Record<string, unknown>;
  return meta.requestId === requestId ? row : null;
}

export function orderedLabels(refs: unknown, order: unknown): string[] {
  const names = (Array.isArray(refs) ? refs : [])
    .map((r) => ((r ?? {}) as Record<string, unknown>).warna)
    .filter((w): w is string => typeof w === "string" && w.trim() !== "");
  const wanted = (Array.isArray(order) ? order : []).filter(
    (w): w is string => typeof w === "string" && names.includes(w),
  );
  return [...wanted, ...names.filter((w) => !wanted.includes(w))];
}
