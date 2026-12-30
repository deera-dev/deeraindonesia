import { describe, expect, it } from "vitest";
import {
  allowsManyPhotos,
  buildPosterRequest,
  calendarDates,
  captionForCopy,
  captionThemeFor,
  clipProgress,
  emptyPosterLines,
  estimateVideoCost,
  formatPostTime,
  formatRupiah,
  fromDatetimeLocalValue,
  groupKodesOf,
  groupPosts,
  headlineText,
  linesFromSuggestion,
  MAX_PHOTOS,
  newPostMissing,
  nextMonthValue,
  parseHashtags,
  photoOptionsForProduct,
  photosForContentType,
  planCalendar,
  posterColors,
  replacePhotoUrl,
  sanitizeSearch,
  scenesFromStoryboard,
  themeLabel,
  toDatetimeLocalValue,
  toggleGroupProduct,
  togglePhotoUrl,
  totalPages,
} from "./utils";

describe("content utils", () => {
  it("picks a caption theme the AI knows", () => {
    expect(captionThemeFor("tips_styling")).toBe("tips_styling");
    expect(captionThemeFor(null)).toBe("produk_highlight");
    expect(captionThemeFor("lainnya")).toBe("produk_highlight");
  });

  it("keeps only real hashtags", () => {
    expect(parseHashtags("#gamis  mukena #  #deera\n#baru")).toEqual(["#gamis", "#deera", "#baru"]);
  });

  it("joins caption and hashtags for copying", () => {
    expect(captionForCopy({ caption: "Halo", hashtags: ["#a", "#b"] })).toBe("Halo\n\n#a #b");
    expect(captionForCopy({ caption: "Halo", hashtags: [] })).toBe("Halo");
  });

  it("round-trips a local datetime value", () => {
    const local = "2026-12-20T09:30";
    const iso = fromDatetimeLocalValue(local);
    expect(toDatetimeLocalValue(iso)).toBe(local);
    expect(fromDatetimeLocalValue("")).toBeNull();
    expect(toDatetimeLocalValue(null)).toBe("");
  });

  it("labels themes and falls back to the raw value", () => {
    expect(themeLabel("promo")).toBe("Promo / CTA");
    expect(themeLabel("lain")).toBe("lain");
    expect(themeLabel(null)).toBeNull();
  });

  it("cleans search text and counts pages", () => {
    expect(sanitizeSearch(" D-0%1, ")).toBe("D-01");
    expect(totalPages(0)).toBe(1);
    expect(totalPages(101)).toBe(3);
  });

  it("lists unique photos of a product", () => {
    const product = {
      kode: "D-01",
      image: "a.jpg",
      detail: ["b.jpg", "a.jpg"],
      warna_images: { HITAM: { image: "c.jpg" }, MERAH: null, HIJAU: { image: null } },
    };
    expect(photoOptionsForProduct(product)).toEqual([
      { label: "Utama", url: "a.jpg" },
      { label: "Detail 1", url: "b.jpg" },
      { label: "Warna HITAM", url: "c.jpg" },
    ]);
    expect(
      photoOptionsForProduct({ ...product, image: null, detail: null, warna_images: null }),
    ).toEqual([]);
  });

  it("toggles photos by content type", () => {
    expect(togglePhotoUrl(["a"], "b", "feed_single")).toEqual(["b"]);
    expect(togglePhotoUrl(["a"], "a", "reel")).toEqual([]);
    expect(togglePhotoUrl(["a"], "b", "reel")).toEqual(["a", "b"]);
    expect(photosForContentType(["a", "b"], "reel")).toEqual(["a", "b"]);
    expect(togglePhotoUrl(["a"], "b", "carousel")).toEqual(["a", "b"]);
    expect(togglePhotoUrl(["a", "b"], "a", "carousel")).toEqual(["b"]);
    const full = Array.from({ length: MAX_PHOTOS }, (_, i) => String(i));
    expect(togglePhotoUrl(full, "x", "carousel")).toBe(full);
    expect(photosForContentType(["a", "b"], "feed_single")).toEqual(["a"]);
    expect(photosForContentType(["a", "b"], "carousel")).toEqual(["a", "b"]);
  });
});

