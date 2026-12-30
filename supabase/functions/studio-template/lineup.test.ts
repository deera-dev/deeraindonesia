import { describe, expect, it } from "vitest";
import {
  buildLineupCaption,
  buildLineupInput,
  buildLineupPrompt,
  finishedLineup,
  lineupHeight,
  orderedLabels,
  parseLineupFinishRequest,
  parseLineupStartRequest,
} from "./lineup.ts";

const SET = "11111111-1111-4111-8111-111111111111";
const colors = [
  { warna: " hitam ", image: "https://img/hitam.jpg" },
  { warna: "Navy", image: "https://img/navy.jpg" },
];

describe("parseLineupStartRequest", () => {
  it("normalises colour names and defaults to the hanger style", () => {
    expect(parseLineupStartRequest({ setId: SET, colors, styleNote: "  " })).toEqual({
      setId: SET,
      colors: [
        { warna: "HITAM", image: "https://img/hitam.jpg" },
        { warna: "NAVY", image: "https://img/navy.jpg" },
      ],
      style: "hanger",
      styleNote: undefined,
    });
  });

  it("rejects bad input with a clear message", () => {
    expect(() => parseLineupStartRequest({ setId: "x", colors })).toThrow(
      "Set foto tidak ditemukan.",
    );
    expect(() => parseLineupStartRequest({ setId: SET, colors: colors.slice(0, 1) })).toThrow(
      "Seri Warna butuh 2 sampai 7 warna.",
    );
    expect(() =>
      parseLineupStartRequest({
        setId: SET,
        colors: [...colors, { warna: "HITAM", image: "https://img/x.jpg" }],
      }),
    ).toThrow("Ada nama warna yang dobel.");
    expect(() =>
      parseLineupStartRequest({ setId: SET, colors: [colors[0], { warna: "MERAH", image: "" }] }),
    ).toThrow("Foto warna MERAH belum diupload.");
    expect(() =>
      parseLineupStartRequest({
        setId: SET,
        colors: [colors[0], { warna: " ", image: "https://img/x.jpg" }],
      }),
    ).toThrow("Nama warna wajib diisi.");
    expect(() => parseLineupStartRequest({ setId: SET, colors, style: "zigzag" })).toThrow(
      "Gaya Seri Warna tidak dikenal.",
    );
    expect(() =>
      parseLineupStartRequest({ setId: SET, colors, styleNote: "a".repeat(301) }),
    ).toThrow("Catatan gaya maksimal 300 huruf.");
  });
});

describe("parseLineupFinishRequest", () => {
  it("needs a set and a request id", () => {
    expect(parseLineupFinishRequest({ setId: SET, requestId: " r1 ", style: "vertical" })).toEqual({
      setId: SET,
      requestId: "r1",
      style: "vertical",
    });
    expect(() => parseLineupFinishRequest({ setId: SET, requestId: "" })).toThrow(
      "Permintaan Seri Warna tidak dikenal.",
    );
  });
});

describe("buildLineupInput", () => {
  it("sends the colour photos in order with the style in the prompt", () => {
    const request = parseLineupStartRequest({
      setId: SET,
      colors,
      style: "fanned",
      styleNote: "warm",
    });
    const input = buildLineupInput(request, 9);
    expect(input.image_urls).toEqual(["https://img/hitam.jpg", "https://img/navy.jpg"]);
    expect(input.aspect_ratio).toBe("1:1");
    expect(input.seed).toBe(9);
    expect(input.prompt).toContain('COLOR REFERENCE 2 = "NAVY"');
    expect(input.prompt).toContain("fan formation");
    expect(input.prompt).toContain("ADDITIONAL MOOD/STYLE NOTE from the art director: warm.");
  });

  it("uses a portrait frame for the vertical style", () => {
    const request = parseLineupStartRequest({ setId: SET, colors, style: "vertical" });
    expect(buildLineupInput(request, 1).aspect_ratio).toBe("3:4");
    expect(buildLineupPrompt(["A", "B"], "hanger")).not.toContain("ADDITIONAL MOOD");
  });
});

describe("buildLineupCaption", () => {
  it("puts the colour names and code under the photo", () => {
    const node = buildLineupCaption({
      heroUrl: "https://img/hero.png",
      productKode: "D-01",
      labels: ["HITAM", "NAVY"],
      style: "hanger",
    });
    const text = JSON.stringify(node);
    expect(text).toContain("HITAM   ·   NAVY");
    expect(text).toContain("D-01");
    expect(text).toContain("https://img/hero.png");
    expect(node.props.style?.height).toBe(1080 + 130);
    expect(lineupHeight("vertical")).toBe(1440 + 130);
  });
});

describe("finishedLineup", () => {
  const row = {
    id: "g1",
    status: "completed",
    output_image_url: "https://img/l.png",
    variant_product_images: { requestId: "r1" },
  };
  it("only reuses a row finished by the same request", () => {
    expect(finishedLineup(row, "r1")).toBe(row);
    expect(finishedLineup(row, "r2")).toBeNull();
    expect(finishedLineup({ ...row, status: "processing" }, "r1")).toBeNull();
    expect(finishedLineup(null, "r1")).toBeNull();
  });
});

describe("orderedLabels", () => {
  it("follows the saved order and appends colours missing from it", () => {
    expect(
      orderedLabels(
        [{ warna: "A" }, { warna: "B" }, { warna: "C" }, { warna: "" }],
        ["C", "X", "A"],
      ),
    ).toEqual(["C", "A", "B"]);
    expect(orderedLabels(null, null)).toEqual([]);
  });
});
