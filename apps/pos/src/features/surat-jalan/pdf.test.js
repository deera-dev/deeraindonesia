import { describe, it, expect, vi } from "vitest";
import { drawSuratJalan } from "./pdf";

function fakeDoc() {
  let pages = 1;
  const texts = [];
  const doc = {
    texts,
    setTextColor: vi.fn(),
    setFont: vi.fn(),
    setFontSize: vi.fn(),
    setLineWidth: vi.fn(),
    setFillColor: vi.fn(),
    line: vi.fn(),
    rect: vi.fn(),
    text: vi.fn((t) => texts.push(t)),
    addPage: vi.fn(() => {
      pages += 1;
    }),
    getNumberOfPages: () => pages,
    setPage: vi.fn(),
  };
  return doc;
}

const base = { no: "SJ-20261220-AB12", tanggal: "20 Desember 2026", buyer: "TOKO", hp: "0812", lokasi: "Gudang" };

function rows(n) {
  return Array.from({ length: n }, (_, i) => ({ no: i + 1, kode: `D-${i}`, size: "MIDI", qty: 2 }));
}

describe("drawSuratJalan", () => {
  it("menulis nomor, kode, jumlah dan total tanpa harga", () => {
    const doc = fakeDoc();
    drawSuratJalan(doc, { ...base, rows: rows(2), total: 4 });
    expect(doc.texts).toContain("SURAT JALAN");
    expect(doc.texts).toContain("SJ-20261220-AB12");
    expect(doc.texts).toContain("D-0");
    expect(doc.texts).toContain("D-1");
    expect(doc.texts).toContain("4 pcs");
    expect(doc.texts).toContain("Penerima");
    expect(doc.texts.some((t) => /Rp/.test(t))).toBe(false);
    expect(doc.addPage).not.toHaveBeenCalled();
    expect(doc.texts).toContain("SJ-20261220-AB12 · Halaman 1 dari 1");
  });

  it("tanpa nomor HP dan lokasi tetap jalan", () => {
    const doc = fakeDoc();
    drawSuratJalan(doc, { ...base, buyer: "", hp: "", lokasi: "", rows: [{ no: 1, kode: "A", size: "", qty: 1 }], total: 1 });
    expect(doc.texts).toContain("-");
    expect(doc.texts.some((t) => String(t).startsWith("Dikirim dari"))).toBe(false);
  });

  it("banyak barang pindah ke halaman berikutnya dan footer tiap halaman", () => {
    const doc = fakeDoc();
    drawSuratJalan(doc, { ...base, rows: rows(60), total: 120 });
    expect(doc.addPage).toHaveBeenCalled();
    const pages = doc.getNumberOfPages();
    expect(pages).toBeGreaterThan(1);
    expect(doc.texts).toContain(`SJ-20261220-AB12 · Halaman ${pages} dari ${pages}`);
    expect(doc.texts.filter((t) => t === "Kode").length).toBeGreaterThan(1);
  });

  it("tanda tangan pindah halaman kalau tidak muat", () => {
    const doc = fakeDoc();
    drawSuratJalan(doc, { ...base, rows: rows(24), total: 48 });
    expect(doc.addPage).toHaveBeenCalledTimes(1);
  });
});