describe("groupKodesOf", () => {
  it("names the other products of the picked group photos, each one once", () => {
    const groups = { "g1.jpg": ["D-02", "D-03"], "g2.jpg": ["D-03"], "g3.jpg": ["D-09"] };
    expect(groupKodesOf(["a.jpg", "g1.jpg", "g2.jpg"], groups)).toEqual(["D-02", "D-03"]);
    expect(groupKodesOf(["a.jpg"], groups)).toEqual([]);
  });
});

describe("poster helpers", () => {
  it("starts with 3 empty lines, the second in handwriting", () => {
    expect(emptyPosterLines().map((l) => l.script)).toEqual([false, true, false]);
  });

  it("lists product colours without the placeholder", () => {
    expect(
      posterColors({ warna_images: { HITAM: null, _: null, NAVY: { image: "n" } } } as never),
    ).toEqual(["HITAM", "NAVY"]);
    expect(posterColors({ warna_images: null } as never)).toEqual([]);
  });

  it("builds the request with only the filled parts", () => {
    expect(
      buildPosterRequest({
        photoUrl: "https://a",
        lines: [
          { text: " Anggun ", script: false },
          { text: "", script: true },
        ],
        subtitle: " ",
        productCode: null,
        colors: ["HITAM"],
        bottomCaption: "Adem",
      }),
    ).toEqual({
      photoUrl: "https://a",
      headline: [{ text: "Anggun", script: false }],
      subtitle: undefined,
      productCode: undefined,
      colors: ["HITAM"],
      bottomCaption: "Adem",
    });
  });
});

describe("toggleGroupProduct", () => {
  const p = (kode) => ({ kode });
  it("adds and removes extra products but never the main one", () => {
    expect(toggleGroupProduct([], p("B"), "A")).toEqual([p("B")]);
    expect(toggleGroupProduct([p("B")], p("B"), "A")).toEqual([]);
    expect(toggleGroupProduct([p("B")], p("A"), "A")).toEqual([p("B")]);
  });

  it("stops at 4 extra products", () => {
    const four = ["B", "C", "D", "E"].map(p);
    expect(toggleGroupProduct(four, p("F"), "A")).toBe(four);
  });
});

describe("replacePhotoUrl", () => {
  it("swaps the photo in place", () => {
    expect(replacePhotoUrl(["a", "b", "c"], "b", "x")).toEqual(["a", "x", "c"]);
  });

  it("drops the source when the new photo is already selected", () => {
    expect(replacePhotoUrl(["a", "x"], "a", "x")).toEqual(["x"]);
    expect(replacePhotoUrl(["x"], "x", "x")).toEqual(["x"]);
  });
});

describe("scenesFromStoryboard", () => {
  it("fills scenes in photo order and keeps photos without a scene", () => {
    expect(
      scenesFromStoryboard(["a", "b"], [{ label: "Satu", sceneIdea: "one" }], {
        b: { scene: "mine" },
        z: { scene: "old" },
      }),
    ).toEqual({ a: { label: "Satu", scene: "one" }, b: { scene: "mine" }, z: { scene: "old" } });
  });
});

describe("headlineText", () => {
  it("joins the filled lines with spaces", () => {
    expect(
      headlineText([
        { text: " Anggun ", script: false },
        { text: "", script: true },
        { text: "di Langkah", script: false },
      ]),
    ).toBe("Anggun di Langkah");
    expect(headlineText([{ text: " ", script: false }])).toBe("");
  });
});

describe("linesFromSuggestion", () => {
  it("fills 3 slots, leaving the rest empty", () => {
    expect(linesFromSuggestion([{ text: "A", script: true }])).toEqual([
      { text: "A", script: true },
      { text: "", script: false },
      { text: "", script: false },
    ]);
  });
});

