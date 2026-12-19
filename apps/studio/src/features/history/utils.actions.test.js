import { describe, expect, it } from "vitest";
import {
  canAddSeriDraft,
  canRegenerate,
  collagePhotos,
  isRunning,
  MAX_ADD_SERI,
  pickCollagePhoto,
  publishPlan,
  readySeriEntries,
  regenerateConfirmText,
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
      ai_generations: [gen("u", "utama", "failed")],
    });
    expect(res.ok).toBe(false);
  });

  it("rejects unfinished detail or seri photos", () => {
    const detail = publishPlan({
      product_kode: "D-01",
      ai_generations: [gen("u", "utama"), gen("a", "angle", "pending")],
    });
    expect(detail).toEqual({
      ok: false,
      error: "Ada foto angle atau kolase yang belum selesai atau gagal.",
    });
    const seri = publishPlan({
      product_kode: "D-01",
      ai_generations: [gen("u", "utama"), gen("s", "seri", "failed")],
    });
    expect(seri).toEqual({
      ok: false,
      error: "Ada foto seri warna yang belum selesai atau gagal.",
    });
  });

  it("groups image ids when everything is complete", () => {
    const res = publishPlan({
      product_kode: "D-01",
      ai_generations: [gen("u", "utama"), gen("a", "angle"), gen("k", "kolase"), gen("s", "seri")],
    });
    expect(res).toEqual({ ok: true, imageIds: { utama: "u", detail: ["a", "k"], seri: ["s"] } });
  });
});

describe("transferConfirmText", () => {
  const target = { kode: "D-02", nama: "Gamis Baru" };

  it("describes the move", () => {
    const text = transferConfirmText({ product_kode: "D-01", published_at: null }, target);
    expect(text).toContain('"D-01" ke "D-02" (Gamis Baru)');
    expect(text).not.toContain("dipublish ulang");
  });

  it("mentions auto republish for a published set", () => {
    const text = transferConfirmText({ product_kode: "D-01", published_at: "2026-01-01" }, target);
    expect(text).toContain("otomatis dipublish ulang");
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
      "AI membuat ulang foto ini dengan hasil acak yang baru. Perkiraan biaya Rp 2.685, dipotong dari saldo fal.ai.",
    );
    expect(regenerateConfirmText({ image_role: "utama" }, "kerah")).toContain(
      "mengikuti catatan perbaikanmu. Foto lain di set ini tidak ikut dibuat ulang.",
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
    expect(collagePhotos(gens).map((g) => g.id)).toEqual(["a"]);
  });

  it("picks left then right, and a third pick drops the oldest", () => {
    expect(pickCollagePhoto([], "a")).toEqual(["a"]);
    expect(pickCollagePhoto(["a"], "b")).toEqual(["a", "b"]);
    expect(pickCollagePhoto(["a", "b"], "c")).toEqual(["b", "c"]);
    expect(pickCollagePhoto(["a", "b"], "a")).toEqual(["b"]);
  });
});
