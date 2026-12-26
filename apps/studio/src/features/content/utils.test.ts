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
  formatRupiah,
  fromDatetimeLocalValue,
  headlineText,
  linesFromSuggestion,
  MAX_PHOTOS,
  newPostProblems,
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
    expect(totalPages(21)).toBe(3);
  });

  it("lists unique photos of a product", () => {
    const product = {
      kode: "D-01",
      nama: "Gamis",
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

describe("newPostProblems", () => {
  const draft = (over = {}) => ({
    hasProduct: true,
    photoCount: 1,
    contentType: "feed_single",
    hasVideo: false,
    caption: "Halo",
    ...over,
  });

  it("asks for a product on the first step", () => {
    expect(newPostProblems(draft({ hasProduct: false }) as never, 0)).toEqual([
      "Pilih produk dulu.",
    ]);
    expect(newPostProblems(draft() as never, 0)).toEqual([]);
  });

  it("has nothing to fill on the format step", () => {
    expect(newPostProblems(draft({ photoCount: 0, caption: "" }) as never, 1)).toEqual([]);
  });

  it("asks for a photo, and a video for a reel, on the photo step", () => {
    expect(newPostProblems(draft({ photoCount: 0 }) as never, 2)).toEqual([
      "Pilih minimal satu foto.",
    ]);
    expect(newPostProblems(draft({ contentType: "reel" }) as never, 2)).toEqual([
      "Buat video dulu sebelum menyimpan Reel.",
    ]);
    expect(newPostProblems(draft({ contentType: "reel", hasVideo: true }) as never, 2)).toEqual([]);
  });

  it("asks for a caption on the last step", () => {
    expect(newPostProblems(draft({ caption: "  " }) as never, 3)).toEqual([
      "Tulis caption, atau buat dengan AI.",
    ]);
    expect(newPostProblems(draft() as never, 3)).toEqual([]);
  });
});
