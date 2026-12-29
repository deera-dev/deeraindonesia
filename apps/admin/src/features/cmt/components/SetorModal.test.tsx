import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("@deera/shared/lib/bepUtils", () => ({ localDateStr: () => "2026-12-29" }));

const mockSetorKirim = vi.fn();
vi.mock("../hooks", () => ({
  useSetorKirimCmtJahit: () => ({ setorKirim: mockSetorKirim, submitting: false }),
}));

import SetorModal from "./SetorModal";

const GROUP = {
  kirimNo: "CMT-1",
  namaVendor: "Vendor A",
  rows: [
    { id: "r1", kode_produk: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 10, status: "dikirim" },
    { id: "r2", kode_produk: "D-01-OSK", size: "Gamis", warna: "MERAH", qty: 5, status: "dikirim" },
    { id: "r3", kode_produk: "D-01-OSK", size: "Midi", warna: "PUTIH", qty: 3, status: "selesai" },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockSetorKirim.mockResolvedValue(undefined);
});

describe("SetorModal", () => {
  it("hanya menampilkan baris berstatus dikirim utk dikoreksi, qty default = qty kirim", () => {
    render(<SetorModal group={GROUP as never} photoOf={() => null} onClose={vi.fn()} />);
    expect(screen.getByLabelText("Jumlah D-01-OSK HITAM Midi")).toHaveValue("10");
    expect(screen.getByLabelText("Jumlah D-01-OSK MERAH Gamis")).toHaveValue("5");
    expect(screen.queryByLabelText(/PUTIH/)).toBeNull();
  });

  it("submit mengirim itemsSetor dgn qty yg sudah dikoreksi", async () => {
    const onClose = vi.fn();
    render(<SetorModal group={GROUP as never} photoOf={() => null} onClose={onClose} />);
    fireEvent.change(screen.getByLabelText("Jumlah D-01-OSK HITAM Midi"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByText("Terima 14 dari 15 pcs"));

    await vi.waitFor(() => expect(mockSetorKirim).toHaveBeenCalled());
    const args = mockSetorKirim.mock.calls[0][0];
    expect(args.kirimNo).toBe("CMT-1");
    expect(args.tanggalSetor).toBe("2026-12-29");
    expect(args.catatan).toBe("");
    expect(args.itemsSetor).toEqual([
      { id: "r1", qtySetor: 9 },
      { id: "r2", qtySetor: 5 },
    ]);
    expect(mockToast.success).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("an emptied quantity counts as 0", async () => {
    render(<SetorModal group={GROUP as never} photoOf={() => null} onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Jumlah D-01-OSK HITAM Midi"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByText("Terima 5 dari 15 pcs"));
    await vi.waitFor(() => expect(mockSetorKirim).toHaveBeenCalled());
    expect(mockSetorKirim.mock.calls[0][0].itemsSetor[0]).toEqual({ id: "r1", qtySetor: 0 });
  });

  it("gagal submit -> toast.error", async () => {
    mockSetorKirim.mockRejectedValueOnce(new Error("gagal jaringan"));
    render(<SetorModal group={GROUP as never} photoOf={() => null} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText("Terima 15 dari 15 pcs"));
    await vi.waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menyimpan setoran CMT"),
      ),
    );
  });

  it("the close button calls onClose", () => {
    const onClose = vi.fn();
    render(<SetorModal group={GROUP as never} photoOf={() => null} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });
});
