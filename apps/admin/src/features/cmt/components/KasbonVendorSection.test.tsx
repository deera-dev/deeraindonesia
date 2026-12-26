import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

const mockUseCmtKasbon = vi.fn();
const mockDeleteKasbon = vi.fn();
vi.mock("../hooks", () => ({
  useCmtKasbon: (...a: any[]) => (mockUseCmtKasbon as any)(...a),
  useDeleteCmtKasbon: () => mockDeleteKasbon,
}));

import KasbonVendorSection from "./KasbonVendorSection";

const ROW = (o = {}) => ({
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
  mockDeleteKasbon.mockResolvedValue(undefined);
});

describe("KasbonVendorSection", () => {
  it("tidak tampil kalau tidak ada kasbon yang belum lunas", () => {
    const { container } = render(<KasbonVendorSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("tidak tampil saat masih memuat", () => {
    mockUseCmtKasbon.mockReturnValue({ rows: [ROW({})], loading: true });
    const { container } = render(<KasbonVendorSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("kasbon yang sudah lunas tidak membuat section tampil", () => {
    mockUseCmtKasbon.mockReturnValue({ rows: [ROW({ status: "lunas", sisa: 0 })], loading: false });
    const { container } = render(<KasbonVendorSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("judul memuat jumlah vendor yang punya kasbon belum lunas, tertutup default", () => {
    mockUseCmtKasbon.mockReturnValue({ rows: [ROW({})], loading: false });
    render(<KasbonVendorSection />);
    expect(screen.getByText("Kasbon Vendor Belum Lunas (1)")).toBeInTheDocument();
    expect(screen.queryByText("Hapus")).toBeNull();
  });

  it("tidak ada lagi form tambah kasbon di section ini", () => {
    mockUseCmtKasbon.mockReturnValue({ rows: [ROW({})], loading: false });
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/Kasbon Vendor Belum Lunas/));
    expect(screen.queryByText("+ Kasbon Vendor")).toBeNull();
    expect(screen.queryByPlaceholderText("Nama vendor")).toBeNull();
    expect(screen.getByText(/tombol "\+ Kasbon" di kartu vendor/)).toBeInTheDocument();
  });

  it("menampilkan outstanding per vendor & daftar baris belum lunas dgn tombol Hapus", () => {
    mockUseCmtKasbon.mockReturnValue({
      rows: [
        ROW({ id: "kb1", keterangan: "Buat benang" }),
        ROW({ id: "kb2", nama_vendor: "Pak Wiwit", sisa: 20000 }),
      ],
      loading: false,
    });
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/Kasbon Vendor Belum Lunas/));

    expect(screen.getByText("Pak Erik")).toBeInTheDocument();
    expect(screen.getByText("Pak Wiwit")).toBeInTheDocument();
    expect(screen.getByText(/Buat benang/)).toBeInTheDocument();
    expect(screen.getAllByText("Hapus")).toHaveLength(2);
  });

  it("klik Hapus memanggil deleteKasbon dgn id baris", async () => {
    mockUseCmtKasbon.mockReturnValue({ rows: [ROW({})], loading: false });
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/Kasbon Vendor Belum Lunas/));
    fireEvent.click(screen.getByText("Hapus"));

    await vi.waitFor(() => expect(mockDeleteKasbon).toHaveBeenCalledWith("kb1"));
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("gagal hapus -> toast.error", async () => {
    mockUseCmtKasbon.mockReturnValue({ rows: [ROW({})], loading: false });
    mockDeleteKasbon.mockRejectedValueOnce(new Error("gagal jaringan"));
    render(<KasbonVendorSection />);
    fireEvent.click(screen.getByText(/Kasbon Vendor Belum Lunas/));
    fireEvent.click(screen.getByText("Hapus"));

    await vi.waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menghapus kasbon vendor"),
      ),
    );
  });
});
