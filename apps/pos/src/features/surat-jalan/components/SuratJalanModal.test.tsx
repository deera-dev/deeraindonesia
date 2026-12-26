import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const download = vi.fn();
const share = vi.fn();
const toastError = vi.fn();
vi.mock("@deera/shared/hooks/useBackButtonClose", () => ({ useBackButtonClose: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { error: (...a: any[]) => (toastError as any)(...a) },
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    useSuratJalan: (sale: any) => (utils as any).buildSuratJalanData(sale),
    downloadSuratJalan: (...a: any[]) => (download as any)(...a),
    shareSuratJalan: (...a: any[]) => (share as any)(...a),
    suratJalanLogoUrls: { mark: "/mark.png", word: "/word.png" },
  };
});

import SuratJalanModal from "./SuratJalanModal";

const sale = {
  id: "ab12",
  created_at: "2026-12-20T03:00:00",
  buyer_name: "Toko Sinar",
  location: "gudang",
  items: [
    { kode: "D-07-OSK", size: "Midi", harga: 100000, qty: 2 },
    { kode: "D-82-SFN", size: "Gamis", harga: 150000, qty: 3 },
  ],
};

describe("SuratJalanModal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("pratinjau berisi nomor urut, kode, jumlah, total, tanpa harga", () => {
    render(<SuratJalanModal sale={sale} onClose={vi.fn()} />);
    const preview = screen.getByTestId("surat-jalan-preview");
    expect(preview).toHaveTextContent("D-07-OSK");
    expect(preview).toHaveTextContent("D-82-SFN");
    expect(preview).toHaveTextContent("TOKO SINAR");
    expect(preview).toHaveTextContent("5 pcs");
    expect(preview).toHaveTextContent("SJ-20261220-AB12");
    expect(preview.textContent).not.toMatch(/Rp|100000|150\.000/);
  });

  it("tombol Unduh PDF dan Bagikan PDF memanggil aksi", async () => {
    download.mockResolvedValue("downloaded");
    share.mockResolvedValue("shared");
    render(<SuratJalanModal sale={sale} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(download).toHaveBeenCalledTimes(1));
    expect(download.mock.calls[0][0].total).toBe(5);
    await waitFor(() => expect(screen.getByText("Bagikan PDF")).not.toBeDisabled());
    fireEvent.click(screen.getByText("Bagikan PDF"));
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
  });

  it("gagal membuat PDF menampilkan pesan", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    download.mockRejectedValue(new Error("x"));
    render(<SuratJalanModal sale={sale} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(toastError).toHaveBeenCalled());
  });

  it("tombol dimatikan kalau tidak ada barang", () => {
    render(<SuratJalanModal sale={{ ...sale, items: [] }} onClose={vi.fn()} />);
    expect(screen.getByText("Unduh PDF")).toBeDisabled();
    expect(screen.getByText("Bagikan PDF")).toBeDisabled();
  });

  it("tombol tutup memanggil onClose", () => {
    const onClose = vi.fn();
    render(<SuratJalanModal sale={sale} onClose={onClose} />);
    fireEvent.click(screen.getByLabelText("Tutup"));
    expect(onClose).toHaveBeenCalled();
  });
});
