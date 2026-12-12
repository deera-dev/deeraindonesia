import { describe, expect, it } from "vitest";
import {
  coverImage,
  displayLabel,
  formatRp,
  generationLabel,
  roleLabel,
  sanitizeSearch,
  sortGenerations,
  totalPages,
} from "./utils";

const gen = (over) => ({
  id: "g",
  image_role: "utama",
  status: "completed",
  output_image_url: null,
  output_thumb_url: null,
  error_message: null,
  variant_warna: null,
  video_status: null,
  video_url: null,
  created_at: "2026-01-01T00:00:00Z",
  ...over,
});

describe("labels", () => {
  it("maps known roles and falls back to the raw role", () => {
    expect(roleLabel("utama")).toBe("Utama");
    expect(roleLabel("baru")).toBe("baru");
  });

  it("adds the colour only for seri roles", () => {
    expect(generationLabel(gen({ image_role: "seri", variant_warna: "Hitam" }))).toBe(
      "Seri Warna — Hitam",
    );
    expect(generationLabel(gen({ image_role: "utama", variant_warna: "Hitam" }))).toBe("Utama");
  });

  it("prefers sampel nomor, then product kode", () => {
    expect(displayLabel({ sampel_nomor: "S-1", product_kode: "D-01" })).toBe("S-1");
    expect(displayLabel({ sampel_nomor: null, product_kode: "D-01" })).toBe("D-01");
    expect(displayLabel({ sampel_nomor: null, product_kode: null })).toBe("—");
  });
});

describe("sortGenerations", () => {
  it("orders by role then created_at and keeps unknown roles last", () => {
    const sorted = sortGenerations([
      gen({ id: "x", image_role: "aneh" }),
      gen({ id: "s2", image_role: "seri", created_at: "2026-01-02T00:00:00Z" }),
      gen({ id: "s1", image_role: "seri", created_at: "2026-01-01T00:00:00Z" }),
      gen({ id: "u", image_role: "utama" }),
    ]);
    expect(sorted.map((g) => g.id)).toEqual(["u", "s1", "s2", "x"]);
  });
});

describe("coverImage", () => {
  it("uses the utama thumbnail, then its full image", () => {
    const base = { ai_generations: [gen({ output_thumb_url: "t", output_image_url: "f" })] };
    expect(coverImage(base)).toBe("t");
    expect(coverImage({ ai_generations: [gen({ output_image_url: "f" })] })).toBe("f");
    expect(coverImage({ ai_generations: [gen({ image_role: "seri" })] })).toBeNull();
  });
});

describe("helpers", () => {
  it("strips characters that break the PostgREST or-filter", () => {
    expect(sanitizeSearch(" D-0(1),%* ")).toBe("D-01");
  });

  it("counts pages with a minimum of one", () => {
    expect(totalPages(0)).toBe(1);
    expect(totalPages(10)).toBe(1);
    expect(totalPages(11)).toBe(2);
  });

  it("formats rupiah and shows a dash for null", () => {
    expect(formatRp(null)).toBe("—");
    expect(formatRp(15000)).toMatch(/15\.000/);
  });
});
