import { describe, expect, it } from "vitest";
import type { ZonaCatatan } from "./schema";
import {
  ageDays,
  ageLabel,
  buildJejak,
  buildNomor,
  buildPrintHtml,
  buildTimeline,
  buildWoNotes,
  cropAround,
  fmtDate,
  formatDisplayName,
  isMacet,
  isZonaAktif,
  listAllWoFotos,
  MOTIF_OPTIONS,
  markedZones,
  modelNotes,
  needsAction,
  nextStep,
  onlyMarked,
  photoGridDims,
  planFotos,
  planLabel,
  planTitle,
  productFotos,
  qtyTotal,
  searchPlans,
  sortPlans,
  splitCatatanPoints,
  splitWarna,
  stageNote,
  stageOf,
  suggestKode,
  WO_ZONA,
  zonaHasContent,
} from "./utils";

describe("fmtDate", () => {
  it("returns - for falsy", () => {
    expect(fmtDate(null)).toBe("-");
    expect(fmtDate("")).toBe("-");
  });
  it("returns formatted date string", () => {
    const result = fmtDate("2024-01-15");
    expect(result).toMatch(/2024/);
  });
});

describe("buildNomor", () => {
  it("starts with SPL-", () => {
    expect(buildNomor()).toMatch(/^SPL-/);
  });
  it("has YYYYMMDD format in middle", () => {
    expect(buildNomor()).toMatch(/^SPL-\d{8}-/);
  });
  it("generates unique values", () => {
    const a = buildNomor();
    const b = buildNomor();
    expect(typeof a).toBe("string");
    expect(typeof b).toBe("string");
    expect(a).not.toBe(b);
  });
});

describe("buildTimeline", () => {
  it("memetakan history jadi array terurut by at asc", () => {
    const history = [
      { changed_at: "2026-08-01T10:00:00Z", action: "sampel-edit" },
      { changed_at: "2026-08-01T09:00:00Z", action: "sampel-buat" },
    ];
    const result = buildTimeline(history);
    expect(result).toEqual([
      { type: "history", at: "2026-08-01T09:00:00Z", raw: history[1] },
      { type: "history", at: "2026-08-01T10:00:00Z", raw: history[0] },
    ]);
  });

  it("array kosong/null tidak error", () => {
    expect(buildTimeline([])).toEqual([]);
    expect(buildTimeline(null)).toEqual([]);
    expect(buildTimeline(undefined)).toEqual([]);
  });
});

describe("formatDisplayName (permintaan Denny 2026-09: capitalize, tanpa domain)", () => {
  it("email dengan domain -> Title Case tanpa domain", () => {
    expect(formatDisplayName("denny@deera.id")).toBe("Denny");
  });

  it("email dgn nama majemuk (titik/underscore) -> tiap kata di-capitalize", () => {
    expect(formatDisplayName("budi.santoso@deera.id")).toBe("Budi Santoso");
    expect(formatDisplayName("budi_santoso@deera.id")).toBe("Budi Santoso");
  });

  it("nama tanpa @ tetap di-Title-Case-kan (idempotent utk full_name yg sudah rapi)", () => {
    expect(formatDisplayName("Citra")).toBe("Citra");
    expect(formatDisplayName("BUDI SANTOSO")).toBe("Budi Santoso");
  });

  it("string kosong/null/undefined -> string kosong", () => {
    expect(formatDisplayName("")).toBe("");
    expect(formatDisplayName(null)).toBe("");
    expect(formatDisplayName(undefined)).toBe("");
  });
});

describe("listAllWoFotos", () => {
  it("gabung foto final, model, bahan tanpa duplikat", () => {
    const r = listAllWoFotos({ foto: ["a"], model_foto: ["b", "a"], bahan_foto: "c" } as never);
    expect(r).toEqual(["a", "b", "c"]);
  });
  it("selected diberi label dalam urutan yang diminta", () => {
    const r = buildWoNotes({} as never, { selected: ["x", "y"] });
    expect(r.refFotos).toEqual([
      { label: "A", url: "x" },
      { label: "B", url: "y" },
    ]);
  });
});

