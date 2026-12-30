import { describe, expect, it } from "vitest";
import {
  canAddSeriDraft,
  canDelete,
  canRegenerate,
  collagePhotos,
  isRunning,
  LINEUP_MAX_COLORS,
  lineupDraft,
  lineupDraftFromSet,
  lineupProblem,
  MAX_ADD_SERI,
  moveItem,
  pickCollagePhoto,
  publishPlan,
  readyLineupColors,
  readySeriEntries,
  regenerateConfirmText,
  savedColorPhotos,
  transferConfirmText,
} from "./utils";

const gen = (id, image_role, status = "completed") => ({ id, image_role, status });

describe("publishPlan", () => {
  it("rejects a sampel set without kode", () => {
    expect(publishPlan({ product_kode: null, ai_generations: [] })).toEqual({
      ok: false,
      error: "Set sampel belum punya kode produk.",
    });
  });

  it("rejects when the main photo is missing or failed", () => {
    const res = publishPlan({
      product_kode: "D-01",
      ai_generations: [gen("u", "utama", "failed") as never],
    });
    expect(res.ok).toBe(false);
  });

  it("rejects unfinished detail or seri photos", () => {
    const detail = publishPlan({
      product_kode: "D-01",
      ai_generations: [gen("u", "utama") as never, gen("a", "angle", "pending") as never],
    });
    expect(detail).toEqual({
      ok: false,
      error: "Ada foto angle atau kolase yang belum selesai atau gagal.",
    });
    const seri = publishPlan({
      product_kode: "D-01",
      ai_generations: [gen("u", "utama") as never, gen("s", "seri", "failed") as never],
    });
    expect(seri).toEqual({
      ok: false,
      error: "Ada foto warna lain yang belum selesai atau gagal.",
    });
  });

  it("groups image ids when everything is complete", () => {
    const res = publishPlan({
      product_kode: "D-01",
      ai_generations: [
        gen("u", "utama") as never,
        gen("a", "angle") as never,
        gen("k", "kolase") as never,
        gen("s", "seri") as never,
      ],
    });
    expect(res).toEqual({ ok: true, imageIds: { utama: "u", detail: ["a", "k"], seri: ["s"] } });
  });
});

describe("transferConfirmText", () => {
  const target = { kode: "D-02" };

  it("describes the move", () => {
    const text = transferConfirmText({ product_kode: "D-01", published_at: null }, target);
    expect(text).toContain('pindah dari "D-01" ke "D-02". Foto');
    expect(text).not.toContain("dipasang ulang");
  });

  it("mentions auto republish for a published set", () => {
    const text = transferConfirmText({ product_kode: "D-01", published_at: "2026-01-01" }, target);
    expect(text).toContain("otomatis dipasang ulang");
    expect(text).toContain('nama warna pertama "D-02"');
  });
  it("says that a chosen colour goes along when the other product has it", () => {
    const text = transferConfirmText(
      { product_kode: "D-01", published_at: "2026-12-01", product_warna: "biru" },
      { kode: "D-02" },
    );
    expect(text).toContain('dikasih nama BIRU kalau "D-02" punya warna itu');
  });
});

describe("add seri helpers", () => {
  it("keeps only drafts with a photo and trims names", () => {
    expect(
      readySeriEntries([
        { warna: " Navy ", image: "https://a.jpg" },
        { warna: "Hitam", image: null },
      ]),
    ).toEqual([{ warna: "Navy", image: "https://a.jpg" }]);
  });

  it("blocks empty, duplicate and over-limit names", () => {
    expect(canAddSeriDraft([], "  ")).toBe(false);
    expect(canAddSeriDraft([{ warna: "Navy", image: null }], "NAVY")).toBe(false);
    const full = Array.from({ length: MAX_ADD_SERI }, (_, i) => ({ warna: `W${i}`, image: null }));
    expect(canAddSeriDraft(full, "Baru")).toBe(false);
    expect(canAddSeriDraft([], "Navy")).toBe(true);
  });

  it("knows when a set is still running", () => {
    expect(isRunning("queued")).toBe(true);
    expect(isRunning("processing")).toBe(true);
    expect(isRunning("completed")).toBe(false);
    expect(isRunning("failed")).toBe(false);
  });
});

describe("canDelete", () => {
  it("allows deleting finished or failed photos except utama in a finished set", () => {
    expect(canDelete({ image_role: "kolase_pilihan", status: "completed" }, "completed")).toBe(
      true,
    );
    expect(canDelete({ image_role: "seri", status: "failed" }, "partial")).toBe(true);
    expect(canDelete({ image_role: "utama", status: "completed" }, "completed")).toBe(false);
    expect(canDelete({ image_role: "angle", status: "processing" }, "completed")).toBe(false);
    expect(canDelete({ image_role: "angle", status: "completed" }, "processing")).toBe(false);
  });
});

