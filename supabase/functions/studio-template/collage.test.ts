import { describe, expect, it } from "vitest";
import {
  buildCollage,
  COLLAGE_HEIGHT,
  collageGenerationIds,
  collageHeight,
  INFO_BAR_HEIGHT,
  parseCollageRequest,
  TOP_BADGE_HEIGHT,
} from "./collage.ts";
import type { VNode } from "./vdom.ts";

const SET = "11111111-1111-4111-8111-111111111111";
const LEFT = "22222222-2222-4222-8222-222222222222";
const RIGHT = "33333333-3333-4333-8333-333333333333";

function texts(node: VNode | string): string[] {
  if (typeof node === "string") return [node];
  const kids = node.props.children;
  if (kids === undefined) return [];
  return (Array.isArray(kids) ? kids : [kids]).flatMap(texts);
}

function images(node: VNode | string): string[] {
  if (typeof node === "string") return [];
  const own = node.type === "img" && node.props.src ? [node.props.src] : [];
  const kids = node.props.children;
  if (kids === undefined) return own;
  return [...own, ...(Array.isArray(kids) ? kids : [kids]).flatMap(images)];
}

describe("parseCollageRequest", () => {
  it("accepts two photos and trims the info", () => {
    expect(
      parseCollageRequest({
        setId: SET,
        leftGenerationId: LEFT,
        rightGenerationId: RIGHT,
        kode: " D-07-OSK ",
        size: "",
      }),
    ).toEqual({
      setId: SET,
      left: { generationId: LEFT },
      right: { generationId: RIGHT },
      kode: "D-07-OSK",
      size: undefined,
      showInfo: true,
    });
  });

  it("rejects bad input with clear messages", () => {
    expect(() => parseCollageRequest({})).toThrow("Set foto tidak ditemukan.");
    expect(() => parseCollageRequest({ setId: SET, rightGenerationId: RIGHT })).toThrow(
      "Pilih foto kiri dulu.",
    );
    expect(() =>
      parseCollageRequest({ setId: SET, leftGenerationId: LEFT, rightGenerationId: LEFT }),
    ).toThrow("2 foto yang berbeda");
    expect(() =>
      parseCollageRequest({
        setId: SET,
        leftGenerationId: LEFT,
        rightGenerationId: RIGHT,
        kode: "x".repeat(31),
      }),
    ).toThrow("Kode maksimal 30 huruf.");
  });

  it("accepts a product photo from Cloudinary on either side", () => {
    const photo = "https://res.cloudinary.com/demo/image/upload/v1/deera/a.jpg";
    const request = parseCollageRequest({
      setId: SET,
      leftImageUrl: ` ${photo} `,
      rightGenerationId: RIGHT,
    });
    expect(request.left).toEqual({ imageUrl: photo });
    expect(request.right).toEqual({ generationId: RIGHT });
    expect(collageGenerationIds(request)).toEqual([RIGHT]);
  });

  it("rejects product photos outside Cloudinary and the same photo twice", () => {
    expect(() =>
      parseCollageRequest({
        setId: SET,
        leftImageUrl: "https://evil.example/a.jpg",
        rightGenerationId: RIGHT,
      }),
    ).toThrow("tidak bisa dipakai untuk kolase");
    const photo = "https://res.cloudinary.com/demo/image/upload/v1/a.jpg";
    expect(() =>
      parseCollageRequest({ setId: SET, leftImageUrl: photo, rightImageUrl: photo }),
    ).toThrow("2 foto yang berbeda");
  });

  it("can turn the info bar off", () => {
    expect(
      parseCollageRequest({
        setId: SET,
        leftGenerationId: LEFT,
        rightGenerationId: RIGHT,
        showInfo: false,
      }).showInfo,
    ).toBe(false);
  });
});

describe("buildCollage", () => {
  const base = { leftUrl: "https://x/l.png", rightUrl: "https://x/r.png", showInfo: true };

  it("puts both photos and the badge on the canvas", () => {
    const tree = buildCollage(base, "data:badge");
    expect(images(tree)).toEqual(["https://x/l.png", "https://x/r.png", "data:badge"]);
    expect(TOP_BADGE_HEIGHT).toBe(136);
  });

  it("adds the info bar only when there is something to show", () => {
    expect(collageHeight(base)).toBe(COLLAGE_HEIGHT);
    expect(texts(buildCollage(base, "b"))).toEqual([]);

    const withInfo = { ...base, kode: "D-07-OSK", size: "Gamis" };
    expect(collageHeight(withInfo)).toBe(COLLAGE_HEIGHT + INFO_BAR_HEIGHT);
    expect(texts(buildCollage(withInfo, "b"))).toEqual(["Gamis", "D-07-OSK"]);

    const hidden = { ...withInfo, showInfo: false };
    expect(collageHeight(hidden)).toBe(COLLAGE_HEIGHT);
    expect(texts(buildCollage(hidden, "b"))).toEqual([]);
  });
});