describe("buildWoNotes", () => {
  it("poin-poin tanpa nama, bullet lama dibersihkan", () => {
    const r = buildWoNotes({ perubahan: "- kancing ke kiri\nlengan 2cm" } as never);
    expect(r.text).toBe("- kancing ke kiri\n- lengan 2cm");
    expect(r.refFotos).toEqual([]);
  });

  it("excludeUrls (foto yang sudah tercetak) tidak jadi referensi; maksimal maxRefs", () => {
    const r = buildWoNotes({} as never, {
      selected: ["u1", "u2", "u3"],
      excludeUrls: ["u1"],
      maxRefs: 1,
    });
    expect(r.refFotos).toHaveLength(1);
    expect(r.refFotos).toEqual([{ label: "A", url: "u2" }]);
  });

  it("kosong -> teks kosong", () => {
    expect(buildWoNotes(null)).toEqual({ text: "", refFotos: [] });
  });
});

describe("productFotos", () => {
  const prod = {
    id: "p1",
    kode: "D-07-OSK",
    image: "main.jpg",
    detail: ["d1", "d2", "d3"],
  };

  it("productFotos: image + detail, buang yang kosong", () => {
    expect(productFotos(prod)).toEqual(["main.jpg", "d1", "d2", "d3"]);
    expect(productFotos({ image: null, detail: null } as never)).toEqual([]);
  });
});

describe("buildPrintHtml (cetak A4)", () => {
  it("halaman A4 tanpa margin, gambar memenuhi 210x297mm", () => {
    const html = buildPrintHtml("data:image/png;base64,AAA");
    expect(html).toContain("@page{size:A4 portrait;margin:0}");
    expect(html).toContain("width:210mm;height:297mm");
    expect(html).toContain('src="data:image/png;base64,AAA"');
  });
});

describe("cetak halaman foto A4", () => {
  it("photoGridDims menyesuaikan jumlah foto", () => {
    expect(photoGridDims(1)).toEqual({ cols: 1, rows: 1 });
    expect(photoGridDims(2)).toEqual({ cols: 1, rows: 2 });
    expect(photoGridDims(4)).toEqual({ cols: 2, rows: 2 });
    expect(photoGridDims(6)).toEqual({ cols: 2, rows: 3 });
  });
  it("buildPrintHtml mendukung 2 halaman (WO + foto)", () => {
    const html = buildPrintHtml(["data:a", "data:b"]);
    expect(html).toContain('src="data:a"');
    expect(html).toContain('src="data:b"');
    expect(html).toContain("page-break-after:always");
  });
});

describe("WO_ZONA — checklist per-bagian WO (Denny 2026-11: urutan cara cek model patokan)", () => {
  it("7 zona sesuai urutan kerja tukang potong: dada, bawah, lengan, tangan depan, samping, belakang, pundak", () => {
    expect(WO_ZONA.map((z) => z.key)).toEqual([
      "dada",
      "bawah",
      "lengan",
      "tangan_depan",
      "samping",
      "belakang",
      "pundak",
    ]);
  });
});

describe("MOTIF_OPTIONS", () => {
  it("2 opsi: motif dan polos", () => {
    expect(MOTIF_OPTIONS.map((m) => m.key)).toEqual(["motif", "polos"]);
  });
});

describe("isZonaAktif (Denny 2026-11-02: 'dikasih on/off, default on')", () => {
  it("default true kalau aktif tidak di-set (data lama)", () => {
    expect(isZonaAktif({ catatan: "x" } as never)).toBe(true);
    expect(isZonaAktif(undefined)).toBe(true);
  });

  it("true kalau aktif eksplisit true, false kalau eksplisit false", () => {
    expect(isZonaAktif({ aktif: true } as never)).toBe(true);
    expect(isZonaAktif({ aktif: false } as never)).toBe(false);
  });
});

const emptyZonaCatatan = (): ZonaCatatan =>
  Object.fromEntries(
    WO_ZONA.map((z) => [z.key, { catatan: "", crop: null, motif: null, aktif: true }]),
  );

