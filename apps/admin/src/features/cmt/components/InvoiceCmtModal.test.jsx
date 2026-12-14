import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import InvoiceCmtModal from "./InvoiceCmtModal";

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
  kirimNo: "CMT-20261210-597",
  namaVendor: "Pak Ebot",
  tanggalKirim: "2026-12-10",
  tanggalSetor: "2026-12-13",
  hargaUpah: 26000,
  rows: [
    {
      id: "r1",
      kode_produk: "D-112-TEN",
      size: "Midi",
      warna: "HITAM",
      qty: 14,
      qty_setor: 14,
      status: "setor",
      catatan: null,
    },
    {
      id: "r2",
      kode_produk: "D-112-TEN",
      size: "Midi",
      warna: "PUTIH",
      qty: 12,
      qty_setor: 11,
      status: "setor",
      catatan: null,
    },
  ],
};

const KASBON = [{ nama_vendor: "Pak Ebot", sisa: 100000, status: "belum", riwayat_potongan: [] }];

describe("InvoiceCmtModal", () => {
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
    const { container } = render(<InvoiceCmtModal group={null} onClose={onClose} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("menampilkan nomor invoice, vendor, rincian, total upah, kasbon dipotong, total ditransfer", () => {
    render(<InvoiceCmtModal group={GROUP} kasbonRows={KASBON} onClose={onClose} />);
    expect(screen.getAllByText("INV-CMT-20261210-597").length).toBeGreaterThan(0);
    expect(screen.getByText("Pak Ebot")).toBeInTheDocument();
    expect(screen.getByText("D-112-TEN")).toBeInTheDocument();
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    expect(screen.getByText(/25 pcs × Rp 26\.000/)).toBeInTheDocument();
    expect(screen.getAllByText("Rp 650.000").length).toBeGreaterThan(0);
    expect(screen.getByText("-Rp 100.000")).toBeInTheDocument();
    expect(screen.getByText("Total akan ditransfer")).toBeInTheDocument();
    expect(screen.getByText("Rp 550.000")).toBeInTheDocument();
    expect(screen.getByText("Belum dibayar")).toBeInTheDocument();
    expect(screen.queryByText(/perkiraan/)).toBeNull();
  });

  it("kasbon dipotong ditulis sebagai Sudah dibayar, tanpa kata kasbon", () => {
    render(<InvoiceCmtModal group={GROUP} kasbonRows={KASBON} onClose={onClose} />);
    expect(screen.getByText("Sudah dibayar")).toBeInTheDocument();
    expect(screen.queryByText(/kasbon/i)).toBeNull();
    expect(screen.queryByText("Sisa sudah dibayar")).toBeNull();
  });

  it("sudah dibayar lebih besar dari upah -> sisanya tampil untuk invoice berikutnya", () => {
    const besar = [{ ...KASBON[0], sisa: 800000 }];
    render(<InvoiceCmtModal group={GROUP} kasbonRows={besar} onClose={onClose} />);
    expect(screen.getByText("Sisa sudah dibayar")).toBeInTheDocument();
    expect(screen.getByText("Rp 150.000")).toBeInTheDocument();
    expect(screen.getByText("dipotong di invoice berikutnya")).toBeInTheDocument();
    expect(screen.queryByText(/kasbon/i)).toBeNull();
  });

  it("area isi invoice memesan tempat scrollbar supaya skala pratinjau tidak goyang", () => {
    render(<InvoiceCmtModal group={GROUP} kasbonRows={KASBON} onClose={onClose} />);
    expect(screen.getByTestId("invoice-cmt-body").className).toContain("[scrollbar-gutter:stable]");
  });

  it("tanpa kasbon -> tidak ada baris Sudah dibayar maupun sisanya, tidak ada kata kasbon", () => {
    render(<InvoiceCmtModal group={GROUP} kasbonRows={[]} onClose={onClose} />);
    expect(screen.queryByText("Sudah dibayar")).toBeNull();
    expect(screen.queryByText("Sisa sudah dibayar")).toBeNull();
    expect(screen.queryByText(/kasbon/i)).toBeNull();
  });

  it("sudah dibayar -> status LUNAS dan label Total ditransfer", () => {
    render(
      <InvoiceCmtModal
        group={{ ...GROUP, dibayarLangsungAt: "2026-12-14T03:00:00Z" }}
        kasbonRows={[]}
        dibayar
        onClose={onClose}
      />,
    );
    expect(screen.getByText("Total ditransfer")).toBeInTheDocument();
    expect(screen.getByText(/^LUNAS/)).toBeInTheDocument();
  });

  it("baris yang belum disetor diberi tanda perkiraan", () => {
    const g = {
      ...GROUP,
      rows: [{ ...GROUP.rows[0], qty_setor: null, status: "dikirim" }],
    };
    render(<InvoiceCmtModal group={g} kasbonRows={[]} onClose={onClose} />);
    expect(screen.getByText(/memakai jumlah kirim \(perkiraan\)/)).toBeInTheDocument();
  });

  it("mengubah document.title jadi nama invoice lalu mengembalikannya", () => {
    document.title = "Admin - Deera Indonesia";
    const { unmount } = render(<InvoiceCmtModal group={GROUP} onClose={onClose} />);
    expect(document.title).toBe("Invoice CMT Pak Ebot - D-112-TEN - Deera Indonesia");
    unmount();
    expect(document.title).toBe("Admin - Deera Indonesia");
  });

  it("tombol Tutup memanggil onClose", async () => {
    const user = userEvent.setup();
    render(<InvoiceCmtModal group={GROUP} onClose={onClose} />);
    await user.click(screen.getByText("Tutup"));
    expect(onClose).toHaveBeenCalled();
  });

  it("tombol Unduh PDF memanggil toPng lalu jsPDF.save dgn nama file invoice", async () => {
    const user = userEvent.setup();
    render(<InvoiceCmtModal group={GROUP} onClose={onClose} />);
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(pdfSaveMock).toHaveBeenCalledTimes(1));
    expect(toPng).toHaveBeenCalledTimes(1);
    expect(pdfAddImageMock).toHaveBeenCalledTimes(1);
    expect(pdfSaveMock.mock.calls[0][0]).toBe(
      "Invoice CMT Pak Ebot - D-112-TEN - Deera Indonesia.pdf",
    );
  });

  it("tombol Bagikan PDF pakai navigator.share saat tersedia", async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { configurable: true, value: shareMock });
    Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });

    const user = userEvent.setup();
    render(<InvoiceCmtModal group={GROUP} kasbonRows={KASBON} onClose={onClose} />);
    await user.click(screen.getByText("Bagikan PDF"));
    await waitFor(() => expect(shareMock).toHaveBeenCalledTimes(1));
    expect(shareMock.mock.calls[0][0].text).toContain("Total ditransfer: Rp 550.000");
  });

  it("tombol Bagikan PDF fallback ke jsPDF.save saat navigator.share tidak ada", async () => {
    Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
    const user = userEvent.setup();
    render(<InvoiceCmtModal group={GROUP} onClose={onClose} />);
    await user.click(screen.getByText("Bagikan PDF"));
    await waitFor(() => expect(pdfSaveMock).toHaveBeenCalledTimes(1));
  });
});
