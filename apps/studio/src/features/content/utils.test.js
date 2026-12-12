import { describe, expect, it } from "vitest";
import {
  captionForCopy,
  captionThemeFor,
  fromDatetimeLocalValue,
  parseHashtags,
  sanitizeSearch,
  themeLabel,
  toDatetimeLocalValue,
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
});
