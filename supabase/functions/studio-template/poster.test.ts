import { describe, expect, it } from "vitest";
import { buildPoster, parsePosterRequest } from "./poster.ts";
import type { VNode } from "./vdom.ts";

function texts(node: VNode | string): string[] {
  if (typeof node === "string") return [node];
  const kids = node.props.children;
  if (kids === undefined) return [];
  return (Array.isArray(kids) ? kids : [kids]).flatMap(texts);
}

const valid = {
  photoUrl: "https://x/p.jpg",
  headline: [{ text: " Anggun di " }, { text: "Setiap Langkah", script: true }, { text: "" }],
};

describe("parsePosterRequest", () => {
  it("cleans the headline and fills defaults", () => {
    expect(parsePosterRequest(valid)).toEqual({
      photoUrl: "https://x/p.jpg",
      headline: [
        { text: "Anggun di", script: false },
        { text: "Setiap Langkah", script: true },
      ],
      subtitle: undefined,
      productCode: undefined,
      colors: [],
      bottomCaption: undefined,
    });
  });

  it("keeps up to 8 colours", () => {
    const colors = ["a", " ", "b", "c", "d", "e", "f", "g", "h", "i"];
    expect(parsePosterRequest({ ...valid, colors }).colors).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
      "f",
      "g",
      "h",
    ]);
  });

  it("rejects bad input with clear messages", () => {
    expect(() => parsePosterRequest({ headline: valid.headline })).toThrow("Pilih foto");
    expect(() => parsePosterRequest({ photoUrl: valid.photoUrl, headline: [] })).toThrow(
      "minimal 1 baris",
    );
    expect(() =>
      parsePosterRequest({
        photoUrl: valid.photoUrl,
        headline: [{ text: "a" }, { text: "b" }, { text: "c" }, { text: "d" }],
      }),
    ).toThrow("maksimal 3 baris");
    expect(() =>
      parsePosterRequest({ photoUrl: valid.photoUrl, headline: [{ text: "x".repeat(41) }] }),
    ).toThrow("Satu baris judul maksimal 40 huruf.");
  });
});

describe("buildPoster", () => {
  it("shows only the parts that were filled", () => {
    const minimal = parsePosterRequest(valid);
    expect(texts(buildPoster(minimal, "logo"))).toEqual(["Anggun di", "Setiap Langkah"]);

    const full = parsePosterRequest({
      ...valid,
      subtitle: "KOLEKSI LEBARAN",
      productCode: "D-07-OSK",
      colors: ["Hitam"],
      bottomCaption: "Bahan adem.",
    });
    expect(texts(buildPoster(full, "logo"))).toEqual([
      "Anggun di",
      "Setiap Langkah",
      "KOLEKSI LEBARAN",
      "Product Code: D-07-OSK",
      "COLOUR AVAILABLE",
      "Bahan adem.",
    ]);
  });
});