describe("zonaHasContent", () => {
  it("false untuk zona kosong ", () => {
    expect(zonaHasContent(emptyZonaCatatan())).toBe(false);
  });

  it("false untuk null/undefined", () => {
    expect(zonaHasContent(null)).toBe(false);
    expect(zonaHasContent(undefined)).toBe(false);
  });

  it("false kalau catatan cuma whitespace dan crop null", () => {
    const zona = emptyZonaCatatan();
    zona.dada!.catatan = "   ";
    expect(zonaHasContent(zona)).toBe(false);
  });

  it("true kalau salah satu zona punya catatan terisi", () => {
    const zona = emptyZonaCatatan();
    zona.lengan!.catatan = "manset kancing 2, polos";
    expect(zonaHasContent(zona)).toBe(true);
  });

  it("true kalau salah satu zona punya crop walau catatan kosong", () => {
    const zona = emptyZonaCatatan();
    zona.belakang!.crop = { url: "https://cloud/ref.jpg", x: 0.1, y: 0.1, width: 0.3, height: 0.3 };
    expect(zonaHasContent(zona)).toBe(true);
  });

  it("true kalau salah satu zona punya motif terpilih walau catatan & crop kosong", () => {
    const zona = emptyZonaCatatan();
    zona.dada!.motif = "polos";
    expect(zonaHasContent(zona)).toBe(true);
  });

  it("false kalau zona berisi tapi di-nonaktifkan (toggle off)", () => {
    const zona = emptyZonaCatatan();
    zona.dada!.catatan = "renda ga dipake";
    zona.dada!.motif = "motif";
    zona.dada!.aktif = false;
    expect(zonaHasContent(zona)).toBe(false);
  });
});

describe("splitCatatanPoints", () => {
  it("pecah per koma", () => {
    expect(splitCatatanPoints("perubahan A, perubahan B, perubahan C")).toEqual([
      "perubahan A",
      "perubahan B",
      "perubahan C",
    ]);
  });

  it("pecah per baris baru dan buang bullet marker lama", () => {
    expect(splitCatatanPoints("- manset kancing 2\n- polos")).toEqual([
      "manset kancing 2",
      "polos",
    ]);
  });

  it("string kosong -> array kosong", () => {
    expect(splitCatatanPoints("")).toEqual([]);
    expect(splitCatatanPoints(null)).toEqual([]);
  });
});

