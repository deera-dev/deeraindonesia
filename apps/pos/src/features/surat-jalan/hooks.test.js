import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

const save = vi.fn();
const output = vi.fn(() => new Blob(["pdf"], { type: "application/pdf" }));
const ctor = vi.fn();
vi.mock("jspdf", () => ({
  jsPDF: class {
    constructor(opts) {
      ctor(opts);
      this.save = save;
      this.output = output;
    }
  },
}));
vi.mock("./pdf", () => ({ drawSuratJalan: (doc) => doc }));

import { useSuratJalan, createSuratJalanPdf, downloadSuratJalan, shareSuratJalan, loadLogos } from "./hooks";

const data = { no: "SJ-1", buyer: "TOKO", total: 3, fileName: "Surat-Jalan-SJ-1.pdf", rows: [] };

describe("surat jalan hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete navigator.share;
    delete navigator.canShare;
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(new Blob(["png"], { type: "image/png" })) });
  });

  it("logo dimuat sebagai data URL dengan ukuran asli", async () => {
    const logos = await loadLogos();
    expect(fetch).toHaveBeenCalledWith("/logo-sj.png");
    expect(fetch).toHaveBeenCalledWith("/logo-deera-sj.png");
    expect(logos.mark.dataUrl).toMatch(/^data:image\/png;base64,/);
    expect(logos.mark).toMatchObject({ width: 171, height: 240 });
    expect(logos.word).toMatchObject({ width: 720, height: 262 });
  });

  it("logo gagal dimuat tidak menggagalkan PDF", async () => {
    fetch.mockResolvedValueOnce({ ok: false }).mockRejectedValueOnce(new Error("offline"));
    expect(await loadLogos()).toEqual({ mark: null, word: null });
  });

  it("useSuratJalan menyusun data dari transaksi", () => {
    const sale = { created_at: "2026-12-20T03:00:00", items: [{ kode: "A", size: "Midi", qty: 2 }] };
    const { result } = renderHook(() => useSuratJalan(sale));
    expect(result.current.total).toBe(2);
    expect(result.current.rows[0].kode).toBe("A");
  });

  it("PDF dibuat ukuran A4 potret", async () => {
    await createSuratJalanPdf(data);
    expect(ctor).toHaveBeenCalledWith({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  });

  it("unduh menyimpan file dengan nama yang benar", async () => {
    expect(await downloadSuratJalan(data)).toBe("downloaded");
    expect(save).toHaveBeenCalledWith("Surat-Jalan-SJ-1.pdf");
  });

  it("bagikan lewat menu share kalau didukung", async () => {
    navigator.share = vi.fn().mockResolvedValue();
    navigator.canShare = vi.fn().mockReturnValue(true);
    expect(await shareSuratJalan(data)).toBe("shared");
    const arg = navigator.share.mock.calls[0][0];
    expect(arg.files[0].name).toBe("Surat-Jalan-SJ-1.pdf");
    expect(arg.files[0].type).toBe("application/pdf");
    expect(save).not.toHaveBeenCalled();
  });

  it("batal share tidak dianggap error", async () => {
    navigator.share = vi.fn().mockRejectedValue(Object.assign(new Error("x"), { name: "AbortError" }));
    navigator.canShare = vi.fn().mockReturnValue(true);
    expect(await shareSuratJalan(data)).toBe("aborted");
  });

  it("error share lain diteruskan", async () => {
    navigator.share = vi.fn().mockRejectedValue(new Error("rusak"));
    navigator.canShare = vi.fn().mockReturnValue(true);
    await expect(shareSuratJalan(data)).rejects.toThrow("rusak");
  });

  it("tanpa menu share langsung diunduh", async () => {
    expect(await shareSuratJalan(data)).toBe("downloaded");
    expect(save).toHaveBeenCalledWith("Surat-Jalan-SJ-1.pdf");
  });
});
