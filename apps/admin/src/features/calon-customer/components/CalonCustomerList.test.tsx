import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: toastMock }));

const listState = { data: [] as unknown[], isLoading: false };
const deleteMock = vi.fn();
const createMock = vi.fn();
vi.mock("../hooks", () => ({
  useCalonCustomerListQuery: () => listState,
  useDeleteCalonCustomerMutation: () => ({ mutateAsync: deleteMock, isPending: false }),
  useCreateCalonCustomerMutation: () => ({ mutateAsync: createMock, isPending: false }),
  useUpdateCalonCustomerMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

const { default: CalonCustomerList } = await import("./CalonCustomerList");

beforeEach(() => {
  vi.clearAllMocks();
  listState.data = [
    { id: "a", nama: "Toko Mawar", no_hp: "0811", catatan: "minat gamis" },
    { id: "b", nama: "Bu Siti", no_hp: "", catatan: "" },
  ];
});

describe("CalonCustomerList", () => {
  it("tap kartu membuka form Ubah, Hapus ada di dalam form", () => {
    render(<CalonCustomerList />);
    expect(screen.getByText("Toko Mawar")).toBeInTheDocument();
    expect(screen.getByText("Belum ada no HP")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Ubah / })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Hapus" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ubah Toko Mawar" }));
    const dialog = screen.getByRole("dialog", { name: "Ubah Calon Pelanggan" });
    expect(within(dialog).getByLabelText("Nama")).toHaveValue("Toko Mawar");
    expect(within(dialog).getByRole("button", { name: "Hapus" })).toBeInTheDocument();
  });

  it("tombol WA hanya ada untuk yang punya nomor", () => {
    render(<CalonCustomerList />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "WA Toko Mawar" })).toHaveAttribute(
      "href",
      "https://wa.me/62811?text=Halo%20Toko%20Mawar",
    );
  });

  it("form tambah tidak punya tombol Hapus", () => {
    render(<CalonCustomerList adding />);
    expect(screen.queryByRole("button", { name: "Hapus" })).not.toBeInTheDocument();
  });

  it("hapus memakai dialog konfirmasi Aurum yang menyebut akibatnya", async () => {
    deleteMock.mockResolvedValue(undefined);
    render(<CalonCustomerList />);
    fireEvent.click(screen.getByRole("button", { name: "Ubah Toko Mawar" }));
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    const dialog = screen.getByRole("dialog", { name: "Hapus calon pelanggan?" });
    expect(dialog).toHaveTextContent("Toko Mawar akan dihapus");
    fireEvent.click(within(dialog).getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(deleteMock).toHaveBeenCalledWith("a"));
    expect(toastMock.success).toHaveBeenCalled();
  });

  it("gagal hapus memberi pesan ramah", async () => {
    deleteMock.mockRejectedValue(new Error("network down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<CalonCustomerList />);
    fireEvent.click(screen.getByRole("button", { name: "Ubah Toko Mawar" }));
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Hapus" }));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "Gagal menghapus calon pelanggan. Periksa internet lalu coba lagi.",
      ),
    );
  });

  it("daftar kosong punya tombol tambah yang memanggil onAddingChange", () => {
    listState.data = [];
    const onAddingChange = vi.fn();
    render(<CalonCustomerList onAddingChange={onAddingChange} />);
    fireEvent.click(screen.getByRole("button", { name: "+ Tambah Calon" }));
    expect(onAddingChange).toHaveBeenCalledWith(true);
  });

  it("adding membuka form, nama kosong ditolak dengan pesan di kolom Nama", async () => {
    render(<CalonCustomerList adding />);
    const dialog = screen.getByRole("dialog", { name: "Tambah Calon Pelanggan" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan Calon" }));
    expect(await within(dialog).findByText("Nama wajib diisi.")).toBeInTheDocument();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("menyimpan calon baru lalu menutup form", async () => {
    createMock.mockResolvedValue({ id: "c" });
    const onAddingChange = vi.fn();
    render(<CalonCustomerList adding onAddingChange={onAddingChange} />);
    fireEvent.change(screen.getByLabelText("Nama"), { target: { value: "Bu Rina" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Calon" }));
    await waitFor(() =>
      expect(createMock).toHaveBeenCalledWith({ nama: "Bu Rina", no_hp: "", catatan: "" }),
    );
    expect(onAddingChange).toHaveBeenCalledWith(false);
  });
});
