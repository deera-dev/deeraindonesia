import { warnaToHex } from "./colors.ts";
import { el, type VNode } from "./vdom.ts";

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1350;
export const MAX_HEADLINE_LINES = 3;
export const MAX_HEADLINE_LENGTH = 40;
export const MAX_POSTER_COLORS = 8;
const GOLD = "#C7AF6F";
const TEXT_SHADOW = "0 1px 3px rgba(0,0,0,0.85), 0 4px 16px rgba(0,0,0,0.6)";
const HEADLINE_SHADOW =
  "0 1px 3px rgba(0,0,0,0.9), 0 2px 12px rgba(0,0,0,0.75), 0 10px 32px rgba(0,0,0,0.55)";

export interface PosterHeadlineLine {
  text: string;
  script: boolean;
}

export interface PosterRequest {
  photoUrl: string;
  headline: PosterHeadlineLine[];
  subtitle?: string;
  productCode?: string;
  colors: string[];
  bottomCaption?: string;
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

function optionalText(value: unknown, max: number, label: string): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > max) throw new Error(`${label} maksimal ${max} huruf.`);
  return trimmed;
}

export function parsePosterRequest(raw: unknown): PosterRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  if (!isUrl(body.photoUrl)) throw new Error("Pilih foto untuk poster dulu.");

  const lines = Array.isArray(body.headline) ? body.headline : [];
  const headline = lines
    .map((line) => {
      const l = (line ?? {}) as Record<string, unknown>;
      return {
        text: optionalText(l.text, MAX_HEADLINE_LENGTH, "Satu baris judul") ?? "",
        script: l.script === true,
      };
    })
    .filter((l) => l.text);
  if (headline.length === 0) throw new Error("Tulis minimal 1 baris judul poster.");
  if (headline.length > MAX_HEADLINE_LINES) {
    throw new Error(`Judul poster maksimal ${MAX_HEADLINE_LINES} baris.`);
  }

  const colorsRaw = Array.isArray(body.colors) ? body.colors : [];
  const colors = colorsRaw
    .filter((c): c is string => typeof c === "string" && c.trim().length > 0)
    .map((c) => c.trim())
    .slice(0, MAX_POSTER_COLORS);

  return {
    photoUrl: body.photoUrl,
    headline,
    subtitle: optionalText(body.subtitle, 60, "Subjudul"),
    productCode: optionalText(body.productCode, 30, "Kode produk"),
    colors,
    bottomCaption: optionalText(body.bottomCaption, 200, "Teks bawah"),
  };
}

function overlay(background: string): VNode {
  return el("div", { style: { position: "absolute", inset: 0, display: "flex", background } });
}

function smallText(text: string, style: Record<string, string | number>): VNode {
  return el(
    "span",
    { style: { display: "flex", fontFamily: "Poppins", textShadow: TEXT_SHADOW, ...style } },
    text,
  );
}

export function buildPoster(input: PosterRequest, logoDataUri: string): VNode {
  const bottomOffset = input.bottomCaption ? 210 : 96;
  return el(
    "div",
    {
      style: {
        width: POSTER_WIDTH,
        height: POSTER_HEIGHT,
        display: "flex",
        position: "relative",
        fontFamily: "Poppins",
        backgroundColor: "#0f0c08",
      },
    },
    el("img", {
      src: input.photoUrl,
      width: POSTER_WIDTH,
      height: POSTER_HEIGHT,
      style: {
        position: "absolute",
        top: 0,
        left: 0,
        width: POSTER_WIDTH,
        height: POSTER_HEIGHT,
        objectFit: "cover",
      },
    }),
    overlay(
      "linear-gradient(to bottom, rgba(10,8,5,0.05) 0%, rgba(10,8,5,0) 30%, rgba(10,8,5,0.10) 50%, rgba(10,8,5,0.28) 68%, rgba(10,8,5,0.48) 84%, rgba(10,8,5,0.60) 100%)",
    ),
    overlay(
      "radial-gradient(120% 90% at 8% 100%, rgba(6,5,3,0.72) 0%, rgba(6,5,3,0.55) 28%, rgba(6,5,3,0.32) 48%, rgba(6,5,3,0.12) 68%, rgba(6,5,3,0) 85%)",
    ),
    el(
      "div",
      { style: { position: "absolute", top: 40, left: 48, display: "flex" } },
      el("img", { src: logoDataUri, width: 130, height: 183, style: { display: "flex" } }),
    ),
    el(
      "div",
      {
        style: {
          position: "absolute",
          left: 64,
          right: 64,
          bottom: bottomOffset,
          display: "flex",
          flexDirection: "column",
        },
      },
      el(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 2 } },
        ...input.headline.map((line) =>
          el(
            "span",
            {
              style: {
                display: "flex",
                fontFamily: line.script ? "AlexBrush" : "Fraunces",
                fontWeight: line.script ? 400 : 700,
                fontSize: line.script ? 104 : 60,
                lineHeight: line.script ? 1 : 1.1,
                color: line.script ? GOLD : "#FFFFFF",
                textShadow: HEADLINE_SHADOW,
              },
            },
            line.text,
          ),
        ),
      ),
      input.subtitle
        ? smallText(input.subtitle, {
            fontWeight: 600,
            fontSize: 23,
            letterSpacing: 2,
            color: GOLD,
            marginTop: 16,
          })
        : null,
      input.productCode
        ? smallText(`Product Code: ${input.productCode}`, {
            fontWeight: 400,
            fontSize: 19,
            color: "rgba(255,255,255,0.85)",
            marginTop: 10,
          })
        : null,
      input.colors.length
        ? el(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: 9, marginTop: 22 } },
            smallText("COLOUR AVAILABLE", {
              fontWeight: 600,
              fontSize: 14,
              letterSpacing: 3,
              color: "rgba(199,175,111,0.9)",
            }),
            el(
              "div",
              { style: { display: "flex", flexDirection: "row", gap: 10 } },
              ...input.colors.map((warna) =>
                el("div", {
                  style: {
                    display: "flex",
                    width: 26,
                    height: 26,
                    borderRadius: 999,
                    background: warnaToHex(warna),
                    border: "2px solid rgba(255,255,255,0.9)",
                  },
                }),
              ),
            ),
          )
        : null,
    ),
    input.bottomCaption
      ? el(
          "div",
          {
            style: {
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              display: "flex",
              padding: "28px 64px 36px",
              background: "linear-gradient(to top, rgba(8,6,4,0.94), rgba(8,6,4,0))",
            },
          },
          smallText(input.bottomCaption, {
            fontWeight: 400,
            fontSize: 19,
            lineHeight: 1.45,
            color: "rgba(255,255,255,0.92)",
          }),
        )
      : null,
  );
}
