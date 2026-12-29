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
  default: ({ onSave, onCancel, onDelete, saving }) => (
    <div data-testid="pelanggan-form">
      <button
        onClick={() =>
          Promise.resolve(onSave({ nama: "BUDI", no_hp: "081", alamat: "" })).catch(() => {})
        }
      >
        Simpan
      </button>
      <button onClick={onCancel}>Batal</button>
      {onDelete && <button onClick={onDelete}>Hapus</button>}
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

function askDelete(nama: string) {
  fireEvent.click(screen.getByRole("button", { name: `Ubah ${nama}` }));
  fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePelanggan).mockReturnValue({ pelanggan: [], loading: false, reload: vi.fn() });
});

describe("PelangganPage", () => {
  it("shows empty message when no pelanggan", () => {
    render(<PelangganPage />);
    expect(screen.getByText("Belum ada pelanggan.")).toBeInTheDocument();
  });

  it("shows loading text when loading=true", () => {
    vi.mocked(usePelanggan).mockReturnValue({ pelanggan: [], loading: true, reload: vi.fn() });
    render(<PelangganPage />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("renders pelanggan list", () => {
    vi.mocked(usePelanggan).mockReturnValue({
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
    vi.mocked(addPelanggan).mockRejectedValueOnce(new Error("offline"));
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() => expect(addPelanggan).toHaveBeenCalled());
    expect(screen.getByTestId("pelanggan-form")).toBeInTheDocument();
  });

  it("shows a toast when delete fails", async () => {
    vi.mocked(usePelanggan).mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI" }],
      loading: false,
      reload: vi.fn(),
    });
    vi.mocked(deletePelanggan).mockRejectedValueOnce(new Error("Failed to fetch"));
    render(<PelangganPage />);
    askDelete("BUDI");
    fireEvent.click(screen.getByText("Ya, Hapus"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menghapus pelanggan"),
      ),
    );
  });

  it("has no delete button when adding", () => {
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    expect(screen.queryByRole("button", { name: "Hapus" })).not.toBeInTheDocument();
  });

  it("hides form when Batal clicked", () => {
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    fireEvent.click(screen.getByText("Batal"));
    expect(screen.queryByTestId("pelanggan-form")).not.toBeInTheDocument();
  });

  it("shows edit form when Edit clicked", () => {
    vi.mocked(usePelanggan).mockReturnValue({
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
    vi.mocked(usePelanggan).mockReturnValue({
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

  it("asks before deleting, from the edit form only", () => {
    vi.mocked(usePelanggan).mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    expect(screen.queryByRole("button", { name: /Hapus/ })).not.toBeInTheDocument();
    askDelete("BUDI");
    expect(screen.queryByTestId("pelanggan-form")).not.toBeInTheDocument();
    expect(screen.getByText("Hapus pelanggan?")).toBeInTheDocument();
  });

  it("calls deletePelanggan when Ya Hapus clicked", async () => {
    vi.mocked(usePelanggan).mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    askDelete("BUDI");
    fireEvent.click(screen.getByText("Ya, Hapus"));
    await waitFor(() => expect(deletePelanggan).toHaveBeenCalledWith("p1"));
  });

  it("closes delete modal when Batal clicked", () => {
    vi.mocked(usePelanggan).mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    askDelete("BUDI");
    const buttons = screen.getAllByText("Batal");
    fireEvent.click(buttons[buttons.length - 1]);
    expect(screen.queryByText("Hapus pelanggan?")).not.toBeInTheDocument();
  });

  it("filters by search query", () => {
    vi.mocked(usePelanggan).mockReturnValue({
      pelanggan: [
        { id: "p1", nama: "BUDI" },
        { id: "p2", nama: "SARI" },
      ],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.change(screen.getByLabelText("Cari nama atau no HP"), {
      target: { value: "budi" },
    });
    expect(screen.getByText("BUDI")).toBeInTheDocument();
    expect(screen.queryByText("SARI")).not.toBeInTheDocument();
  });

  it("shows not found message when search has no match", () => {
    vi.mocked(usePelanggan).mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.change(screen.getByLabelText("Cari nama atau no HP"), {
      target: { value: "zzz" },
    });
    expect(screen.getByText("Pelanggan tidak ditemukan.")).toBeInTheDocument();
  });
});

describe("PelangganPage — riwayat pembelian", () => {
  it("opens riwayat modal when a pelanggan card is tapped", () => {
    vi.mocked(usePelanggan).mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI", no_hp: "081" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.click(screen.getByText("BUDI"));
    expect(screen.getByTestId("riwayat-modal")).toBeInTheDocument();
    expect(screen.getByTestId("riwayat-pelanggan-nama")).toHaveTextContent("BUDI");
  });

  it("closes riwayat modal when onClose fires", () => {
    vi.mocked(usePelanggan).mockReturnValue({
      pelanggan: [{ id: "p1", nama: "BUDI", no_hp: "081" }],
      loading: false,
      reload: vi.fn(),
    });
    render(<PelangganPage />);
    fireEvent.click(screen.getByText("BUDI"));
    fireEvent.click(screen.getByTestId("close-riwayat"));
    expect(screen.queryByTestId("riwayat-modal")).not.toBeInTheDocument();
  });

  it("tapping the phone number does not open the riwayat modal", () => {
    vi.mocked(usePelanggan).mockReturnValue({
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
