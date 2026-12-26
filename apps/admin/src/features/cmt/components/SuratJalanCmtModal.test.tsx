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

import SuratJalanCmtModal from "./SuratJalanCmtModal";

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
    download.mockResolvedValue("downloaded");
    share.mockResolvedValue("shared");
  });

  it("group null -> tidak render apapun", () => {
    const { container } = render(<SuratJalanCmtModal group={null} onClose={onClose} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("menampilkan logo, nomor kirim, vendor, breakdown per kode dan total", () => {
    render(<SuratJalanCmtModal group={GROUP as never} onClose={onClose} />);
    expect(screen.getByAltText("DEERA")).toBeInTheDocument();
    expect(screen.getAllByText(/CMT-20261119-478/).length).toBeGreaterThan(0);
    expect(screen.getByText("Pak Gimung")).toBeInTheDocument();
    expect(screen.getByText("D-084-PRS")).toBeInTheDocument();
    expect(screen.getByText("D-077-TEN")).toBeInTheDocument();
    expect(screen.getByText("PUTIH")).toBeInTheDocument();
    expect(screen.getByText("24 pcs")).toBeInTheDocument();
    expect(screen.getByText("34 pcs")).toBeInTheDocument();
  });

  it("estimasi selesai ditampilkan kalau ada", () => {
    render(<SuratJalanCmtModal group={GROUP as never} onClose={onClose} />);
    expect(screen.getByText(/Estimasi selesai/)).toBeInTheDocument();
  });

  it("tombol tutup memanggil onClose", async () => {
    const user = userEvent.setup();
    render(<SuratJalanCmtModal group={GROUP as never} onClose={onClose} />);
    await user.click(screen.getByText("Tutup"));
    await user.click(screen.getByLabelText("Tutup surat jalan"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("mengubah document.title otomatis jadi 'CMT [Vendor] - [semua kode] - Deera Indonesia' saat modal dibuka", () => {
    render(<SuratJalanCmtModal group={GROUP as never} onClose={onClose} />);
    expect(document.title).toBe("CMT Pak Gimung - D-084-PRS, D-077-TEN - Deera Indonesia");
  });

  it("mengembalikan document.title semula setelah modal ditutup/unmount", () => {
    document.title = "Admin - Deera Indonesia";
    const { unmount } = render(<SuratJalanCmtModal group={GROUP as never} onClose={onClose} />);
    unmount();
    expect(document.title).toBe("Admin - Deera Indonesia");
  });

  it("tombol Unduh PDF membuat PDF A4 dengan nama file dari vendor dan kode", async () => {
    const user = userEvent.setup();
    render(<SuratJalanCmtModal group={GROUP as never} onClose={onClose} />);
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(download).toHaveBeenCalledTimes(1));
    expect(download.mock.calls[0][0].no).toBe("CMT-20261119-478");
    expect(download.mock.calls[0][1]).toBe(
      "CMT Pak Gimung - D-084-PRS D-077-TEN - Deera Indonesia.pdf",
    );
  });

  it("tombol Bagikan PDF mengirim teks ringkas", async () => {
    const user = userEvent.setup();
    render(<SuratJalanCmtModal group={GROUP as never} onClose={onClose} />);
    await user.click(screen.getByText("Bagikan PDF"));
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    expect(share.mock.calls[0][2]).toBe(
      "Surat Jalan CMT\nCMT-20261119-478\nVendor: Pak Gimung\nTotal: 34 pcs",
    );
  });

  it("gagal membuat PDF menampilkan pesan", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    download.mockRejectedValue(new Error("x"));
    const user = userEvent.setup();
    render(<SuratJalanCmtModal group={GROUP as never} onClose={onClose} />);
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(toastError).toHaveBeenCalled());
  });

  it("nama vendor kosong tetap bisa dibuat file", async () => {
    const user = userEvent.setup();
    render(
      <SuratJalanCmtModal
        group={{ ...GROUP, namaVendor: "", rows: [] } as never}
        onClose={onClose}
      />,
    );
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(download).toHaveBeenCalled());
    expect(download.mock.calls[0][1]).toBe("CMT - Deera Indonesia.pdf");
  });
});
