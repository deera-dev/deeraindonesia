import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("@deera/shared/hooks/useBackButtonClose", () => ({ useBackButtonClose: vi.fn() }));

const mockUpdateKirim = vi.fn();
const mockSaveVendor = vi.fn();
vi.mock("../hooks", () => ({
  useCmtVendors: () => ({
    vendors: [
      { nama: "Pak Ebot", lokasi: "Cideng" },
      { nama: "Bu Ani", lokasi: null },
    ],
    loading: false,
  }),
  useUpdateKirimCmtJahit: () => ({ updateKirim: mockUpdateKirim, saving: false }),
  useSaveCmtVendor: () => ({ saveVendor: mockSaveVendor, saving: false }),
}));

import EditKirimModal from "./EditKirimModal";

const GROUP = {
  kirimNo: "CMT-1",
  namaVendor: "Pak Ebot",
  tanggalKirim: "2026-12-10",
  estimasiSelesai: "2026-12-20",
  rows: [{ id: "r1", catatan: "lama" }],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockUpdateKirim.mockResolvedValue(undefined);
  mockSaveVendor.mockResolvedValue(undefined);
});

describe("EditKirimModal", () => {
  it("form terisi dari kiriman + lokasi vendor tersimpan", () => {
    render(<EditKirimModal group={GROUP as never} onClose={vi.fn()} />);
    expect(screen.getByText("Edit Kiriman CMT-1")).toBeInTheDocument();
    expect(screen.getByLabelText("Nama Vendor *")).toHaveValue("Pak Ebot");
    expect(screen.getByLabelText("Lokasi Vendor (info internal, tidak dicetak)")).toHaveValue(
      "Cideng",
    );
    expect(screen.getByLabelText("Tgl Kirim *")).toHaveValue("2026-12-10");
    expect(screen.getByDisplayValue("lama")).toBeInTheDocument();
  });

  it("simpan -> update kiriman, simpan vendor + lokasi, lalu tutup", async () => {
    const onClose = vi.fn();
    render(<EditKirimModal group={GROUP as never} onClose={onClose} />);
    fireEvent.change(screen.getByLabelText("Nama Vendor *"), { target: { value: "bu ani" } });
    fireEvent.change(screen.getByLabelText("Lokasi Vendor (info internal, tidak dicetak)"), {
      target: { value: "Tegal" },
    });
    fireEvent.change(screen.getByLabelText("Tgl Kirim *"), { target: { value: "2026-12-11" } });
    fireEvent.submit(screen.getByLabelText("Nama Vendor *").closest("form")!);

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mockUpdateKirim).toHaveBeenCalledWith({
      kirimNo: "CMT-1",
      namaVendor: "Bu Ani",
      tanggalKirim: "2026-12-11",
      estimasiSelesai: "2026-12-20",
      catatan: "lama",
    });
    expect(mockSaveVendor).toHaveBeenCalledWith({ nama: "Bu Ani", lokasi: "Tegal" });
    expect(mockToast.success).toHaveBeenCalledWith("Kiriman diperbarui.");
  });

  it("update gagal -> toast error, vendor tidak disimpan, modal tetap terbuka", async () => {
    mockUpdateKirim.mockRejectedValue(new Error("boom"));
    const onClose = vi.fn();
    render(<EditKirimModal group={GROUP as never} onClose={onClose} />);
    fireEvent.submit(screen.getByLabelText("Nama Vendor *").closest("form")!);

    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menyimpan perubahan pengiriman"),
      ),
    );
    expect(mockSaveVendor).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("lokasi gagal tersimpan -> kiriman tetap tersimpan, ada peringatan", async () => {
    mockSaveVendor.mockRejectedValue(new Error("no table"));
    const onClose = vi.fn();
    render(<EditKirimModal group={GROUP as never} onClose={onClose} />);
    fireEvent.submit(screen.getByLabelText("Nama Vendor *").closest("form")!);

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mockToast.error).toHaveBeenCalledWith(
      "Kiriman diperbarui, tapi lokasi vendor belum tersimpan.",
    );
  });
});
