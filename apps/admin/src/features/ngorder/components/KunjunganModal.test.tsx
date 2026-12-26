import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));
vi.mock("../hooks", async () => ({
  ...(await vi.importActual<Record<string, unknown>>("../utils")),
}));

import KunjunganModal from "./KunjunganModal";

const toko = { id: "t1", nama: "Toko A", daerah: "TEGAL" };

describe("KunjunganModal", () => {
  it("mengisi feedback kunjungan lalu menyimpan status, hasil, request, kesan", async () => {
    const onSave = vi.fn().mockResolvedValue({});
    const onClose = vi.fn();
    const row = { id: "k1", toko_id: "t1", status: "rencana", dipilih_oleh_nama: "Denny" };
    render(
      <KunjunganModal
        row={row as never}
        toko={toko as never}
        onSave={onSave}
        saving={false}
        onClose={onClose}
      />,
    );

    expect(screen.getByRole("button", { name: "Sedang dikunjungi" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText(/Dipilih oleh Denny/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Selesai" }));
    fireEvent.click(screen.getByRole("button", { name: "Tertarik" }));
    fireEvent.change(screen.getByPlaceholderText(/ketemu pemilik/), {
      target: { value: "Ambil 2 seri" },
    });
    fireEvent.change(screen.getByPlaceholderText(/warna maroon/), {
      target: { value: "Size jumbo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Catatan" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(onSave).toHaveBeenCalledWith(row, {
      status: "selesai",
      hasil: "Ambil 2 seri",
      request: "Size jumbo",
      kesan: "tertarik",
    });
  });

  it("gagal simpan → modal tetap terbuka", async () => {
    const onSave = vi.fn().mockRejectedValue(new Error("x"));
    const onClose = vi.fn();
    render(
      <KunjunganModal
        row={{ id: "k1", status: "berlangsung" } as never}
        toko={toko as never}
        onSave={onSave}
        saving={false}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Simpan Catatan" }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onClose).not.toHaveBeenCalled();
  });

  it("tampil sebagai Modal Aurum dan Tutup memanggil onClose", () => {
    const onClose = vi.fn();
    const row = { id: "k1", toko_id: "t1", status: "berlangsung" };
    render(
      <KunjunganModal
        row={row as never}
        toko={toko as never}
        onSave={vi.fn()}
        saving={false}
        onClose={onClose}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Toko A" })).toBeInTheDocument();
    expect(screen.getByText("TEGAL")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });
});