describe("stages, age and next step", () => {
  const NOW = new Date("2026-12-20T00:00:00Z");
  const S = (o: Record<string, unknown>) =>
    ({ id: "x", nomor: "N", nama: "N", tanggal: null, status: "planning", ...o }) as never;
  const ids = (l: Array<{ id: string }>) => l.map((s) => s.id);

  it.each([
    [{}, "rencana", "mulai", "Belum mulai"],
    [{ is_repeat: true }, "rencana", "siap", "Belum mulai"],
    [{ wo_sampel_at: "x" }, "sampel", "jadi", "Sampel lagi dijahit"],
    [{ is_repeat: true, wo_sampel_at: "x" }, "sampel", "jadi", "Sampel lagi dijahit"],
    [{ status: "draft" }, "sampel", "nilai", "Sampel jadi, belum dinilai"],
    [{ status: "ditahan" }, "sampel", "nilai", "Ditahan dulu"],
    [{ status: "approved" }, "siap", "potong", "Tinggal dipotong"],
    [{ status: "approved", wo_selesai_at: "x" }, "potong", undefined, "Sudah dipotong"],
    [{ status: "rejected" }, null, undefined, "Ditolak"],
  ])("%o is in stage %s with next step %s", (row, stage, step, note) => {
    expect(stageOf(S(row))).toBe(stage);
    expect(nextStep(S(row))?.key).toBe(step);
    expect(stageNote(S(row))).toBe(note);
  });

  it("ageDays counts from the current stage", () => {
    expect(ageDays(S({ created_at: "2026-12-19T00:00:00Z" }), NOW)).toBe(1);
    const started = { created_at: "2026-12-01T00:00:00Z", wo_sampel_at: "2026-12-18T00:00:00Z" };
    expect(ageDays(S(started), NOW)).toBe(2);
    expect(ageDays(S({ status: "approved", approved_at: "2026-12-20T00:00:00Z" }), NOW)).toBe(0);
    expect(ageDays(S({}), NOW)).toBeNull();
    expect(ageLabel(0)).toBe("Hari ini");
    expect(ageLabel(3)).toBe("3 hari");
    expect(ageLabel(null)).toBeNull();
  });

  it("isMacet after 7 days, never for cut or rejected plans", () => {
    const old = "2026-11-01T00:00:00Z";
    expect(isMacet(S({ created_at: "2026-12-12T00:00:00Z" }), NOW)).toBe(true);
    expect(isMacet(S({ created_at: "2026-12-13T00:00:00Z" }), NOW)).toBe(false);
    expect(isMacet(S({ status: "rejected", created_at: old }), NOW)).toBe(false);
    expect(isMacet(S({ status: "approved", wo_selesai_at: old }), NOW)).toBe(false);
  });

  it("needsAction: finished samples, ready to cut, and stuck plans", () => {
    const fresh = "2026-12-19T00:00:00Z";
    expect(needsAction(S({ status: "draft", created_at: fresh }), NOW)).toBe(true);
    expect(needsAction(S({ status: "approved", approved_at: fresh }), NOW)).toBe(true);
    expect(needsAction(S({ created_at: fresh }), NOW)).toBe(false);
    expect(needsAction(S({ created_at: "2026-12-01T00:00:00Z" }), NOW)).toBe(true);
  });

  it("sortPlans: pinned first, then the plan made or moved most recently", () => {
    const list = [
      S({ id: "old", created_at: "2026-12-10T00:00:00Z" }),
      S({ id: "new", created_at: "2026-12-19T00:00:00Z" }),
      S({ id: "pin", created_at: "2026-12-01T00:00:00Z", pinned: true }),
    ];
    expect(ids(sortPlans(list))).toEqual(["pin", "new", "old"]);
    const created_at = "2026-11-01T00:00:00Z";
    const moved = [
      S({ id: "made", created_at: "2026-12-05T00:00:00Z" }),
      S({ id: "sample", created_at, wo_sampel_at: "2026-12-06T00:00:00Z" }),
      S({ id: "held", status: "ditahan", created_at, wo_sampel_at: "2026-12-07T00:00:00Z" }),
      S({ id: "ready", status: "approved", created_at, approved_at: "2026-12-08T00:00:00Z" }),
      S({ id: "cut", status: "approved", created_at, wo_selesai_at: "2026-12-09T00:00:00Z" }),
      S({ id: "undated" }),
    ];
    const newestFirst = ["cut", "ready", "held", "sample", "made", "undated"];
    expect(ids(sortPlans(moved))).toEqual(newestFirst);
    expect(ids(moved)).toEqual([...newestFirst.slice(0, 5).reverse(), "undated"]);
  });

  it("searchPlans looks at code, source model and fabric", () => {
    const list = [
      S({ id: "a", kode_produk: "D-120-ABC" }),
      S({ id: "b", repeat_dari_kode: "D-118-RTW" }),
      S({ id: "c", bahan_items: [{ nama_bahan: "Rayon Twill" }] }),
    ];
    expect(ids(searchPlans(list, "118"))).toEqual(["b"]);
    expect(ids(searchPlans(list, "rayon"))).toEqual(["c"]);
    expect(ids(searchPlans(list, " "))).toEqual(["a", "b", "c"]);
  });

  it("planLabel and planTitle", () => {
    expect(planLabel("Rayon", "D-118-RTW")).toBe("Ulang D-118-RTW");
    expect(planLabel(" Rayon ")).toBe("Rayon");
    expect(planLabel(null)).toBe("Model baru");
    expect(planTitle(S({ nama: "Ulang D-118-RTW", kode_produk: "D-133-JBF" }))).toBe("D-133-JBF");
    expect(planTitle(S({ nama: "Rayon" }))).toBe("Rayon");
  });

  it("planFotos puts the sample photos first, without duplicates", () => {
    const row = S({ foto: ["s"], model_foto: ["m", "s"], bahan_items: [{ foto: "b" }] });
    expect(planFotos(row)).toEqual(["s", "m", "b"]);
  });

  it("buildJejak skips the sample steps for a repeat", () => {
    const labels = (o: Record<string, unknown>) => buildJejak(S(o)).map((j) => j.label);
    expect(labels({})).toContain("Sampel mulai dibuat");
    expect(labels({ is_repeat: true })).not.toContain("Sampel mulai dibuat");
    expect(labels({ status: "rejected" }).at(-1)).toBe("Ditolak");
    const row = S({ status: "approved" });
    const cut = buildJejak(row, {
      batches: [
        { id: "1", batch_no: "B1", kode_produk: "D", total_kain: 12, tanggal_produksi: null },
      ],
      jahit: { total: 12, disetor: 2, selesai: 3, diCmt: 4 },
    });
    expect(cut.find((j) => j.label === "Dipotong")).toMatchObject({ sub: "B1 · 12 pcs" });
    expect(cut.at(-1)).toMatchObject({ label: "Jahit 5 / 12 pcs", done: false });
  });
});

