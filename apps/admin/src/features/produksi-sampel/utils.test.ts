import { describe, expect, it } from "vitest";
import {
  ageDays,
  ageLabel,
  buildNomor,
  buildPrintHtml,
  buildReorderUpdates,
  buildRepeatPrefill,
  buildTimeline,
  buildWoNotes,
  distinctBahan,
  emptyZonaCatatan,
  filterByBahan,
  filterRencanaTab,
  fmtDate,
  formatDisplayName,
  groupSampelTab,
  isMacet,
  isWoSelesai,
  isZonaAktif,
  listAllWoFotos,
  MOTIF_OPTIONS,
  nextPlanningUrutan,
  nextStep,
  photoGridDims,
  productFotos,
  repeatCandidates,
  repeatFotoFor,
  sortPlanningQueue,
  sortWithPinnedFirst,
  splitCatatanPoints,
  stageLabel,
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

describe("sortPlanningQueue", () => {
  it("hanya menyertakan sampel status='planning'", () => {
    const sampels = [
      { id: "a", status: "planning", urutan: 0 },
      { id: "b", status: "draft", urutan: 0 },
      { id: "c", status: "planning", urutan: 1 },
    ];
    const result = sortPlanningQueue(sampels as never);
    expect(result.map((s) => s.id)).toEqual(["a", "c"]);
  });

  it("mengurutkan berdasarkan urutan ascending (0 = paling atas)", () => {
    const sampels = [
      { id: "a", status: "planning", urutan: 2 },
      { id: "b", status: "planning", urutan: 0 },
      { id: "c", status: "planning", urutan: 1 },
    ];
    const result = sortPlanningQueue(sampels as never);
    expect(result.map((s) => s.id)).toEqual(["b", "c", "a"]);
  });

  it("urutan null/undefined ditaruh paling akhir, tiebreak created_at asc", () => {
    const sampels = [
      { id: "a", status: "planning", urutan: null, created_at: "2026-08-02" },
      { id: "b", status: "planning", urutan: 0 },
      { id: "c", status: "planning", urutan: undefined, created_at: "2026-08-01" },
    ];
    const result = sortPlanningQueue(sampels as never);
    expect(result.map((s) => s.id)).toEqual(["b", "c", "a"]);
  });

  it("array kosong/null tidak error", () => {
    expect(sortPlanningQueue([])).toEqual([]);
    expect(sortPlanningQueue(null)).toEqual([]);
  });

  it("tidak memutasi array asli", () => {
    const sampels = [
      { id: "a", status: "planning", urutan: 1 },
      { id: "b", status: "planning", urutan: 0 },
    ];
    const original = [...sampels];
    sortPlanningQueue(sampels as never);
    expect(sampels).toEqual(original);
  });
});

describe("nextPlanningUrutan", () => {
  it("0 kalau belum ada planning sama sekali", () => {
    expect(nextPlanningUrutan([])).toBe(0);
    expect(nextPlanningUrutan([{ id: "a", status: "draft", urutan: 5 } as never])).toBe(0);
  });

  it("max(urutan) + 1 dari planning yang sudah ada (ditaruh paling bawah)", () => {
    const sampels = [
      { id: "a", status: "planning", urutan: 0 },
      { id: "b", status: "planning", urutan: 3 },
      { id: "c", status: "draft", urutan: 99 },
    ];
    expect(nextPlanningUrutan(sampels as never)).toBe(4);
  });

  it("baris planning dengan urutan null dianggap -1 (tidak crash)", () => {
    const sampels = [{ id: "a", status: "planning", urutan: null }];
    expect(nextPlanningUrutan(sampels as never)).toBe(0);
  });
});

describe("buildReorderUpdates", () => {
  it("memetakan array id ke [{id, urutan}] sesuai index", () => {
    expect(buildReorderUpdates(["c", "a", "b"])).toEqual([
      { id: "c", urutan: 0 },
      { id: "a", urutan: 1 },
      { id: "b", urutan: 2 },
    ]);
  });
  it("array kosong/null -> []", () => {
    expect(buildReorderUpdates([])).toEqual([]);
    expect(buildReorderUpdates(null)).toEqual([]);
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

describe("sortWithPinnedFirst", () => {
  it("menaruh item pinned=true di depan", () => {
    const sampels = [
      { id: "a", pinned: false },
      { id: "b", pinned: true },
      { id: "c", pinned: false },
    ];
    const result = sortWithPinnedFirst(sampels as never);
    expect(result.map((s) => s.id)).toEqual(["b", "a", "c"]);
  });

  it("stabil (tidak mengacak urutan relatif dalam grup yang sama)", () => {
    const sampels = [
      { id: "a", pinned: true },
      { id: "b", pinned: true },
      { id: "c", pinned: false },
      { id: "d", pinned: false },
    ];
    const result = sortWithPinnedFirst(sampels as never);
    expect(result.map((s) => s.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("tidak memutasi array asli", () => {
    const sampels = [
      { id: "a", pinned: false },
      { id: "b", pinned: true },
    ];
    const original = [...sampels];
    sortWithPinnedFirst(sampels as never);
    expect(sampels).toEqual(original);
  });

  it("array kosong/null tidak error", () => {
    expect(sortWithPinnedFirst([])).toEqual([]);
    expect(sortWithPinnedFirst(null)).toEqual([]);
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

describe("Planning Repeat utils (acuan = produk jadi)", () => {
  const prod = {
    id: "p1",
    kode: "D-07-OSK",
    nama: "Gamis Arkana",
    image: "main.jpg",
    detail: ["d1", "d2", "d3"],
  };

  it("productFotos: image + detail, buang yang kosong", () => {
    expect(productFotos(prod)).toEqual(["main.jpg", "d1", "d2", "d3"]);
    expect(productFotos({ image: null, detail: null } as never)).toEqual([]);
  });

  it("repeatCandidates: hanya produk ber-foto utama", () => {
    expect(repeatCandidates([prod, { ...prod, id: "x", image: null }]).map((p) => p.id)).toEqual([
      "p1",
    ]);
    expect(repeatCandidates(null)).toEqual([]);
  });

  it("buildRepeatPrefill: nama = Repeat + KODE (tanpa nama produk; fallback nama kalau kode kosong), model maks 3, ref berisi id & kode", () => {
    const r = buildRepeatPrefill(prod);
    expect(r).toMatchObject({ nama: "Repeat D-07-OSK", repeat: { id: "p1", kode: "D-07-OSK" } });
    expect(r.modelFotos).toEqual(["main.jpg", "d1", "d2"]);
    expect(
      buildRepeatPrefill({ ...prod, kode: null, nama: "Repeat Gamis Arkana" } as never).nama,
    ).toBe("Repeat Gamis Arkana");
  });

  it("repeatFotoFor: foto produk acuan (by id/kode); fallback model_foto kalau produk hilang", () => {
    expect(repeatFotoFor({ repeat_dari_id: "p1", model_foto: ["m"] } as never, [prod])).toEqual([
      "main.jpg",
      "d1",
      "d2",
      "d3",
    ]);
    expect(
      repeatFotoFor({ repeat_dari_kode: "D-07-OSK", model_foto: ["m"] } as never, [prod])[0],
    ).toBe("main.jpg");
    expect(repeatFotoFor({ repeat_dari_id: "x", model_foto: ["m"] } as never, [prod])).toEqual([
      "m",
    ]);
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

describe("distinctBahan / filterByBahan", () => {
  const list = [
    { id: 1, bahan_items: [{ nama_bahan: "Katun" }, { nama_bahan: "Satin" }] },
    { id: 2, bahan_items: [{ nama_bahan: " Katun " }] },
    { id: 3, bahan_items: [] },
    { id: 4 },
  ];
  it("daftar bahan unik terurut, kosong/trim diabaikan", () => {
    expect(distinctBahan(list as never)).toEqual(["Katun", "Satin"]);
    expect(distinctBahan(undefined)).toEqual([]);
  });
  it("filterByBahan: kosong = semua; terpilih = yang memakai bahan itu", () => {
    expect(filterByBahan(list as never, "")).toBe(list);
    expect(filterByBahan(list as never, "Satin").map((x) => x.id)).toEqual([1]);
    expect(filterByBahan(list as never, "Katun").map((x) => x.id)).toEqual([1, 2]);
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

describe("emptyZonaCatatan", () => {
  it("mengembalikan object dengan 7 key WO_ZONA, masing-masing {catatan: '', crop: null, motif: null, aktif: true}", () => {
    const zona = emptyZonaCatatan();
    expect(Object.keys(zona)).toEqual(WO_ZONA.map((z) => z.key));
    for (const z of WO_ZONA) {
      expect(zona[z.key]).toEqual({ catatan: "", crop: null, motif: null, aktif: true });
    }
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

describe("zonaHasContent", () => {
  it("false untuk zona kosong (hasil emptyZonaCatatan)", () => {
    expect(zonaHasContent(emptyZonaCatatan())).toBe(false);
  });

  it("false untuk null/undefined", () => {
    expect(zonaHasContent(null)).toBe(false);
    expect(zonaHasContent(undefined)).toBe(false);
  });

  it("false kalau catatan cuma whitespace dan crop null", () => {
    const zona = emptyZonaCatatan();
    zona.dada.catatan = "   ";
    expect(zonaHasContent(zona)).toBe(false);
  });

  it("true kalau salah satu zona punya catatan terisi", () => {
    const zona = emptyZonaCatatan();
    zona.lengan.catatan = "manset kancing 2, polos";
    expect(zonaHasContent(zona)).toBe(true);
  });

  it("true kalau salah satu zona punya crop walau catatan kosong", () => {
    const zona = emptyZonaCatatan();
    zona.belakang.crop = { url: "https://cloud/ref.jpg", x: 0.1, y: 0.1, width: 0.3, height: 0.3 };
    expect(zonaHasContent(zona)).toBe(true);
  });

  it("true kalau salah satu zona punya motif terpilih walau catatan & crop kosong", () => {
    const zona = emptyZonaCatatan();
    zona.dada.motif = "polos";
    expect(zonaHasContent(zona)).toBe(true);
  });

  it("false kalau zona berisi tapi di-nonaktifkan (toggle off)", () => {
    const zona = emptyZonaCatatan();
    zona.dada.catatan = "renda ga dipake";
    zona.dada.motif = "motif";
    zona.dada.aktif = false;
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

describe("alur Rencana baru: tab, umur, macet, langkah berikutnya", () => {
  const NOW = new Date("2026-12-20T00:00:00Z");
  const S = (o: Record<string, unknown>) =>
    ({ id: "x", nomor: "N", nama: "N", tanggal: null, status: "planning", ...o }) as never;
  const list = [
    S({ id: "r", created_at: "2026-12-19T00:00:00Z", urutan: 1 }),
    S({ id: "d", wo_sampel_at: "2026-12-18T00:00:00Z" }),
    S({ id: "u", is_repeat: true, wo_sampel_at: "2026-12-18T00:00:00Z", urutan: 0 }),
    S({ id: "n", status: "draft" }),
    S({ id: "a", status: "approved" }),
    S({ id: "w", status: "approved", wo_selesai_at: "2026-12-19T00:00:00Z" }),
    S({ id: "t", status: "ditahan" }),
    S({ id: "j", status: "rejected" }),
  ];
  const ids = (l: Array<{ id: string }>) => l.map((s) => s.id);

  it("filterRencanaTab", () => {
    expect(ids(filterRencanaTab(list, "sampel"))).toEqual(["r", "d", "u", "n"]);
    expect(ids(filterRencanaTab(list, "siap"))).toEqual(["a"]);
    expect(ids(filterRencanaTab(list, "selesai"))).toEqual(["w"]);
    expect(ids(filterRencanaTab(list, "ditahan"))).toEqual(["t"]);
    expect(ids(filterRencanaTab(list, "rejected"))).toEqual(["j"]);
  });

  it("groupSampelTab: produksi ulang yang tertahan masuk Rencana, bukan Sedang dibuat", () => {
    const g = groupSampelTab(filterRencanaTab(list, "sampel"));
    expect(ids(g.nilai)).toEqual(["n"]);
    expect(ids(g.dibuat)).toEqual(["d"]);
    expect(ids(g.rencana)).toEqual(["u", "r"]);
  });

  it("ageDays memakai waktu masuk tahap sekarang", () => {
    expect(ageDays(S({ created_at: "2026-12-19T00:00:00Z" }), NOW)).toBe(1);
    expect(
      ageDays(S({ created_at: "2026-12-01T00:00:00Z", wo_sampel_at: "2026-12-18T00:00:00Z" }), NOW),
    ).toBe(2);
    expect(
      ageDays(
        S({
          status: "approved",
          created_at: "2026-11-01T00:00:00Z",
          approved_at: "2026-12-20T00:00:00Z",
        }),
        NOW,
      ),
    ).toBe(0);
    expect(ageDays(S({}), NOW)).toBeNull();
    expect(ageLabel(0)).toBe("Hari ini");
    expect(ageLabel(3)).toBe("3 hari");
    expect(ageLabel(null)).toBeNull();
  });

  it("isMacet lewat 7 hari, tidak untuk selesai atau ditolak", () => {
    expect(isMacet(S({ created_at: "2026-12-12T00:00:00Z" }), NOW)).toBe(true);
    expect(isMacet(S({ created_at: "2026-12-13T00:00:00Z" }), NOW)).toBe(false);
    expect(isMacet(S({ status: "rejected", created_at: "2026-11-01T00:00:00Z" }), NOW)).toBe(false);
    expect(isMacet(S({ status: "approved", wo_selesai_at: "2026-11-01T00:00:00Z" }), NOW)).toBe(
      false,
    );
  });

  it("nextStep dan stageLabel per tahap", () => {
    const step = (o: Record<string, unknown>) => nextStep(S(o))?.label ?? null;
    expect(step({})).toBe("Mulai");
    expect(step({ wo_sampel_at: "x" })).toBe("Sampel Jadi");
    expect(step({ is_repeat: true, wo_sampel_at: "x" })).toBe("Siap Potong");
    expect(step({ status: "draft" })).toBe("Nilai");
    expect(step({ status: "ditahan" })).toBe("Nilai Ulang");
    expect(step({ status: "approved" })).toBe("Buat WO");
    expect(step({ status: "approved", wo_sizes: ["Gamis"] })).toBe("Mulai Potong");
    expect(step({ status: "approved", wo_selesai_at: "x" })).toBeNull();
    expect(step({ status: "rejected" })).toBeNull();
    expect(stageLabel(S({ is_repeat: true }))).toBe("Produksi ulang");
    expect(stageLabel(S({ status: "approved", wo_sizes: ["Gamis"] }))).toBe("WO dibuat");
  });
});
