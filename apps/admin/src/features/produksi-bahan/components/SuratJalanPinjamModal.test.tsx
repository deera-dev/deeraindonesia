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
vi.mock("@deera/shared/hooks/useBackButtonClose", () => ({ useBackButtonClose: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { error: (...a: any[]) => (toastError as any)(...a) },
}));

import SuratJalanPinjamModal from "./SuratJalanPinjamModal";

const baseItems = [
  {
    id: "abc123",
    tanggal: "2024-01-15",
    nama_pemberi: "Toko Kain ABC",
    nama_peminjam: "Deera",
    nama_bahan: "Wolfis",
    kode_bahan: "WLF-01",
    satuan: "yard",
    jumlah: 5,
    harga_satuan: 15000,
    total_harga: 75000,
    catatan: null,
    jatuh_tempo: "2024-05-15",
  },
  {
    id: "def456",
    tanggal: "2024-01-15",
    nama_pemberi: "Toko Kain ABC",
    nama_peminjam: "Deera",
    nama_bahan: "Sifon",
    kode_bahan: null,
    satuan: "meter",
    jumlah: 3,
    harga_satuan: 10000,
    total_harga: 30000,
    catatan: null,
    jatuh_tempo: "2024-05-15",
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  download.mockResolvedValue("downloaded");
  share.mockResolvedValue("shared");
});

describe("SuratJalanPinjamModal", () => {
  it("menampilkan judul, logo, pemberi, bahan, total dan nomor", () => {
    render(<SuratJalanPinjamModal items={baseItems as never} onClose={() => {}} />);
    expect(screen.getByText("Surat Jalan Pinjam Bahan")).toBeInTheDocument();
    expect(screen.getByAltText("DEERA")).toBeInTheDocument();
    expect(screen.getAllByText("TOKO KAIN ABC").length).toBeGreaterThan(0);
    expect(screen.getByText("WOLFIS")).toBeInTheDocument();
    expect(screen.getByText("SIFON")).toBeInTheDocument();
    expect(screen.getByText("WLF-01")).toBeInTheDocument();
    expect(screen.getByText("Rp 105.000")).toBeInTheDocument();
    expect(screen.getByText(/SJ-20240115-C123/)).toBeInTheDocument();
    expect(screen.getByText(/Tanggal:/)).toBeInTheDocument();
  });

  it("catatan hanya tampil kalau ada", () => {
    const { unmount } = render(
      <SuratJalanPinjamModal
        items={[{ ...baseItems[0], catatan: "Kembalikan Senin" } as never]}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText("Kembalikan Senin")).toBeInTheDocument();
    unmount();
    render(<SuratJalanPinjamModal items={[baseItems[0] as never]} onClose={() => {}} />);
    expect(screen.queryByText("CATATAN")).not.toBeInTheDocument();
  });

  it("tombol × dan latar memanggil onClose", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <SuratJalanPinjamModal items={baseItems as never} onClose={onClose} />,
    );
    await user.click(screen.getByLabelText("Tutup surat jalan"));
    await user.click(container.querySelector(".absolute.inset-0") as never);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("Unduh PDF memakai nomor surat sebagai nama file", async () => {
    const user = userEvent.setup();
    render(<SuratJalanPinjamModal items={baseItems as never} onClose={() => {}} />);
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(download).toHaveBeenCalledTimes(1));
    expect(download.mock.calls[0][1]).toBe("SJ-20240115-C123.pdf");
  });

  it("Bagikan PDF memanggil share", async () => {
    const user = userEvent.setup();
    render(<SuratJalanPinjamModal items={baseItems as never} onClose={() => {}} />);
    await user.click(screen.getByText("Bagikan PDF"));
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    expect(share.mock.calls[0][2]).toBe("Surat Jalan Pinjam Bahan\nSJ-20240115-C123");
  });

  it("gagal membuat PDF menampilkan pesan", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    download.mockRejectedValue(new Error("x"));
    const user = userEvent.setup();
    render(<SuratJalanPinjamModal items={baseItems as never} onClose={() => {}} />);
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(toastError).toHaveBeenCalled());
  });
});
