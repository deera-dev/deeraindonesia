import { describe, expect, it } from "vitest";
import {
  cloudinaryThumb,
  collectProductPhotos,
  coverImage,
  displayLabel,
  doublePayWarning,
  downloadFileName,
  filterUngenerated,
  formatRp,
  generationLabel,
  generationPickKey,
  mainWarna,
  missingWarna,
  pickFromKey,
  productPhotoPickKey,
  publishWarnaText,
  recommendedPresetId,
  roleLabel,
  sanitizeSearch,
  setTodo,
  setUsesPin,
  sortGenerations,
  sourcePhoto,
  totalPages,
} from "./utils";

const gen = (over = {}) => ({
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
    expect(generationLabel(gen({ image_role: "seri", variant_warna: "Hitam" }))).toBe("Seri Hitam");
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

describe("coverImage fallback", () => {
  it("uses the newest finished photo when there is no utama", () => {
    const set = {
      ai_generations: [
        gen({ id: "a", image_role: "kolase_pilihan", output_image_url: "old" }),
        gen({
          id: "b",
          image_role: "kolase_pilihan",
          output_image_url: "new",
          created_at: "2026-02-01T00:00:00Z",
        }),
        gen({ id: "c", image_role: "seri", status: "failed", output_image_url: "x" }),
      ],
    };
    expect(coverImage(set)).toBe("new");
  });
});

describe("product photos", () => {
  const up = "https://res.cloudinary.com/x/image/upload/";

  it("adds a Cloudinary thumbnail transform", () => {
    expect(cloudinaryThumb(`${up}a.jpg`, 160)).toBe(`${up}w_160,c_limit,f_auto,q_auto/a.jpg`);
    expect(cloudinaryThumb("https://other/a.jpg")).toBe("https://other/a.jpg");
  });

  it("labels and dedupes the product photos", () => {
    const photos = collectProductPhotos({
      image: `${up}a.jpg`,
      detail: [`${up}b.jpg`, `${up}a.jpg`, "https://other/c.jpg"],
      seri_warna: `${up}s.jpg`,
    });
    expect(photos.map((p) => p.label)).toEqual(["Foto Utama", "Foto Detail 1", "Foto Seri Warna"]);
    expect(collectProductPhotos(null)).toEqual([]);
  });

  it("filters never-generated products by kode or fabric", () => {
    const list = [
      { kode: "D-01", bahan: "Sifon", image: "x" },
      { kode: "D-02", bahan: null, image: "y" },
    ];
    expect(filterUngenerated(list, " sifon ")).toHaveLength(1);
    expect(filterUngenerated(list, "d-02")[0].kode).toBe("D-02");
    expect(filterUngenerated(list, "")).toHaveLength(2);
  });

  it("round-trips collage pick keys", () => {
    expect(pickFromKey(generationPickKey("g1"))).toEqual({ generationId: "g1" });
    expect(pickFromKey(productPhotoPickKey(`${up}a.jpg`))).toEqual({ imageUrl: `${up}a.jpg` });
  });
});

describe("recommendedPresetId", () => {
  it("prefers the runway preset, then the first one", () => {
    const runway = { id: "r", name: "Fashion Show Runway" };
    expect(recommendedPresetId([{ id: "a", name: "Butik" }, runway])).toBe("r");
    expect(recommendedPresetId([{ id: "a", name: "Butik" }])).toBe("a");
    expect(recommendedPresetId([])).toBeNull();
  });
});

describe("downloadFileName", () => {
  it("uses the product code and photo role", () => {
    expect(
      downloadFileName(
        { product_kode: "D-07-OSK", sampel_nomor: null },
        { image_role: "utama", variant_warna: null },
      ),
    ).toBe("d-07-osk-utama.jpg");
  });

  it("adds the colour for seri photos and falls back to the sample number", () => {
    expect(
      downloadFileName(
        { product_kode: null, sampel_nomor: "12" },
        { image_role: "seri", variant_warna: "Hijau Botol" },
      ),
    ).toBe("sampel-12-seri-hijau-botol.jpg");
  });
});

describe("setUsesPin", () => {
  it("is true only when the set saved usePin true", () => {
    expect(setUsesPin({ product_images: { usePin: true } })).toBe(true);
    expect(setUsesPin({ product_images: { usePin: false } })).toBe(false);
    expect(setUsesPin({ product_images: null })).toBe(false);
    expect(setUsesPin({})).toBe(false);
  });
});

describe("setTodo", () => {
  const base = { status: "completed", published_at: null, product_kode: "D-01" } as const;
  it("says in words what still has to happen", () => {
    expect(setTodo(base)).toBe("Belum dipasang");
    expect(setTodo({ ...base, published_at: "2026-01-01T00:00:00Z" })).toBeNull();
    expect(setTodo({ ...base, status: "partial" })).toBe("Sebagian gagal");
    expect(setTodo({ ...base, status: "processing" })).toBe("Diproses");
    expect(setTodo({ ...base, product_kode: null })).toBe("Sampel");
  });
});

describe("sourcePhoto", () => {
  it("pairs the front and back results with their uploaded photo", () => {
    const set = { product_images: { front: "f.jpg", back: "" } };
    expect(sourcePhoto(set, { image_role: "utama" })).toBe("f.jpg");
    expect(sourcePhoto(set, { image_role: "angle" })).toBeNull();
    expect(sourcePhoto(set, { image_role: "seri" })).toBeNull();
    expect(sourcePhoto({ product_images: null }, { image_role: "utama" })).toBeNull();
  });
});

describe("missingWarna", () => {
  it("leaves out colours that already have a photo", () => {
    const set = { ai_generations: [gen({ image_role: "seri", variant_warna: "Navy" })] };
    expect(missingWarna(["HITAM", "NAVY", " "], set)).toEqual(["HITAM"]);
  });
});

describe("mainWarna", () => {
  const set = (...seri: string[]) => ({
    ai_generations: [gen(), ...seri.map((w) => gen({ image_role: "seri", variant_warna: w }))],
  });
  const colors = ["HITAM", "MAROON", "NAVY"];

  it("is sure when one colour is left, whichever it is", () => {
    expect(mainWarna(set("maroon", "NAVY"), colors)).toEqual({ warna: "HITAM", sure: true });
    expect(mainWarna(set("HITAM", "NAVY"), colors)).toEqual({ warna: "MAROON", sure: true });
  });

  it("takes the first colour as likely, and nothing when that has its own photo", () => {
    expect(mainWarna(set(), colors)).toEqual({ warna: "HITAM", sure: false });
    expect(mainWarna(set("HITAM"), colors)).toEqual({ warna: null, sure: false });
    expect(mainWarna(set(), [])).toEqual({ warna: null, sure: false });
  });

  it("goes by the colour that was chosen, whatever the rest says", () => {
    const chosen = { ...set("HITAM"), product_warna: "maroon" };
    expect(mainWarna(chosen, colors)).toEqual({ warna: "MAROON", sure: true });
    expect(publishWarnaText(chosen, colors)).toBe(
      "Foto utamanya dikasih nama MAROON, sesuai warna utama yang dipilih.",
    );
    expect(publishWarnaText({ ...set(), product_warna: "KHAKI" }, colors)).toContain(
      "KHAKI nggak ada di daftar warna",
    );
  });

  it("has none without a main photo", () => {
    expect(mainWarna({ ai_generations: [] }, colors)).toEqual({ warna: null, sure: true });
  });

  it("names the risk of paying twice only when there is one", () => {
    expect(doublePayWarning(["NAVY"], { warna: "HITAM", sure: true })).toBeNull();
    expect(doublePayWarning(["NAVY"], { warna: "HITAM", sure: false })).toContain("NAVY");
    expect(doublePayWarning(["hitam"], { warna: "HITAM", sure: true })).toContain("dua kali");
  });

  it("tells which colour name the catalog gives the main photo", () => {
    expect(publishWarnaText(set("Hitam"), colors)).toContain("Awas salah warna");
    expect(publishWarnaText(set("NAVY"), colors)).toBe(
      "Foto utamanya dikasih nama HITAM. Pastiin warnanya emang HITAM.",
    );
    expect(publishWarnaText(set(), ["HITAM"])).toBe("");
    expect(publishWarnaText(set(), [])).toContain("nama warna pertama");
  });
});
