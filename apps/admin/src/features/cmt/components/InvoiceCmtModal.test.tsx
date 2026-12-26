import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const download = vi.fn();
const share = vi.fn();
const toastError = vi.fn();
vi.mock("@deera/shared/lib/suratJalanPdf", () => ({
  SURAT_JALAN_GREEN: "#1A472A",
  SURAT_JALAN_LOGOS: { mark: { src: "/m.png" }, word: { src: "/w.png" } },
  downloadSuratJalanPdf: (...a: any[]) => (download as any)(...a),
  shareSuratJalanPdf: (...a: any[]) => (share as any)(...a),
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { error: (...a: any[]) => (toastError as any)(...a) },
}));

import InvoiceCmtModal from "./InvoiceCmtModal";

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
  });

  it("group null -> tidak render apapun", () => {
    const { container } = render(<InvoiceCmtModal group={null} onClose={onClose} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("menampilkan nomor invoice, vendor, rincian, total upah, kasbon dipotong, total ditransfer", () => {
    render(
      <InvoiceCmtModal group={GROUP as never} kasbonRows={KASBON as never} onClose={onClose} />,
    );
    expect(screen.getAllByText(/INV-CMT-20261210-597/).length).toBeGreaterThan(0);
    expect(screen.getByText("Pak Ebot")).toBeInTheDocument();
    expect(screen.getByText("D-112-TEN")).toBeInTheDocument();
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    expect(screen.getByText(/25 pcs × Rp 26\.000/)).toBeInTheDocument();
    expect(screen.getAllByText("Rp 650.000").length).toBeGreaterThan(0);
    expect(screen.getByText("-Rp 100.000")).toBeInTheDocument();
    expect(screen.getByText("Total akan ditransfer")).toBeInTheDocument();
    expect(screen.getByText("Rp 550.000")).toBeInTheDocument();
    expect(screen.getByText("BELUM DIBAYAR")).toBeInTheDocument();
    expect(screen.queryByText(/perkiraan/)).toBeNull();
  });

  it("kasbon dipotong ditulis sebagai Sudah dibayar, tanpa kata kasbon", () => {
    render(
      <InvoiceCmtModal group={GROUP as never} kasbonRows={KASBON as never} onClose={onClose} />,
    );
    expect(screen.getByText("Sudah dibayar")).toBeInTheDocument();
    expect(screen.queryByText(/kasbon/i)).toBeNull();
    expect(screen.queryByText(/Sisa sudah dibayar/)).toBeNull();
  });

  it("sudah dibayar lebih besar dari upah -> sisanya tampil untuk invoice berikutnya", () => {
    const besar = [{ ...KASBON[0], sisa: 800000 }];
    render(
      <InvoiceCmtModal group={GROUP as never} kasbonRows={besar as never} onClose={onClose} />,
    );
    expect(
      screen.getByText("Sisa sudah dibayar: Rp 150.000 (dipotong di invoice berikutnya)"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/kasbon/i)).toBeNull();
  });

  it("area isi invoice memesan tempat scrollbar supaya skala pratinjau tidak goyang", () => {
    render(
      <InvoiceCmtModal group={GROUP as never} kasbonRows={KASBON as never} onClose={onClose} />,
    );
    expect(screen.getByTestId("invoice-cmt-body").className).toContain("[scrollbar-gutter:stable]");
  });

  it("tanpa kasbon -> tidak ada baris Sudah dibayar maupun sisanya, tidak ada kata kasbon", () => {
    render(<InvoiceCmtModal group={GROUP as never} kasbonRows={[]} onClose={onClose} />);
    expect(screen.queryByText("Sudah dibayar")).toBeNull();
    expect(screen.queryByText(/Sisa sudah dibayar/)).toBeNull();
    expect(screen.queryByText(/kasbon/i)).toBeNull();
  });

  it("sudah dibayar -> status LUNAS dan label Total ditransfer", () => {
    render(
      <InvoiceCmtModal
        group={{ ...GROUP, dibayarLangsungAt: "2026-12-14T03:00:00Z" } as never}
        kasbonRows={[]}
        dibayar
        onClose={onClose}
      />,
    );
    expect(screen.getByText("Total ditransfer")).toBeInTheDocument();
    expect(screen.getByText(/^LUNAS · 14 Desember 2026/)).toBeInTheDocument();
  });

  it("baris yang belum disetor diberi tanda perkiraan", () => {
    const g = {
      ...GROUP,
      rows: [{ ...GROUP.rows[0], qty_setor: null, status: "dikirim" }],
    };
    render(<InvoiceCmtModal group={g as never} kasbonRows={[]} onClose={onClose} />);
    expect(screen.getByText(/memakai jumlah kirim \(perkiraan\)/)).toBeInTheDocument();
  });

  it("mengubah document.title jadi nama invoice lalu mengembalikannya", () => {
    document.title = "Admin - Deera Indonesia";
    const { unmount } = render(<InvoiceCmtModal group={GROUP as never} onClose={onClose} />);
    expect(document.title).toBe("Invoice CMT Pak Ebot - D-112-TEN - Deera Indonesia");
    unmount();
    expect(document.title).toBe("Admin - Deera Indonesia");
  });

  it("tombol Tutup memanggil onClose", async () => {
    const user = userEvent.setup();
    render(<InvoiceCmtModal group={GROUP as never} onClose={onClose} />);
    await user.click(screen.getByText("Tutup"));
    expect(onClose).toHaveBeenCalled();
  });

  it("tombol Unduh PDF membuat PDF vektor dgn nama file invoice", async () => {
    const user = userEvent.setup();
    render(
      <InvoiceCmtModal group={GROUP as never} kasbonRows={KASBON as never} onClose={onClose} />,
    );
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(download).toHaveBeenCalledTimes(1));
    const [spec, fname] = download.mock.calls[0];
    expect(fname).toBe("Invoice CMT Pak Ebot - D-112-TEN - Deera Indonesia.pdf");
    expect(spec.title).toBe("INVOICE");
    expect(spec.no).toBe("INV-CMT-20261210-597");
    expect(spec.total.value).toBe("Rp 650.000");
  });

  it("tombol Bagikan PDF mengirim teks ringkas dan judul nama invoice", async () => {
    const user = userEvent.setup();
    render(
      <InvoiceCmtModal group={GROUP as never} kasbonRows={KASBON as never} onClose={onClose} />,
    );
    await user.click(screen.getByText("Bagikan PDF"));
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    const [, fname, text, title] = share.mock.calls[0];
    expect(fname).toBe("Invoice CMT Pak Ebot - D-112-TEN - Deera Indonesia.pdf");
    expect(text).toContain("Total ditransfer: Rp 550.000");
    expect(title).toBe("Invoice CMT Pak Ebot - D-112-TEN - Deera Indonesia");
  });

  it("PDF gagal dibuat -> muncul pesan error", async () => {
    download.mockRejectedValueOnce(new Error("x"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    render(<InvoiceCmtModal group={GROUP as never} onClose={onClose} />);
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(toastError).toHaveBeenCalled());
  });
});
