import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "a@b.com" } }),
}));

vi.mock("@deera/shared/lib/bepUtils", () => ({ localDateStr: () => "2026-12-14" }));

const mockCreateKasbon = vi.fn();
vi.mock("../hooks", () => ({
  useCreateCmtKasbon: () => ({ createKasbon: mockCreateKasbon, creating: false }),
}));

import KasbonVendorForm from "./KasbonVendorForm";

beforeEach(() => {
  vi.clearAllMocks();
  mockCreateKasbon.mockResolvedValue(undefined);
});

describe("KasbonVendorForm", () => {
  it("nama vendor sudah terisi dari kartu, tidak ada input nama vendor", () => {
    render(<KasbonVendorForm namaVendor="Pak Ebot" onDone={vi.fn()} />);
    expect(screen.getByText(/Kasbon baru · Pak Ebot/)).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Nama vendor")).toBeNull();
    expect(screen.getByLabelText("Tanggal kasbon")).toHaveValue("2026-12-14");
  });

  it("submit memanggil createKasbon dgn nama vendor kartu, lalu onDone", async () => {
    const onDone = vi.fn();
    render(<KasbonVendorForm namaVendor="Pak Ebot" onDone={onDone} />);
    fireEvent.change(screen.getByLabelText("Jumlah kasbon"), { target: { value: "75000" } });
    fireEvent.change(screen.getByPlaceholderText("Keterangan (opsional)"), {
      target: { value: "Beli benang" },
    });
    fireEvent.click(screen.getByText("Simpan Kasbon"));

    await vi.waitFor(() =>
      expect(mockCreateKasbon).toHaveBeenCalledWith({
        namaVendor: "Pak Ebot",
        tanggal: "2026-12-14",
        jumlah: "75000",
        keterangan: "Beli benang",
        user: { email: "a@b.com" },
      }),
    );
    expect(mockToast.success).toHaveBeenCalledWith("Kasbon Pak Ebot dicatat.");
    expect(onDone).toHaveBeenCalled();
  });

  it("gagal simpan -> toast.error, onDone tidak dipanggil", async () => {
    mockCreateKasbon.mockRejectedValueOnce(new Error("gagal jaringan"));
    const onDone = vi.fn();
    render(<KasbonVendorForm namaVendor="Pak Ebot" onDone={onDone} />);
    fireEvent.change(screen.getByLabelText("Jumlah kasbon"), { target: { value: "75000" } });
    fireEvent.click(screen.getByText("Simpan Kasbon"));

    await vi.waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menyimpan kasbon vendor"),
      ),
    );
    expect(onDone).not.toHaveBeenCalled();
  });

  it("tombol Batal memanggil onDone tanpa submit", () => {
    const onDone = vi.fn();
    render(<KasbonVendorForm namaVendor="Pak Ebot" onDone={onDone} />);
    fireEvent.click(screen.getByText("Batal"));
    expect(onDone).toHaveBeenCalled();
    expect(mockCreateKasbon).not.toHaveBeenCalled();
  });
});
