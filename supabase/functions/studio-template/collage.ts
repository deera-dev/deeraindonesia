import { el, type VNode } from "./vdom.ts";

export const COLLAGE_WIDTH = 1080;
export const COLLAGE_HEIGHT = 1350;
export const SEAM_COLOR = "#2E412D";
export const COLLAGE_GAP = 6;
export const INFO_BAR_HEIGHT = 130;
export const TOP_BADGE_WIDTH = 340;
export const TOP_BADGE_HEIGHT = Math.round((TOP_BADGE_WIDTH * 97) / 242);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CollageSide = { generationId: string } | { imageUrl: string };

export interface CollageRequest {
  setId: string;
  left: CollageSide;
  right: CollageSide;
  kode?: string;
  size?: string;
  showInfo: boolean;
}

export interface CollageInput {
  leftUrl: string;
  rightUrl: string;
  kode?: string;
  size?: string;
  showInfo: boolean;
}

function requireUuid(value: unknown, message: string): string {
  if (typeof value !== "string" || !UUID.test(value)) throw new Error(message);
  return value;
}

function optionalText(value: unknown, max: number, label: string): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > max) throw new Error(`${label} maksimal ${max} huruf.`);
  return trimmed;
}

export function isCloudinaryImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.pathname.includes("/image/upload/")
    );
  } catch {
    return false;
  }
}

function parseSide(
  body: Record<string, unknown>,
  side: "left" | "right",
  message: string,
): CollageSide {
  const imageUrl = body[`${side}ImageUrl`];
  if (typeof imageUrl === "string" && imageUrl.trim()) {
    if (!isCloudinaryImageUrl(imageUrl.trim())) {
      throw new Error("Foto produk ini tidak bisa dipakai untuk kolase. Pilih foto lain.");
    }
    return { imageUrl: imageUrl.trim() };
  }
  return { generationId: requireUuid(body[`${side}GenerationId`], message) };
}

function sideKey(side: CollageSide): string {
  return "generationId" in side ? `gen:${side.generationId}` : `url:${side.imageUrl}`;
}

export function parseCollageRequest(raw: unknown): CollageRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const setId = requireUuid(body.setId, "Set foto tidak ditemukan.");
  const left = parseSide(body, "left", "Pilih foto kiri dulu.");
  const right = parseSide(body, "right", "Pilih foto kanan dulu.");
  if (sideKey(left) === sideKey(right)) {
    throw new Error("Pilih 2 foto yang berbeda untuk kolase.");
  }
  return {
    setId,
    left,
    right,
    kode: optionalText(body.kode, 30, "Kode"),
    size: optionalText(body.size, 40, "Keterangan ukuran"),
    showInfo: body.showInfo !== false,
  };
}

export function collageGenerationIds(request: Pick<CollageRequest, "left" | "right">): string[] {
  return [request.left, request.right].flatMap((side) =>
    "generationId" in side ? [side.generationId] : [],
  );
}

export function collageHeight(input: Pick<CollageInput, "kode" | "size" | "showInfo">): number {
  return COLLAGE_HEIGHT + (hasInfo(input) ? INFO_BAR_HEIGHT : 0);
}

function hasInfo(input: Pick<CollageInput, "kode" | "size" | "showInfo">): boolean {
  return input.showInfo && Boolean(input.kode || input.size);
}

function panel(src: string, width: number): VNode {
  return el(
    "div",
    {
      style: {
        display: "flex",
        overflow: "hidden",
        backgroundColor: "#FFFFFF",
        width,
        height: COLLAGE_HEIGHT,
      },
    },
    el("img", {
      src,
      width,
      height: COLLAGE_HEIGHT,
      style: {
        width,
        height: COLLAGE_HEIGHT,
        objectFit: "cover",
        objectPosition: "top center",
      },
    }),
  );
}

export function buildCollage(input: CollageInput, topBadgeDataUri: string): VNode {
  const panelWidth = (COLLAGE_WIDTH - COLLAGE_GAP) / 2;
  const showInfo = hasInfo(input);
  return el(
    "div",
    {
      style: {
        width: COLLAGE_WIDTH,
        height: collageHeight(input),
        display: "flex",
        flexDirection: "column",
        fontFamily: "Poppins",
        backgroundColor: SEAM_COLOR,
      },
    },
    el(
      "div",
      {
        style: {
          display: "flex",
          flexDirection: "row",
          alignItems: "flex-start",
          gap: COLLAGE_GAP,
          position: "relative",
        },
      },
      panel(input.leftUrl, panelWidth),
      panel(input.rightUrl, panelWidth),
      el("img", {
        src: topBadgeDataUri,
        width: TOP_BADGE_WIDTH,
        height: TOP_BADGE_HEIGHT,
        style: {
          position: "absolute",
          top: 0,
          left: COLLAGE_WIDTH / 2 - TOP_BADGE_WIDTH / 2,
          width: TOP_BADGE_WIDTH,
          height: TOP_BADGE_HEIGHT,
        },
      }),
    ),
    showInfo &&
      el(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: COLLAGE_WIDTH,
            height: INFO_BAR_HEIGHT,
            backgroundColor: SEAM_COLOR,
          },
        },
        input.size
          ? el(
              "span",
              {
                style: {
                  display: "flex",
                  fontFamily: "Poppins",
                  fontWeight: 600,
                  fontSize: 26,
                  letterSpacing: 3,
                  textTransform: "uppercase",
                  color: "#FFFFFF",
                },
              },
              input.size,
            )
          : null,
        input.kode
          ? el(
              "span",
              {
                style: {
                  display: "flex",
                  marginTop: input.size ? 6 : 0,
                  fontFamily: "Poppins",
                  fontWeight: 600,
                  fontSize: 38,
                  letterSpacing: 2,
                  color: "#FFFFFF",
                },
              },
              input.kode,
            )
          : null,
      ),
  );
}
