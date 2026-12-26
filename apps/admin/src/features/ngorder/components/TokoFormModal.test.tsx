import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./TokoPinPicker", () => ({ default: () => <div>PinPicker</div> }));
vi.mock("@deera/shared/lib/geocode", () => ({ geocodeAddressMulti: vi.fn(async () => null) }));
const createMock = vi.fn();
const updateMock = vi.fn();
vi.mock("../hooks", () => ({
  buildGeocodeQueries: () => [],
  useCreateTokoMutation: () => ({ mutateAsync: createMock, isPending: false }),
  useUpdateTokoMutation: () => ({ mutateAsync: updateMock, isPending: false }),
  useSetTokoLocationMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

const { default: TokoFormModal } = await import("./TokoFormModal");

beforeEach(() => vi.clearAllMocks());

describe("TokoFormModal", () => {
  it("nama kosong ditolak dengan pesan di kolom Nama Toko", async () => {
    render(<TokoFormModal onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Simpan Toko" }));
    expect(await screen.findByText("Nama toko wajib diisi.")).toBeInTheDocument();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("kesan hanya muncul kalau sudah didatangi, lalu tersimpan", async () => {
    createMock.mockResolvedValue({ id: "t1", lat: null });
    const onClose = vi.fn();
    render(<TokoFormModal onClose={onClose} />);
    fireEvent.change(screen.getByLabelText("Nama Toko"), { target: { value: "Toko Mawar" } });
    expect(screen.queryByRole("group", { name: "Kesan mereka" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sudah didatangi" }));
    fireEvent.click(screen.getByRole("button", { name: "Tertarik" }));
    fireEvent.click(screen.getByRole("button", { name: "Simpan Toko" }));
    await waitFor(() =>
      expect(createMock).toHaveBeenCalledWith(
        expect.objectContaining({
          nama: "Toko Mawar",
          status_approach: "sudah",
          kesan: "tertarik",
        }),
      ),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it("ubah toko memakai judul Ubah Toko dan menyimpan ke toko yang sama", async () => {
    updateMock.mockResolvedValue({ id: "t9", lat: 1, lng: 2 });
    render(
      <TokoFormModal
        initial={{ id: "t9", nama: "Lama", status_approach: "belum", lat: 1, lng: 2 } as never}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole("heading", { name: "Ubah Toko" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Simpan Toko" }));
    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith(expect.objectContaining({ id: "t9" })),
    );
  });

  it("tampil sebagai Modal Aurum dan Tutup memanggil onClose", () => {
    const onClose = vi.fn();
    render(<TokoFormModal onClose={onClose} />);
    expect(screen.getByRole("dialog", { name: "Tambah Toko" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });
});
