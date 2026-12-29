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

    expect(screen.getByText(/dicatat sebagai: Sedang dikunjungi/)).toBeInTheDocument();
    expect(screen.getByText(/Dipilih oleh Denny/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tertarik" }));
    fireEvent.change(screen.getByPlaceholderText(/ketemu pemilik/), {
      target: { value: "Ambil 2 seri" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Permintaan toko" }));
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

  function setup(row: object) {
    const onSave = vi.fn().mockResolvedValue({});
    render(
      <KunjunganModal
        row={row as never}
        toko={toko as never}
        onSave={onSave}
        saving={false}
        onClose={vi.fn()}
      />,
    );
    const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    return { onSave, tap };
  }
  const RENCANA = { id: "k1", toko_id: "t1", status: "rencana", hasil: null, kesan: null };

  it.each([
    ["Tertarik", { status: "selesai", hasil: "", request: "", kesan: "tertarik" }],
    ["Belum tertarik", { status: "selesai", hasil: "", request: "", kesan: "belum_tertarik" }],
    [
      "Tutup, balik lagi",
      { status: "rencana", hasil: "Tutup, balik lagi", request: "", kesan: "" },
    ],
  ])("%s: dua tap di layar ini, jawaban lalu Simpan", async (label, patch) => {
    const { onSave, tap } = setup(RENCANA);
    tap(label);
    expect(screen.getByRole("button", { name: label })).toHaveAttribute("aria-pressed", "true");
    tap("Simpan Catatan");
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(RENCANA, patch));
  });

  it("tanpa memilih jawaban tetap tercatat Sedang dikunjungi, seperti sebelumnya", async () => {
    const { onSave, tap } = setup(RENCANA);
    tap("Simpan Catatan");
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(RENCANA, {
        status: "berlangsung",
        hasil: "",
        request: "",
        kesan: "",
      }),
    );
  });

  it("ganti jawaban ke Tutup mengembalikan kesan yang lama dan menjaga tulisan sendiri", async () => {
    const { onSave, tap } = setup(RENCANA);
    tap("Tertarik");
    fireEvent.change(screen.getByLabelText("Apa yang terjadi"), {
      target: { value: "Buka lagi jam 3" },
    });
    tap("Tutup, balik lagi");
    tap("Simpan Catatan");
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(RENCANA, {
        status: "rencana",
        hasil: "Tutup, balik lagi. Buka lagi jam 3",
        request: "",
        kesan: "",
      }),
    );
  });

  it("status Batal dan kesan Belum tahu masih bisa dipilih", async () => {
    const row = { ...RENCANA, status: "selesai", kesan: "tertarik" };
    const { onSave, tap } = setup(row);
    expect(screen.getByRole("button", { name: "Tertarik" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    tap("Status lain dan info toko");
    tap("Batal");
    tap("Belum tahu");
    tap("Simpan Catatan");
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(row, {
        status: "batal",
        hasil: "",
        request: "",
        kesan: "",
      }),
    );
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
