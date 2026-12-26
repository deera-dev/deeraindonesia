import { describe, expect, it } from "vitest";
import {
  applyTemplatePlaceholders,
  buildWaLink,
  calcProgress,
  composeBlastMessage,
  normalizePhone,
} from "./utils";

describe("normalizePhone", () => {
  it("ubah awalan 0 jadi 62", () => {
    expect(normalizePhone("081234567890")).toBe("6281234567890");
  });
  it("biarkan awalan 62 apa adanya", () => {
    expect(normalizePhone("6281234567890")).toBe("6281234567890");
  });
  it("buang karakter non-digit (spasi, strip, +)", () => {
    expect(normalizePhone("+62 812-3456-7890")).toBe("6281234567890");
  });
  it("kosong kalau input kosong/null", () => {
    expect(normalizePhone("")).toBe("");
    expect(normalizePhone(null)).toBe("");
  });
});

describe("buildWaLink", () => {
  it("pakai nomor ternormalisasi + pesan ter-encode", () => {
    const link = buildWaLink("081234567890", "Halo dunia");
    expect(link).toBe("https://wa.me/6281234567890?text=Halo%20dunia");
  });
  it("fallback wa.me/?text= kalau no HP kosong", () => {
    const link = buildWaLink("", "Halo");
    expect(link).toBe("https://wa.me/?text=Halo");
  });
});

describe("calcProgress", () => {
  it("hitung total/terkirim/dilewati/pending dengan benar", () => {
    const targets = [
      { status: "terkirim" },
      { status: "terkirim" },
      { status: "dilewati" },
      { status: "pending" },
    ];
    expect(calcProgress(targets as never)).toEqual({
      total: 4,
      terkirim: 2,
      dilewati: 1,
      pending: 1,
      selesai: false,
    });
  });

  it("selesai=true kalau tidak ada yang pending (dan total > 0)", () => {
    const targets = [{ status: "terkirim" }, { status: "dilewati" }];
    expect(calcProgress(targets as never).selesai).toBe(true);
  });

  it("selesai=false kalau list kosong", () => {
    expect(calcProgress([]).selesai).toBe(false);
  });
});

describe("composeBlastMessage", () => {
  it("kembalikan teks apa adanya (trimmed) — TIDAK ada blok produk lagi (produk sekarang di-attach sbg foto, lihat BlastCampaignDetail)", () => {
    const result = composeBlastMessage("  Halo calon customer  ");
    expect(result).toBe("Halo calon customer");
  });

  it("kosong kalau input kosong/undefined", () => {
    expect(composeBlastMessage("")).toBe("");
    expect(composeBlastMessage(undefined)).toBe("");
  });
});

describe("applyTemplatePlaceholders", () => {
  it("ganti {{nama}} dengan nama target", () => {
    const result = applyTemplatePlaceholders("Apakah ini nomor {{nama}}?", { nama: "Toko Mawar" });
    expect(result).toBe("Apakah ini nomor Toko Mawar?");
  });

  it("ganti SEMUA kemunculan {{nama}}, bukan cuma yang pertama", () => {
    const result = applyTemplatePlaceholders("{{nama}}, halo {{nama}}", { nama: "Budi" });
    expect(result).toBe("Budi, halo Budi");
  });

  it("biarkan pesan apa adanya kalau tidak ada placeholder", () => {
    expect(applyTemplatePlaceholders("Halo semua", { nama: "Budi" })).toBe("Halo semua");
  });

  it("biarkan placeholder apa adanya kalau target tidak punya nama", () => {
    expect(applyTemplatePlaceholders("Halo {{nama}}", { nama: "" })).toBe("Halo {{nama}}");
    expect(applyTemplatePlaceholders("Halo {{nama}}", null)).toBe("Halo {{nama}}");
  });
});

import { filterTargets } from "./utils";

describe("filterTargets", () => {
  const TOKO = [
    { id: "a", nama: "Toko Mawar", no_hp: "0811", daerah: "Tegal", status_approach: "belum" },
    { id: "b", nama: "Toko Melati", no_hp: "", daerah: "Brebes", status_approach: "sudah" },
  ];

  it("cari nama, no HP, atau daerah untuk toko", () => {
    expect(filterTargets(TOKO, { tab: "toko", search: "brebes", belumSaja: false })).toEqual([
      TOKO[1],
    ]);
    expect(filterTargets(TOKO, { tab: "toko", search: "0811", belumSaja: false })).toEqual([
      TOKO[0],
    ]);
  });

  it("Belum didatangi hanya menyaring toko", () => {
    expect(filterTargets(TOKO, { tab: "toko", search: "", belumSaja: true })).toEqual([TOKO[0]]);
    expect(filterTargets(TOKO, { tab: "calon", search: "", belumSaja: true })).toHaveLength(2);
  });

  it("daerah tidak ikut dicari selain di tab toko", () => {
    expect(filterTargets(TOKO, { tab: "pelanggan", search: "tegal", belumSaja: false })).toEqual(
      [],
    );
  });
});