describe("regenerate helpers", () => {
  it("allows regenerate only for finished AI photos in a finished set", () => {
    expect(canRegenerate({ image_role: "utama", status: "completed" }, "completed")).toBe(true);
    expect(canRegenerate({ image_role: "seri_angle", status: "failed" }, "partial")).toBe(true);
    expect(canRegenerate({ image_role: "utama", status: "completed" }, "processing")).toBe(false);
    expect(canRegenerate({ image_role: "detail", status: "completed" }, "completed")).toBe(false);
    expect(canRegenerate({ image_role: "angle", status: "queued" }, "failed")).toBe(false);
  });

  it("explains what regenerate does and costs", () => {
    expect(regenerateConfirmText({ image_role: "angle" }, "")).toBe(
      "AI membuat ulang foto ini, background-nya tetap sama. Perkiraan biaya Rp 2.685, dipotong dari saldo fal.ai.",
    );
    expect(regenerateConfirmText({ image_role: "utama" }, "kerah")).toContain(
      "mengikuti catatan perbaikanmu, background-nya tetap sama. Foto lain di set ini tidak ikut dibuat ulang.",
    );
    expect(regenerateConfirmText({ image_role: "angle" }, "", false, "preset")).toContain(
      "background-nya diganti sesuai pilihanmu",
    );
  });
});

describe("collage helpers", () => {
  it("keeps only finished photos with an image", () => {
    const gens = [
      { id: "a", status: "completed", output_image_url: "https://a" },
      { id: "b", status: "failed", output_image_url: null },
      { id: "c", status: "completed", output_image_url: null },
    ];
    expect(collagePhotos(gens as never).map((g) => g.id)).toEqual(["a"]);
  });

  it("picks left then right, and a third pick drops the oldest", () => {
    expect(pickCollagePhoto([], "a")).toEqual(["a"]);
    expect(pickCollagePhoto(["a"], "b")).toEqual(["a", "b"]);
    expect(pickCollagePhoto(["a", "b"], "c")).toEqual(["b", "c"]);
    expect(pickCollagePhoto(["a", "b"], "a")).toEqual(["b"]);
  });
});

describe("lineup helpers", () => {
  it("builds the draft in the saved order, adding colours missing from it", () => {
    expect(
      lineupDraftFromSet({
        lineup_color_refs: [
          { warna: "A", image: "https://img/a.jpg" },
          { warna: "B", image: "https://img/b.jpg" },
          { warna: "C", image: "https://img/c.jpg" },
        ],
        lineup_color_order: ["C", "X", "A"],
      }),
    ).toEqual([
      { warna: "C", image: "https://img/c.jpg" },
      { warna: "A", image: "https://img/a.jpg" },
      { warna: "B", image: "https://img/b.jpg" },
    ]);
  });

  it("moves an item and ignores moves past the ends", () => {
    expect(moveItem(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
    const list = ["a", "b"];
    expect(moveItem(list, 0, -1)).toBe(list);
    expect(moveItem(list, 1, 1)).toBe(list);
  });

  it("explains what is missing before a lineup can be made", () => {
    const ok = { warna: "A", image: "https://img/a.jpg" };
    expect(lineupProblem([ok])).toBe("Tambahkan minimal 2 warna.");
    expect(lineupProblem(Array.from({ length: 8 }, (_, i) => ({ ...ok, warna: `W${i}` })))).toBe(
      "Maksimal 7 warna.",
    );
    expect(lineupProblem([ok, { warna: " ", image: "x" }])).toBe("Isi nama setiap warna.");
    expect(lineupProblem([ok, { warna: "B", image: null }])).toBe(
      "Upload foto untuk setiap warna.",
    );
    expect(lineupProblem([ok, { warna: "a", image: "x" }])).toBe("Ada nama warna yang dobel.");
    expect(lineupProblem([ok, { warna: "B", image: "x" }])).toBeNull();
  });

  it("sends trimmed upper-case names", () => {
    expect(readyLineupColors([{ warna: " navy ", image: "x" }])).toEqual([
      { warna: "NAVY", image: "x" },
    ]);
  });
});

describe("saved colour photos", () => {
  const seri = (warna: string, image: string | null) => ({
    image_role: "seri",
    variant_warna: warna,
    variant_product_images: image ? { image } : null,
  });
  const set = (over = {}) =>
    ({
      ai_generations: [],
      lineup_color_refs: [],
      lineup_color_order: [],
      product_images: null,
      ...over,
    }) as never;

  it("prefers the main flat-lay, then a series upload, then the catalog photo", () => {
    const catalog = {
      Hitam: { image: "cat-h" },
      NAVY: { image: "cat-n" },
      SAGE: { image: "cat-s" },
      _: null,
    };
    const photos = savedColorPhotos(
      set({
        product_warna: "hitam",
        product_images: { front: "", fullBody: "flat-h" },
        ai_generations: [seri("NAVY", "flat-n"), seri("HITAM", "flat-x"), seri("SAGE", null)],
      }),
      catalog,
    );
    expect(Object.fromEntries(photos)).toEqual({ HITAM: "flat-h", NAVY: "flat-n", SAGE: "cat-s" });
  });

  it("keeps the photos saved for the lineup and adds only colours of the product", () => {
    const photos = new Map([
      ["NAVY", "new-n"],
      ["SAGE", "s"],
      ["TYPO", "t"],
    ]);
    const start = set({ lineup_color_refs: [{ warna: "NAVY", image: "old-n" }] });
    expect(lineupDraft(start, ["Navy", "Sage", "HITAM"], photos)).toEqual([
      { warna: "NAVY", image: "old-n" },
      { warna: "Sage", image: "s" },
    ]);
  });

  it("stops at the most colours one lineup can hold", () => {
    const names = Array.from({ length: 9 }, (_, i) => `W${i}`);
    const photos = new Map(names.map((n) => [n, `${n}.jpg`]));
    expect(lineupDraft(set(), names, photos)).toHaveLength(LINEUP_MAX_COLORS);
  });
});