describe("copying a model", () => {
  const entry = (o: object) => ({ catatan: "", crop: null, motif: null, aktif: true, ...o });

  it("onlyMarked drops empty and switched-off parts", () => {
    const zona = {
      dada: entry({ catatan: "kancing" }),
      lengan: entry({}),
      bawah: entry({ motif: "polos", aktif: false }),
    };
    expect(markedZones(zona)).toEqual(["dada"]);
    expect(onlyMarked(zona)).toEqual({ dada: zona.dada });
    expect(onlyMarked(null)).toEqual({});
  });

  it("modelNotes takes the newest plan of that code that has notes", () => {
    const plan = (id: string, created_at: string, zona: object | null, kode = "D-118-RTW") =>
      ({ id, created_at, kode_produk: kode, wo_catatan_zona: zona }) as never;
    const list = [
      plan("a", "2026-01-01", { dada: entry({ catatan: "lama" }) }),
      plan("b", "2026-02-01", { dada: entry({ catatan: "baru" }) }),
      plan("c", "2026-03-01", null),
      plan("d", "2026-04-01", { dada: entry({ catatan: "lain" }) }, "D-119-RTW"),
    ];
    expect(modelNotes(list, "D-118-RTW").dada?.catatan).toBe("baru");
    expect(modelNotes(list, "D-1-X")).toEqual({});
  });

  it("cropAround stays inside the photo", () => {
    for (const [x, y] of [
      [0, 0],
      [1, 1],
      [0.5, 0.5],
    ] as const) {
      const c = cropAround("u", x, y, 0.75);
      expect(c.x).toBeGreaterThanOrEqual(0);
      expect(c.y).toBeGreaterThanOrEqual(0);
      expect(c.x + c.width).toBeLessThanOrEqual(1.0001);
      expect(c.y + c.height).toBeLessThanOrEqual(1.0001);
    }
  });
});

describe("cutting", () => {
  it("suggestKode: next number, letters from the last code in the same fabric", () => {
    const products = [
      { kode: "D-118-RTW", bahan: "Rayon Twill" },
      { kode: "D-121-JBF", bahan: "Jersey" },
      { kode: "D-120-RTX", bahan: "rayon twill" },
      { kode: "LAMA-9", bahan: "Rayon Twill" },
    ];
    expect(suggestKode(products, "Rayon Twill")).toEqual({ angka: "122", huruf: "RTX" });
    expect(suggestKode(products, "Katun")).toEqual({ angka: "122", huruf: "" });
    expect(suggestKode([], null)).toEqual({ angka: "1", huruf: "" });
  });

  it("splitWarna trims, uppercases and removes duplicates", () => {
    expect(splitWarna("Hitam, navy ,hitam,,")).toEqual(["HITAM", "NAVY"]);
    expect(splitWarna("")).toEqual([]);
  });

  it("qtyTotal only counts the chosen sizes and colours", () => {
    const qty = { Midi: { HITAM: "3", NAVY: "x" }, Gamis: { HITAM: "9" } };
    expect(qtyTotal(qty, ["Midi"], ["HITAM", "NAVY"])).toBe(3);
  });
});
