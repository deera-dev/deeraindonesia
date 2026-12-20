import { describe, it, expect, vi } from "vitest";
import { drawSuratJalan } from "./pdf";

function fakeDoc() {
  let pages = 1;
  const texts = [];
  return {
    texts,
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setFillColor: vi.fn(),
    setFont: vi.fn(),
    setFontSize: vi.fn(),
    setLineWidth: vi.fn(),
    line: vi.fn(),
    rect: vi.fn(),
    addImage: vi.fn(),
    text: vi.fn((t) => texts.push(t)),
    addPage: vi.fn(() => {
      pages += 1;
    }),
    getNumberOfPages: () => pages,
    setPage: vi.fn(),
  };
}

const base = { no: "SJ-20261220-AB12", tanggal: "20 Desember 2026", buyer: "TOKO", hp: "0812", lokasi: "Gudang", staff: "DIKA" };
const logos = {
  mark: { dataUrl: "data:image/png;base64,AAA", width: 171, height: 240 },
  word: { dataUrl: "data:image/png;base64,BBB", width: 720, height: 262 },
};

function rows(n) {
  return Array.from({ length: n }, (_, i) => ({ no: i + 1, kode: `D-${i}`, size: "MIDI", qty: 2 }));
}

describe("drawSuratJalan", () => {
  it("menulis nomor, kode, jumlah, total dan logo tanpa harga", () => {
    const doc = fakeDoc();
    drawSuratJalan(doc, { ...base, rows: rows(2), total: 4 }, logos);
    expect(doc.texts).toContain("SURAT JALAN");
    expect(doc.texts).toContain("SJ-20261220-AB12");
    expect(doc.texts).toContain("D-0");
    expect(doc.texts).toContain("D-1");
    expect(doc.texts).toContain("2 pcs");
    expect(doc.texts).toContain("4 pcs");
    expect(doc.texts).toContain("TOTAL (2 item)");
    expect(doc.texts).toContain("Penerima");
    expect(doc.texts).toContain("DIKA");
    expect(doc.texts.some((t) => /Rp/.test(t))).toBe(false);
    expect(doc.addImage).toHaveBeenCalledTimes(2);
    expect(doc.addImage.mock.calls[0][0]).toBe(logos.mark.dataUrl);
    expect(doc.addPage).not.toHaveBeenCalled();
    expect(doc.texts).toContain("SJ-20261220-AB12 · Halaman 1 dari 1");
  });

  it("tanpa logo memakai tulisan DEERA", () => {
    const doc = fakeDoc();
    drawSuratJalan(doc, { ...base, rows: rows(1), total: 2 });
    expect(doc.addImage).not.toHaveBeenCalled();
    expect(doc.texts).toContain("DEERA");
  });

  it("hanya logo gambar tanpa tulisan tetap memakai teks DEERA", () => {
    const doc = fakeDoc();
    drawSuratJalan(doc, { ...base, rows: rows(1), total: 2 }, { mark: logos.mark, word: null });
    expect(doc.addImage).toHaveBeenCalledTimes(1);
    expect(doc.texts).toContain("DEERA");
  });

  it("tanpa HP, lokasi dan staff tetap jalan", () => {
    const doc = fakeDoc();
    drawSuratJalan(doc, { ...base, buyer: "", hp: "", lokasi: "", staff: "", rows: [{ no: 1, kode: "A", size: "", qty: 1 }], total: 1 }, logos);
    expect(doc.texts).toContain("-");
    expect(doc.texts).not.toContain("Dikirim dari");
    expect(doc.texts).toContain("Deera Indonesia");
  });

  it("banyak barang pindah ke halaman berikutnya dan footer tiap halaman", () => {
    const doc = fakeDoc();
    drawSuratJalan(doc, { ...base, rows: rows(60), total: 120 }, logos);
    expect(doc.addPage).toHaveBeenCalled();
    const pages = doc.getNumberOfPages();
    expect(pages).toBeGreaterThan(1);
    expect(doc.texts).toContain(`SJ-20261220-AB12 · Halaman ${pages} dari ${pages}`);
    expect(doc.texts.filter((t) => t === "KODE BARANG").length).toBeGreaterThan(1);
  });

  it("tanda tangan pindah halaman kalau tidak muat", () => {
    const doc = fakeDoc();
    drawSuratJalan(doc, { ...base, rows: rows(20), total: 40 }, logos);
    expect(doc.addPage).toHaveBeenCalledTimes(1);
  });
});
