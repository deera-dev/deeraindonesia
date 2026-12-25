import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../hooks", () => ({
  usePelanggan: vi.fn(() => ({
    pelanggan: [],
    loading: false,
    reload: vi.fn(),
  })),
  addPelanggan: vi.fn().mockResolvedValue({ id: "np1" }),
  updatePelanggan: vi.fn().mockResolvedValue(undefined),
  deletePelanggan: vi.fn().mockResolvedValue(undefined),
  searchPelanggan: vi.fn().mockResolvedValue([]),
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
  LOCATION_LABELS: {},
  getMarketLabel: (l) => l,
}));
vi.mock("../components/PelangganForm", () => ({
  default: ({ onSave, onCancel, saving }) => (
    <div data-testid="pelanggan-form">
      <button
        onClick={() =>
          Promise.resolve(onSave({ nama: "BUDI", no_hp: "081", alamat: "" })).catch(() => {})
        }
      >
        Simpan
      </button>
      <button onClick={onCancel}>Batal</button>
      {saving && <span>Menyimpan...</span>}
    </div>
  ),
}));
vi.mock("../components/PelangganRiwayatModal", () => ({
  default: ({ pelanggan, onClose }) => (
    <div data-testid="riwayat-modal">
      <span data-testid="riwayat-pelanggan-nama">{pelanggan?.nama}</span>
      <button onClick={onClose} data-testid="close-riwayat">
        Tutup
      </button>
    </div>
  ),
}));

import { toast } from "@deera/shared/features/toast/hooks";
import { addPelanggan, deletePelanggan, updatePelanggan, usePelanggan } from "../hooks";
import PelangganPage from "../pages/PelangganPage";

beforeEach(() => {
  vi.clearAllMocks();
  usePelanggan.mockReturnValue({ pelanggan: [], loading: false, reload: vi.fn() });
});

describe("PelangganPage", () => {
  it("shows empty message when no pelanggan", () => {
    render(<PelangganPage />);
    expect(screen.getByText("Belum ada pelanggan.")).toBeInTheDocument();
  });

  it("shows loading text when loading=true", () => {
    usePelanggan.mockReturnValue({ pelanggan: [], loading: true, reload: vi.fn() });
    render(<PelangganPage />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("renders pelanggan list", () => {
    usePelanggan.mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI", no_hp: "081" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    expect(screen.getByText("BUDI")).toBeInTheDocument();
  });

  it("shows add form when Tambah clicked", () => {
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    expect(screen.getByTestId("pelanggan-form")).toBeInTheDocument();
  });

  it("calls addPelanggan and hides form on save", async () => {
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(addPelanggan).toHaveBeenCalledWith({ nama: "BUDI", no_hp: "081", alamat: "" }),
    );
    await waitFor(() => expect(screen.queryByTestId("pelanggan-form")).not.toBeInTheDocument());
    expect(toast.success).toHaveBeenCalledWith("Pelanggan ditambahkan.");
  });

  it("keeps the form open when saving fails, so the form can show the error", async () => {
    addPelanggan.mockRejectedValueOnce(new Error("offline"));
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() => expect(addPelanggan).toHaveBeenCalled());
    expect(screen.getByTestId("pelanggan-form")).toBeInTheDocument();
  });

  it("shows a toast when delete fails", async () => {
    usePelanggan.mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI" }],
      loading: false,
      reload: vi.fn(),
    });
    deletePelanggan.mockRejectedValueOnce(new Error("Failed to fetch"));
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Hapus BUDI" }));
    fireEvent.click(screen.getByText("Ya, Hapus"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menghapus pelanggan"),
      ),
    );
  });

  it("hides form when Batal clicked", () => {
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    fireEvent.click(screen.getByText("Batal"));
    expect(screen.queryByTestId("pelanggan-form")).not.toBeInTheDocument();
  });

  it("shows edit form when Edit clicked", () => {
    usePelanggan.mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI", no_hp: "081" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Ubah BUDI" }));
    expect(screen.getByTestId("pelanggan-form")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Ubah Pelanggan" })).toBeInTheDocument();
  });

  it("calls updatePelanggan on edit save", async () => {
    usePelanggan.mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI", no_hp: "081" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Ubah BUDI" }));
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(updatePelanggan).toHaveBeenCalledWith("p1", {
        nama: "BUDI",
        no_hp: "081",
        alamat: "",
      }),
    );
  });

  it("shows delete confirm modal when × clicked", () => {
    usePelanggan.mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Hapus BUDI" }));
    expect(screen.getByText("Hapus pelanggan?")).toBeInTheDocument();
  });

  it("calls deletePelanggan when Ya Hapus clicked", async () => {
    usePelanggan.mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Hapus BUDI" }));
    fireEvent.click(screen.getByText("Ya, Hapus"));
    await waitFor(() => expect(deletePelanggan).toHaveBeenCalledWith("p1"));
  });

  it("closes delete modal when Batal clicked", () => {
    usePelanggan.mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Hapus BUDI" }));
    const buttons = screen.getAllByText("Batal");
    fireEvent.click(buttons[buttons.length - 1]);
    expect(screen.queryByText("Hapus pelanggan?")).not.toBeInTheDocument();
  });

  it("filters by search query", () => {
    usePelanggan.mockReturnValue({
      pelanggan: [
        { id: "p1", nama: "BUDI" },
        { id: "p2", nama: "SARI" },
      ],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.change(screen.getByLabelText("Cari pelanggan"), {
      target: { value: "budi" },
    });
    expect(screen.getByText("BUDI")).toBeInTheDocument();
    expect(screen.queryByText("SARI")).not.toBeInTheDocument();
  });

  it("shows not found message when search has no match", () => {
    usePelanggan.mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.change(screen.getByLabelText("Cari pelanggan"), {
      target: { value: "zzz" },
    });
    expect(screen.getByText("Pelanggan tidak ditemukan.")).toBeInTheDocument();
  });
});

describe("PelangganPage — riwayat pembelian", () => {
  it("opens riwayat modal when a pelanggan card is tapped", () => {
    usePelanggan.mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI", no_hp: "081" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.click(screen.getByText("Lihat riwayat belanja"));
    expect(screen.getByTestId("riwayat-modal")).toBeInTheDocument();
    expect(screen.getByTestId("riwayat-pelanggan-nama")).toHaveTextContent("BUDI");
  });

  it("closes riwayat modal when onClose fires", () => {
    usePelanggan.mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI", no_hp: "081" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.click(screen.getByText("Lihat riwayat belanja"));
    fireEvent.click(screen.getByTestId("close-riwayat"));
    expect(screen.queryByTestId("riwayat-modal")).not.toBeInTheDocument();
  });

  it("tapping the phone number does not open the riwayat modal", () => {
    usePelanggan.mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI", no_hp: "081" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    expect(screen.getByRole("link", { name: "Telepon 081" })).toHaveAttribute("href", "tel:081");
    fireEvent.click(screen.getByRole("link", { name: "Telepon 081" }));
    expect(screen.queryByTestId("riwayat-modal")).not.toBeInTheDocument();
  });
});
