import { describe, expect, it, vi } from "vitest";
import { buildSuratJalanSpec, drawSuratJalan } from "./pdf";

function fakeDoc() {
  let pages = 1;
  let size = 10;
  const texts = [];
  return {
    texts,
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setFillColor: vi.fn(),
    setFont: vi.fn(),
    setFontSize: vi.fn((n) => {
      size = n;
    }),
    getFontSize: () => size,
    getTextWidth: (t) => String(t).length * size * 0.18,
    setLineWidth: vi.fn(),
    line: vi.fn(),
    rect: vi.fn(),
    addImage: vi.fn(),
    splitTextToSize: vi.fn((t) => [t]),
    text: vi.fn((t) => texts.push(t as never)),
    addPage: vi.fn(() => {
      pages += 1;
    }),
    getNumberOfPages: () => pages,
    setPage: vi.fn(),
  };
}

const base = {
  no: "SJ-20261220-AB12",
  tanggal: "20 Desember 2026",
  buyer: "TOKO",
  hp: "0812",
  lokasi: "Gudang",
  staff: "DIKA",
};
const rows = (n) =>
  Array.from({ length: n }, (_, i) => ({ no: i + 1, kode: `D-${i}`, size: "MIDI", qty: 2 }));

describe("buildSuratJalanSpec", () => {
  it("isi kotak, baris, total dan tanda tangan tanpa harga", () => {
    const s = buildSuratJalanSpec({ ...base, rows: rows(2), total: 4 } as never);
    expect(s.no).toBe("SJ-20261220-AB12");
    expect(s.boxes[0].lines).toEqual(["TOKO", "0812"]);
    expect(s.boxes[1].lines[2]).toEqual(["Dikirim dari", "Gudang"]);
    expect(s.rows[0].cells).toEqual({ no: 1, kode: "D-0", size: "MIDI", qty: "2 pcs" });
    expect(s.total).toEqual({ label: "TOTAL (2 item)", value: "4 pcs" });
    expect(s.signatures[1]).toEqual({ title: "Hormat kami", name: "DIKA", sub: "Deera Indonesia" });
    expect(JSON.stringify(s)).not.toMatch(/Rp|harga/);
  });

  it("data kosong memakai nilai pengganti", () => {
    const s = buildSuratJalanSpec({
      ...base,
      buyer: "",
      lokasi: "",
      staff: "",
      rows: [{ no: 1, kode: "A", size: "", qty: 1 }],
      total: 1,
    } as never);
    expect(s.boxes[0].lines[0]).toBe("-");
    expect(s.boxes[1].lines[2]).toBeNull();
    expect((s.rows as any)[0].cells.size).toBe("-");
    expect(s.signatures[1]).toEqual({ title: "Hormat kami", name: "Deera Indonesia", sub: "" });
  });
});

describe("drawSuratJalan", () => {
  it("menggambar surat jalan dengan logo", () => {
    const doc = fakeDoc();
    const logos = {
      mark: { dataUrl: "a", width: 1, height: 1 },
      word: { dataUrl: "b", width: 1, height: 1 },
    };
    drawSuratJalan(doc as never, { ...base, rows: rows(2), total: 4 } as never, logos);
    expect(doc.texts).toContain("SURAT JALAN");
    expect(doc.texts).toContain("D-1");
    expect(doc.texts).toContain("4 pcs");
    expect(doc.texts).toContain("DIKA");
    expect(doc.addImage).toHaveBeenCalledTimes(2);
  });
});
