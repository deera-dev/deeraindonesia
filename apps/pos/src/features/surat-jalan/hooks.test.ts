import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const download = vi.fn(() => Promise.resolve("downloaded"));
const share = vi.fn(() => Promise.resolve("shared"));
vi.mock("@deera/shared/lib/suratJalanPdf", () => ({
  SURAT_JALAN_LOGOS: { mark: { src: "/m.png" }, word: { src: "/w.png" } },
  downloadSuratJalanPdf: (...a: any[]) => (download as any)(...a),
  shareSuratJalanPdf: (...a: any[]) => (share as any)(...a),
  drawSuratJalanDoc: vi.fn(),
}));

import { downloadSuratJalan, shareSuratJalan, suratJalanLogoUrls, useSuratJalan } from "./hooks";

const data = {
  no: "SJ-1",
  buyer: "TOKO",
  hp: "",
  lokasi: "",
  staff: "",
  tanggal: "1 Januari 2026",
  total: 3,
  fileName: "Surat-Jalan-SJ-1.pdf",
  rows: [{ no: 1, kode: "A", size: "MIDI", qty: 3 }],
};

describe("surat jalan hooks", () => {
  beforeEach(() => vi.clearAllMocks());

  it("useSuratJalan menyusun data dari transaksi", () => {
    const sale = {
      created_at: "2026-12-20T03:00:00",
      items: [{ kode: "A", size: "Midi", qty: 2 }],
    };
    const { result } = renderHook(() => useSuratJalan(sale));
    expect(result.current.total).toBe(2);
  });

  it("alamat logo diteruskan dari shared", () => {
    expect(suratJalanLogoUrls).toEqual({ mark: "/m.png", word: "/w.png" });
  });

  it("unduh memakai nama file transaksi", async () => {
    expect(await downloadSuratJalan(data)).toBe("downloaded");
    expect((download.mock.calls[0] as any[])[0].no).toBe("SJ-1");
    expect((download.mock.calls[0] as any[])[1]).toBe("Surat-Jalan-SJ-1.pdf");
  });

  it("bagikan menyertakan teks ringkas", async () => {
    expect(await shareSuratJalan(data)).toBe("shared");
    expect((share.mock.calls[0] as any[])[2]).toBe("Surat Jalan SJ-1\nTOKO\nTotal: 3 pcs");
    await shareSuratJalan({ ...data, buyer: "" });
    expect((share.mock.calls[1] as any[])[2]).toBe("Surat Jalan SJ-1\nTotal: 3 pcs");
  });
});
