import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({
    products: [
      { kode: "D-01-OSK", nama: "Gamis Satu" },
      { kode: "D-02-OSK", nama: "Gamis Dua" },
    ],
  }),
}));

const createMock = vi.fn();
vi.mock("../hooks", async () => ({
  ...(await vi.importActual<Record<string, unknown>>("../utils")),
  useTokoItemsQuery: () => ({ data: [], isLoading: false }),
  useUpdateItemStatusMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useCreateKirimanMutation: () => ({ mutateAsync: createMock, isPending: false }),
  useKunjunganTokoQuery: () => ({ data: [], isLoading: false }),
}));

const { default: TokoDetailModal } = await import("./TokoDetailModal");

const toko = { id: "t1", nama: "Toko A", media_sosial: "" };

beforeEach(() => vi.clearAllMocks());

describe("TokoDetailModal", () => {
  it("tampil sebagai Modal Aurum dan Tutup memanggil onClose", () => {
    const onClose = vi.fn();
    render(
      <TokoDetailModal
        toko={toko as never}
        onClose={onClose}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Toko A" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("tab Belum Dikirim menampilkan produk yang belum pernah dikirim", () => {
    render(
      <TokoDetailModal
        toko={toko as never}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: /Belum Dikirim/ }));
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByText("D-02-OSK")).toBeInTheDocument();
    expect(screen.queryByText("Gamis Satu")).not.toBeInTheDocument();
  });

  it("Kirim Sampel membuka modal kedua di atasnya lalu mencatat kiriman", async () => {
    createMock.mockResolvedValue({});
    render(
      <TokoDetailModal
        toko={toko as never}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "+ Kirim Sampel" }));
    expect(screen.getByRole("dialog", { name: "Kirim Sampel ke Toko A" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Catat Kirim/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("Pilih minimal satu produk");

    const kirim = within(screen.getByRole("dialog", { name: "Kirim Sampel ke Toko A" }));
    expect(kirim.queryByText("Gamis Satu")).not.toBeInTheDocument();
    fireEvent.click(kirim.getByText("D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Catat Kirim \(1 produk\)/ }));
    await waitFor(() => expect(createMock).toHaveBeenCalled());
    expect(createMock.mock.calls[0][0]).toMatchObject({
      tokoId: "t1",
      items: [{ kode: "D-01-OSK" }],
    });
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Kirim Sampel ke Toko A" }),
      ).not.toBeInTheDocument(),
    );
  });
});
