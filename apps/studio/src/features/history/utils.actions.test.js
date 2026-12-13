import { describe, expect, it } from "vitest";
import { publishPlan, transferConfirmText } from "./utils";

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
