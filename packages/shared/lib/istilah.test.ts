import { describe, expect, it } from "vitest";
import {
  ISTILAH,
  ISTILAH_ADMIN,
  ISTILAH_CATALOG,
  ISTILAH_FINANCE,
  ISTILAH_POS,
  ISTILAH_STUDIO,
  PENJELASAN,
} from "./istilah";

const lists = { ISTILAH, ISTILAH_ADMIN, ISTILAH_POS, ISTILAH_FINANCE, ISTILAH_STUDIO };

describe("istilah", () => {
  it("nama lintas app sesuai pedoman bersama", () => {
    expect(ISTILAH.beranda).toBe("Beranda");
    expect(ISTILAH.riwayat).toBe("Riwayat Perubahan");
    expect(ISTILAH.hitungStok).toBe("Hitung Stok");
    expect(ISTILAH.unduhGambar).toBe("Unduh Gambar");
    expect(ISTILAH.habis).toBe("Habis");
  });

  it("singkatan yang disepakati tetap ditulis apa adanya", () => {
    expect([ISTILAH.hpp, ISTILAH.cmt, ISTILAH.wo, ISTILAH.bep, ISTILAH.qc]).toEqual([
      "HPP",
      "CMT",
      "WO",
      "BEP",
      "QC",
    ]);
    expect(ISTILAH_STUDIO.generate).toBe("Generate");
  });

  it("tidak ada kata Inggris yang seharusnya sudah diganti", () => {
    const all = Object.values(lists).flatMap((l) => Object.values(l));
    for (const w of ["Home", "Dashboard", "Approve", "Share", "Sold out", "Visit Us", "History"]) {
      expect(all).not.toContain(w);
    }
  });

  it("kasbon karyawan dan kasbon vendor punya nama berbeda", () => {
    expect(ISTILAH_FINANCE.kasbonKaryawan).not.toBe(ISTILAH_ADMIN.kasbonVendor);
  });

  it("tombol bagikan Catalog menyebut jumlah produk", () => {
    expect(ISTILAH_CATALOG.bagikanProduk(0)).toBe("Bagikan");
    expect(ISTILAH_CATALOG.bagikanProduk(3)).toBe("Bagikan 3 Produk");
  });

  it("tiap penjelasan satu kalimat", () => {
    for (const p of Object.values(PENJELASAN)) {
      expect(p.endsWith(".")).toBe(true);
      expect(p.slice(0, -1)).not.toMatch(/\.\s/);
    }
  });

  it("lokasi pasar memakai nama lengkap", () => {
    expect(ISTILAH_POS.gabungan).toBe("Stok Semua Lokasi");
  });
});
