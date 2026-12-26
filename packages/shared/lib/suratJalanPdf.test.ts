import { beforeEach, describe, expect, it, vi } from "vitest";

const save = vi.fn();
const ctor = vi.fn();
vi.mock("jspdf", () => ({
  jsPDF: class {
    constructor(opts) {
      ctor(opts);
      Object.assign(this, fakeDoc());
      (this as any).save = save;
      (this as any).output = () => new Blob(["pdf"], { type: "application/pdf" });
    }
  },
}));

import {
  createSuratJalanPdf,
  downloadSuratJalanPdf,
  drawSuratJalanDoc,
  fitText,
  loadSuratJalanLogos,
  SURAT_JALAN_LOGOS,
  shareSuratJalanPdf,
} from "./suratJalanPdf";

function fakeDoc() {
  let pages = 1;
  let size = 10;
  const texts = [];
  return {
    texts,
    getFontSize: () => size,
    getTextWidth: (t) => String(t).length * size * 0.18,
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setFillColor: vi.fn(),
    setFont: vi.fn(),
    setFontSize: vi.fn((v) => {
      size = v;
    }),
    setLineWidth: vi.fn(),
    line: vi.fn(),
    rect: vi.fn(),
    addImage: vi.fn(),
    splitTextToSize: vi.fn((t) => [t]),
    text: vi.fn((t) => texts.push(...[].concat(t))),
    addPage: vi.fn(() => {
      pages += 1;
    }),
    getNumberOfPages: () => pages,
    setPage: vi.fn(),
  };
}

const logos = {
  mark: { dataUrl: "data:image/png;base64,AAA", width: 171, height: 240 },
  word: { dataUrl: "data:image/png;base64,BBB", width: 720, height: 262 },
};

function spec(overrides = {}) {
  return {
    no: "SJ-1",
    boxes: [
      { title: "KEPADA", lines: ["TOKO", "0812", null] },
      { title: "DETAIL", lines: [["Tanggal", "20 Desember 2026"]] },
    ],
    columns: [
      { key: "kode", label: "KODE", w: 100, style: "bold", totalLabel: true },
      { key: "size", label: "UKURAN", w: 40, style: "muted" },
      { key: "qty", label: "JUMLAH", w: 26, align: "right" },
      { key: "cek", label: "CEK", w: 14, align: "center", check: true },
    ],
    qtyKey: "qty",
    rows: [
      { group: "D-01", right: "3 pcs" },
      { cells: { kode: "D-01", size: "MIDI", qty: "2" } },
      { cells: { kode: "D-01", size: "GAMIS", qty: "1" } },
    ],
    total: { label: "TOTAL", value: "3 pcs" },
    signatures: [{ title: "Pengirim", name: "ADI", sub: "Gudang" }, { title: "Penerima" }],
    ...overrides,
  };
}

describe("drawSuratJalanDoc", () => {
  it("menggambar kop, kotak info, baris grup, isi, total, tanda tangan dan footer", () => {
    const doc = fakeDoc();
    drawSuratJalanDoc(doc as never, spec() as never, logos);
    expect(doc.addImage).toHaveBeenCalledTimes(2);
    for (const t of [
      "SURAT JALAN",
      "Delivery Order",
      "KEPADA",
      "TOKO",
      "Tanggal",
      "D-01",
      "3 pcs",
      "MIDI",
      "GAMIS",
      "TOTAL",
      "Pengirim",
      "ADI",
      "Gudang",
      "Penerima",
      "(..............................)",
    ]) {
      expect(doc.texts).toContain(t);
    }
    expect(doc.texts).toContain("SJ-1 · Halaman 1 dari 1");
    expect(doc.addPage).not.toHaveBeenCalled();
  });

  it("judul, badge status, keterangan, stamp dan catatan bisa diatur", () => {
    const doc = fakeDoc();
    drawSuratJalanDoc(
      doc as never,
      spec({
        title: "JUDUL",
        subtitle: "Sub",
        badge: { label: "DISETUJUI", tone: "approved" },
        note: { title: "KETERANGAN", text: "Kiriman pagi" },
        stamp: "Disetujui oleh KASIR",
        remark: "Mohon cek",
      }) as never,
      logos,
    );
    for (const t of [
      "JUDUL",
      "Sub",
      "DISETUJUI",
      "KETERANGAN",
      "Kiriman pagi",
      "Disetujui oleh KASIR",
      "Mohon cek",
    ]) {
      expect(doc.texts).toContain(t);
    }
  });

  it("baris grup dgn kolom tambahan, ringkasan dan catatan kaki", () => {
    const doc = fakeDoc();
    drawSuratJalanDoc(
      doc as never,
      spec({
        rows: [{ group: "D-01", right: "3 pcs", extra: { size: "SERI" } }],
        summary: [
          { label: "Sudah dibayar", value: "-Rp 1", tone: "minus" },
          { label: "Total ditransfer", value: "Rp 2", tone: "strong" },
        ],
        footnotes: ["* Perkiraan."],
      }) as never,
      logos,
    );
    for (const t of [
      "SERI",
      "Sudah dibayar",
      "-Rp 1",
      "Total ditransfer",
      "Rp 2",
      "* Perkiraan.",
    ]) {
      expect(doc.texts).toContain(t);
    }
  });

  it("satu tanda tangan digambar di sisi kanan", () => {
    const doc = fakeDoc();
    drawSuratJalanDoc(
      doc as never,
      spec({ signatures: [{ title: "Hormat kami", name: "DEERA" }] }) as never,
      logos,
    );
    const call = doc.text.mock.calls.find((c) => c[0] === "Hormat kami");
    expect((call as any[])[1]).toBeGreaterThan(105);
  });

  it("badge dengan tone tidak dikenal tetap digambar", () => {
    const doc = fakeDoc();
    drawSuratJalanDoc(
      doc as never,
      spec({ badge: { label: "LAIN", tone: "x" } }) as never,
      undefined as never,
    );
    expect(doc.texts).toContain("LAIN");
  });

  it("tanpa logo memakai tulisan DEERA", () => {
    const doc = fakeDoc();
    drawSuratJalanDoc(doc as never, spec() as never, undefined as never);
    expect(doc.addImage).not.toHaveBeenCalled();
    expect(doc.texts).toContain("DEERA");
  });

  it("hanya logo gambar tetap menulis DEERA", () => {
    const doc = fakeDoc();
    drawSuratJalanDoc(doc as never, spec() as never, { mark: logos.mark, word: null });
    expect(doc.addImage).toHaveBeenCalledTimes(1);
    expect(doc.texts).toContain("DEERA");
  });

  it("baris banyak pindah halaman dan mengulang judul kolom", () => {
    const doc = fakeDoc();
    const rows = Array.from({ length: 60 }, (_, i) =>
      i % 10 === 0 ? { group: `G-${i}` } : { cells: { kode: `K-${i}`, size: "MIDI", qty: "1" } },
    );
    drawSuratJalanDoc(doc as never, spec({ rows, qtyKey: "tidak-ada" }) as never, logos);
    const pages = doc.getNumberOfPages();
    expect(pages).toBeGreaterThan(1);
    expect(doc.texts.filter((t) => t === "KODE").length).toBe(pages);
    expect(doc.texts).toContain(`SJ-1 · Halaman ${pages} dari ${pages}`);
  });

  it("tanda tangan pindah halaman kalau tidak muat", () => {
    const doc = fakeDoc();
    const rows = Array.from({ length: 20 }, (_, i) => ({
      cells: { kode: `K-${i}`, size: "M", qty: "1" },
    }));
    drawSuratJalanDoc(doc as never, spec({ rows, stamp: "s", remark: "r" }) as never, logos);
    expect(doc.addPage).toHaveBeenCalledTimes(1);
  });
});

