import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SuratJalanCmtModal from "./SuratJalanCmtModal";

vi.mock("html-to-image", () => ({
  toPng: vi.fn(),
}));

const pdfSaveMock = vi.fn();
const pdfOutputMock = vi.fn(() => new Blob(["pdf"], { type: "application/pdf" }));
const pdfAddImageMock = vi.fn();
vi.mock("jspdf", () => ({
  jsPDF: vi.fn().mockImplementation(function () {
    return {
      addImage: pdfAddImageMock,
      save: pdfSaveMock,
      output: pdfOutputMock,
    };
  }),
}));

import { toPng } from "html-to-image";

const GROUP = {
  kirimNo: "CMT-20261119-478",
  namaVendor: "Pak Gimung",
  tanggalKirim: "2026-11-19",
  estimasiSelesai: "2026-11-26",
  hargaUpah: 0,
  rows: [
    {
      id: "r1",
      kode_produk: "D-084-PRS",
      nama_produk: "Gamis A",
      size: "Midi",
      warna: "PUTIH",
      qty: 13,
      catatan: null,
    },
    {
      id: "r2",
      kode_produk: "D-084-PRS",
      nama_produk: "Gamis A",
      size: "Midi",
      warna: "PINK",
      qty: 11,
      catatan: null,
    },
    {
      id: "r3",
      kode_produk: "D-077-TEN",
      nama_produk: "Gamis B",
      size: "Midi",
      warna: "ABU",
      qty: 10,
      catatan: null,
    },
  ],
};

describe("SuratJalanCmtModal", () => {
  let onClose;
  beforeEach(() => {
    vi.clearAllMocks();
    onClose = vi.fn();
    toPng.mockResolvedValue("data:image/png;base64,TESTDATA");
  });

  afterEach(() => {
    try {
      Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
      Object.defineProperty(navigator, "canShare", { configurable: true, value: undefined });
    } catch (_) {}
  });

  it("group null -> tidak render apapun", () => {
    const { container } = render(<SuratJalanCmtModal group={null} onClose={onClose} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("menampilkan nomor kirim, vendor, tanggal, dan breakdown per kode", () => {
    render(<SuratJalanCmtModal group={GROUP} onClose={onClose} />);
    expect(screen.getAllByText("CMT-20261119-478").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Pak Gimung").length).toBeGreaterThan(0);
    expect(screen.getByText("D-084-PRS")).toBeInTheDocument();
    expect(screen.getByText("D-077-TEN")).toBeInTheDocument();
    expect(screen.getByText("PUTIH")).toBeInTheDocument();
    // total keseluruhan = 13+11+10 = 34
    expect(screen.getByText("34")).toBeInTheDocument();
  });

  it("area isi surat jalan memesan tempat scrollbar supaya skala pratinjau tidak goyang", () => {
    render(<SuratJalanCmtModal group={GROUP} onClose={vi.fn()} />);
    expect(document.getElementById("sj-cmt-body").className).toContain("[scrollbar-gutter:stable]");
  });

  it("estimasi selesai ditampilkan kalau ada", () => {
    render(<SuratJalanCmtModal group={GROUP} onClose={onClose} />);
    expect(screen.getByText(/Estimasi selesai/)).toBeInTheDocument();
  });

  it("tombol Tutup (header dan footer) memanggil onClose", async () => {
    const user = userEvent.setup();
    render(<SuratJalanCmtModal group={GROUP} onClose={onClose} />);
    await user.click(screen.getByText("Tutup"));
    expect(onClose).toHaveBeenCalled();
  });

  it("mengubah document.title otomatis jadi 'CMT [Vendor] - [semua kode] - Deera Indonesia' saat modal dibuka", () => {
    render(<SuratJalanCmtModal group={GROUP} onClose={onClose} />);
    expect(document.title).toBe("CMT Pak Gimung - D-084-PRS, D-077-TEN - Deera Indonesia");
  });

  it("mengembalikan document.title semula setelah modal ditutup/unmount", () => {
    document.title = "Admin - Deera Indonesia";
    const { unmount } = render(<SuratJalanCmtModal group={GROUP} onClose={onClose} />);
    expect(document.title).toBe("CMT Pak Gimung - D-084-PRS, D-077-TEN - Deera Indonesia");
    unmount();
    expect(document.title).toBe("Admin - Deera Indonesia");
  });

  it("tombol Unduh PDF memanggil toPng lalu jsPDF.save", async () => {
    const user = userEvent.setup();
    render(<SuratJalanCmtModal group={GROUP} onClose={onClose} />);
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(toPng).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(pdfAddImageMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(pdfSaveMock).toHaveBeenCalledTimes(1));
    expect(pdfSaveMock.mock.calls[0][0]).toBe(
      "CMT Pak Gimung - D-084-PRS D-077-TEN - Deera Indonesia.pdf",
    );
  });

  it("tombol Bagikan PDF pakai navigator.share saat tersedia", async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { configurable: true, value: shareMock });
    Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });

    const user = userEvent.setup();
    render(<SuratJalanCmtModal group={GROUP} onClose={onClose} />);
    await user.click(screen.getByText("Bagikan PDF"));
    await waitFor(() => expect(toPng).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(shareMock).toHaveBeenCalledTimes(1));
  });

  it("tombol Bagikan PDF fallback ke jsPDF.save saat navigator.share tidak ada", async () => {
    Object.defineProperty(navigator, "share", { configurable: true, value: undefined });

    const user = userEvent.setup();
    render(<SuratJalanCmtModal group={GROUP} onClose={onClose} />);
    await user.click(screen.getByText("Bagikan PDF"));
    await waitFor(() => expect(toPng).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(pdfSaveMock).toHaveBeenCalledTimes(1));
  });
});
