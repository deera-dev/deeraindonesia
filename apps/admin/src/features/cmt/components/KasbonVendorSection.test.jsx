import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "a@b.com" } }),
}));

const mockUseCmtKasbon = vi.fn();
const mockCreateKasbon = vi.fn();
const mockDeleteKasbon = vi.fn();
vi.mock("../hooks", () => ({
  useCmtKasbon: (...a) => mockUseCmtKasbon(...a),
  useCreateCmtKasbon: () => ({ createKasbon: mockCreateKasbon, creating: false }),
  useDeleteCmtKasbon: () => mockDeleteKasbon,
}));

import KasbonVendorSection from "./KasbonVendorSection";

const ROW = (o) => ({
  id: "kb1",
  nama_vendor: "Pak Erik",
  tanggal: "2026-12-01",
  jumlah: 50000,
  sisa: 50000,
  keterangan: null,
  status: "belum",
  ...o,
});

beforeEach(() => {
  vi.clearAllMocks();
  mockUseCmtKasbon.mockReturnValue({ rows: [], loading: false });
  mockCreateKasbon.mockResolvedValue(undefined);
  mockDeleteKasbon.mockResolvedValue(undefined);
});

describe("KasbonVendorSection", () => {
  it("tertutup secara default, tanpa badge jumlah kalau tidak ada outstanding", () => {
    render(<KasbonVendorSection />);
    expect(screen.getByText("Kasbon Vendor")).toBeInTheDocument();
    expect(screen.queryByText(/Belum ada kasbon vendor/)).toBeNull();
  });

  it("badge jumlah vendor outstanding muncul di judul", () => {
    mockUseCmtKasbon.mockReturnValue({ rows: [ROW({})], loading: false });
    render(<KasbonVendorSection />);
    expect(screen.getByText("Kasbon Vendor (1)")).toBeInTheDocument();
  });

  it("klik buka section -> loading tampil teks Memuat", () => {
    mockUseCmtKasbon.mockReturnValue({ rows: [], loading: true });
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/^Kasbon Vendor/));
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("kosong -> teks belum ada kasbon vendor", () => {
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/^Kasbon Vendor/));
    expect(screen.getByText("Belum ada kasbon vendor yang belum lunas.")).toBeInTheDocument();
  });

  it("menampilkan outstanding per vendor & daftar baris belum lunas dgn tombol Hapus", () => {
    mockUseCmtKasbon.mockReturnValue({
      rows: [ROW({ id: "kb1", keterangan: "Buat benang" }), ROW({ id: "kb2", nama_vendor: "Pak Wiwit", sisa: 20000 })],
      loading: false,
    });
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/Kasbon Vendor/));

    expect(screen.getByText("Pak Erik")).toBeInTheDocument();
    expect(screen.getByText("Pak Wiwit")).toBeInTheDocument();
    expect(screen.getByText(/Buat benang/)).toBeInTheDocument();
    expect(screen.getAllByText("Hapus")).toHaveLength(2);
  });

  it("vendor dgn kasbon lunas tidak masuk daftar outstanding", () => {
    mockUseCmtKasbon.mockReturnValue({ rows: [ROW({ status: "lunas", sisa: 0 })], loading: false });
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/^Kasbon Vendor/));
    expect(screen.getByText("Belum ada kasbon vendor yang belum lunas.")).toBeInTheDocument();
  });

  it("klik Hapus memanggil deleteKasbon dgn id baris", async () => {
    mockUseCmtKasbon.mockReturnValue({ rows: [ROW({})], loading: false });
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/^Kasbon Vendor/));
    fireEvent.click(screen.getByText("Hapus"));

    await vi.waitFor(() => expect(mockDeleteKasbon).toHaveBeenCalledWith("kb1"));
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("gagal hapus -> toast.error", async () => {
    mockUseCmtKasbon.mockReturnValue({ rows: [ROW({})], loading: false });
    mockDeleteKasbon.mockRejectedValueOnce(new Error("gagal jaringan"));
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/^Kasbon Vendor/));
    fireEvent.click(screen.getByText("Hapus"));

    await vi.waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(expect.stringContaining("gagal jaringan")),
    );
  });

  it("tombol + Kasbon Vendor membuka form input", () => {
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/^Kasbon Vendor/));
    fireEvent.click(screen.getByText("+ Kasbon Vendor"));
    expect(screen.getByPlaceholderText("Nama vendor")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Jumlah")).toBeInTheDocument();
  });

  it("submit form memanggil createKasbon dgn field terisi, lalu reset form", async () => {
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/^Kasbon Vendor/));
    fireEvent.click(screen.getByText("+ Kasbon Vendor"));

    fireEvent.change(screen.getByPlaceholderText("Nama vendor"), { target: { value: "Pak Erik" } });
    fireEvent.change(screen.getByPlaceholderText("Jumlah"), { target: { value: "50000" } });
    fireEvent.change(screen.getByPlaceholderText("Keterangan (opsional)"), {
      target: { value: "Buat benang" },
    });
    fireEvent.click(screen.getByText("Simpan Kasbon"));

    await vi.waitFor(() => expect(mockCreateKasbon).toHaveBeenCalled());
    expect(mockCreateKasbon).toHaveBeenCalledWith(
      expect.objectContaining({
        namaVendor: "Pak Erik",
        jumlah: "50000",
        keterangan: "Buat benang",
        user: { email: "a@b.com" },
      }),
    );
    expect(mockToast.success).toHaveBeenCalled();
    await vi.waitFor(() => expect(screen.queryByPlaceholderText("Nama vendor")).toBeNull());
  });

  it("gagal submit -> toast.error, form tetap terbuka", async () => {
    mockCreateKasbon.mockRejectedValueOnce(new Error("gagal jaringan"));
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/^Kasbon Vendor/));
    fireEvent.click(screen.getByText("+ Kasbon Vendor"));
    fireEvent.change(screen.getByPlaceholderText("Nama vendor"), { target: { value: "Pak Erik" } });
    fireEvent.change(screen.getByPlaceholderText("Jumlah"), { target: { value: "50000" } });
    fireEvent.click(screen.getByText("Simpan Kasbon"));

    await vi.waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(expect.stringContaining("gagal jaringan")),
    );
    expect(screen.getByPlaceholderText("Nama vendor")).toBeInTheDocument();
  });

  it("tombol Batal di form menutup form tanpa submit", () => {
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/^Kasbon Vendor/));
    fireEvent.click(screen.getByText("+ Kasbon Vendor"));
    fireEvent.click(screen.getByText("Batal"));
    expect(screen.queryByPlaceholderText("Nama vendor")).toBeNull();
    expect(mockCreateKasbon).not.toHaveBeenCalled();
  });
});
