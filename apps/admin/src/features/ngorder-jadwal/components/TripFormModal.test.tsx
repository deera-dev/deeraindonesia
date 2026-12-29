import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createMock = vi.fn();
vi.mock("../hooks", async () => ({
  ...(await vi.importActual<Record<string, unknown>>("../utils")),
  useCreateTripMutation: () => ({ mutateAsync: createMock, isPending: false }),
  useUpdateTripMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

const { default: TripFormModal } = await import("./TripFormModal");

beforeEach(() => vi.clearAllMocks());

describe("TripFormModal", () => {
  it("validasi nama lalu simpan lewat tombol di footer Modal Aurum", async () => {
    createMock.mockResolvedValue({ id: "t9" });
    const onClose = vi.fn();
    const onSaved = vi.fn();
    render(<TripFormModal defaultDate="2026-12-28" onClose={onClose} onSaved={onSaved} />);
    expect(screen.getByRole("dialog", { name: "Buat Jadwal" })).toBeInTheDocument();

    expect(screen.queryByRole("group", { name: "Status" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Simpan Jadwal" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Nama jadwal wajib diisi.");
    expect(createMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText(/Ngorder Pantura/), {
      target: { value: "Ngorder Pantura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Jadwal" }));
    await waitFor(() => expect(createMock).toHaveBeenCalled());
    expect(createMock.mock.calls[0][0]).toMatchObject({
      nama: "Ngorder Pantura",
      tanggal_mulai: "2026-12-28",
      tanggal_selesai: "2026-12-28",
      status: "rencana",
    });
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith({ id: "t9" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("judul Ubah Jadwal saat mengedit dan Tutup memanggil onClose", () => {
    const onClose = vi.fn();
    const initial = {
      id: "t1",
      nama: "Lama",
      tanggal_mulai: "2026-12-01",
      tanggal_selesai: "2026-12-02",
      status: "rencana",
      daerah: [],
      peserta: [],
      modal_awal: 0,
    };
    render(<TripFormModal initial={initial as never} onClose={onClose} />);
    expect(screen.getByRole("dialog", { name: "Ubah Jadwal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rencana" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });
});