describe("calendar helpers", () => {
  it("picks the weekdays for each posting rhythm", () => {
    expect(calendarDates("2027-02", 1)).toEqual([
      "2027-02-03T09:00:00+07:00",
      "2027-02-10T09:00:00+07:00",
      "2027-02-17T09:00:00+07:00",
      "2027-02-24T09:00:00+07:00",
    ]);
    expect(calendarDates("2027-02", 3)).toHaveLength(12);
    expect(calendarDates("2027-02", 5)).toHaveLength(20);
    expect(calendarDates("bukan", 3)).toEqual([]);
  });

  it("rotates products and themes", () => {
    const plan = planCalendar(
      ["d1", "d2", "d3"],
      [
        { kode: "A", image: "a" },
        { kode: "B", image: "b" },
      ],
    );
    expect(plan.map((p) => [p.productKode, p.theme])).toEqual([
      ["A", "brand_awareness"],
      ["B", "tips_styling"],
      ["A", "produk_highlight"],
    ]);
    expect(planCalendar(["d1"], [])).toEqual([]);
  });

  it("defaults to next month", () => {
    expect(nextMonthValue(new Date(2026, 11, 19))).toBe("2027-01");
  });
});

describe("video helpers", () => {
  it("allows several photos for carousel and reel", () => {
    expect(allowsManyPhotos("carousel")).toBe(true);
    expect(allowsManyPhotos("reel")).toBe(true);
    expect(allowsManyPhotos("feed_single")).toBe(false);
  });

  it("estimates the cost and counts finished clips", () => {
    expect(estimateVideoCost(3, 5)).toBe(30075);
    expect(formatRupiah(30075)).toBe("Rp 30.075");
    expect(clipProgress([{ status: "completed" }, { status: "processing" }])).toEqual({
      done: 1,
      total: 2,
    });
  });
});

describe("newPostMissing", () => {
  const draft = (over = {}) => ({
    hasProduct: true,
    photoCount: 1,
    contentType: "feed_single",
    hasVideo: false,
    ...over,
  });

  it("asks only for a product before one is chosen", () => {
    expect(newPostMissing(draft({ hasProduct: false, photoCount: 0 }) as never)).toEqual([
      "produk",
    ]);
    expect(newPostMissing(draft() as never)).toEqual([]);
  });

  it("asks for a photo, and a video for a reel", () => {
    expect(newPostMissing(draft({ photoCount: 0 }) as never)).toEqual(["foto"]);
    expect(newPostMissing(draft({ contentType: "reel" }) as never)).toEqual(["video Reel"]);
    expect(newPostMissing(draft({ contentType: "reel", hasVideo: true }) as never)).toEqual([]);
  });
});

describe("groupPosts", () => {
  const now = new Date(2027, 0, 4, 12);
  const at = (day: number, hour = 9) => new Date(2027, 0, day, hour).toISOString();
  const post = (id: string, over: Record<string, unknown> = {}) =>
    ({ id, status: "scheduled", scheduled_at: null, published_at: null, ...over }) as never;
  const ids = (posts: unknown[]) =>
    groupPosts(posts as never, now).map((g) => [g.key, g.posts.map((p) => p.id)]);

  it("puts today first, then what was missed, and sorts by time", () => {
    expect(
      ids([
        post("draft", { status: "draft" }),
        post("next2", { scheduled_at: at(9) }),
        post("next1", { scheduled_at: at(5) }),
        post("done1", { status: "published", published_at: at(1) }),
        post("done2", { status: "published", published_at: at(2) }),
        post("failed", { status: "failed", scheduled_at: at(4) }),
        post("evening", { scheduled_at: at(4, 19) }),
        post("morning", { scheduled_at: at(4, 8) }),
        post("missed", { scheduled_at: at(3) }),
        post("no-date"),
      ]),
    ).toEqual([
      ["today", ["morning", "evening"]],
      ["late", ["missed"]],
      ["failed", ["failed"]],
      ["upcoming", ["next1", "next2"]],
      ["draft", ["draft", "no-date"]],
      ["published", ["done2", "done1"]],
    ]);
  });

  it("leaves out empty groups", () => {
    expect(ids([])).toEqual([]);
  });

  it("writes the time short", () => {
    expect(formatPostTime(at(4))).toBe("Sen 4 Jan, 09.00");
  });
});