describe("aksi PDF", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete (navigator as any).share;
    delete (navigator as any).canShare;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["png"], { type: "image/png" })),
    });
  });

  it("logo dimuat sebagai data URL", async () => {
    const l = await loadSuratJalanLogos();
    expect(fetch).toHaveBeenCalledWith(SURAT_JALAN_LOGOS.mark.src);
    expect(fetch).toHaveBeenCalledWith(SURAT_JALAN_LOGOS.word.src);
    expect(l.mark!.dataUrl).toMatch(/^data:image\/png;base64,/);
    expect(l.word).toMatchObject({ width: 720, height: 262 });
  });

  it("logo gagal dimuat tidak menggagalkan PDF", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce({ ok: false } as never)
      .mockRejectedValueOnce(new Error("offline"));
    expect(await loadSuratJalanLogos()).toEqual({ mark: null, word: null });
  });

  it("PDF A4 potret dan dikompres", async () => {
    await createSuratJalanPdf(spec() as never);
    expect(ctor).toHaveBeenCalledWith({
      unit: "mm",
      format: "a4",
      orientation: "portrait",
      compress: true,
    });
  });

  it("unduh menyimpan file", async () => {
    expect(await downloadSuratJalanPdf(spec() as never, "a.pdf")).toBe("downloaded");
    expect(save).toHaveBeenCalledWith("a.pdf");
  });

  it("bagikan lewat menu share", async () => {
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);
    expect(await shareSuratJalanPdf(spec() as never, "a.pdf", "teks")).toBe("shared");
    const arg = vi.mocked(navigator.share).mock.calls[0][0];
    expect(arg!.files![0]).toMatchObject({ name: "a.pdf", type: "application/pdf" });
    expect(arg).toMatchObject({ title: "Surat Jalan SJ-1", text: "teks" });
  });

  it("judul share bisa diganti", async () => {
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);
    await shareSuratJalanPdf(spec() as never, "a.pdf", "teks", "Invoice X");
    expect((vi.mocked(navigator.share).mock.calls[0]![0] as any).title).toBe("Invoice X");
  });

  it("batal share bukan error, error lain diteruskan", async () => {
    navigator.canShare = vi.fn().mockReturnValue(true);
    navigator.share = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error("x"), { name: "AbortError" }));
    expect(await shareSuratJalanPdf(spec() as never, "a.pdf", "t")).toBe("aborted");
    navigator.share = vi.fn().mockRejectedValue(new Error("rusak"));
    await expect(shareSuratJalanPdf(spec() as never, "a.pdf", "t")).rejects.toThrow("rusak");
  });

  it("tanpa menu share langsung diunduh", async () => {
    expect(await shareSuratJalanPdf(spec() as never, "a.pdf", "t")).toBe("downloaded");
    expect(save).toHaveBeenCalledWith("a.pdf");
  });
});

describe("fitText", () => {
  it("keeps short text as is", () => {
    const doc = fakeDoc();
    doc.setFontSize(13);
    expect(fitText(doc, "Vendor Tes", 80, 9)).toBe("Vendor Tes");
    expect(doc.getFontSize()).toBe(13);
  });

  it("shrinks the font first, then cuts long text so it stays inside its box", () => {
    const doc = fakeDoc();
    doc.setFontSize(13);
    const name = "Konveksi Ibu Siti Nurhaliza Kampung Cideng Gang Mawar";
    const out = fitText(doc, name, 79, 9);
    expect(doc.getFontSize()).toBe(9);
    expect(out.endsWith("…")).toBe(true);
    expect(doc.getTextWidth(out)).toBeLessThanOrEqual(79);
  });
});
