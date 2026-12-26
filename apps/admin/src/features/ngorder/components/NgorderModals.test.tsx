import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: toastMock }));
vi.mock("./TokoDetailModal", () => ({ default: () => null }));
vi.mock("./TokoFormModal", () => ({ default: () => null }));
vi.mock("./KunjunganModal", () => ({ default: () => null }));

const deleteMock = vi.fn();
vi.mock("../hooks", () => ({
  useDeleteTokoMutation: () => ({ mutateAsync: deleteMock, isPending: false }),
}));

const { default: NgorderModals } = await import("./NgorderModals");

const TOKO = { id: "t1", nama: "Toko Mawar" };

function renderDelete() {
  const setModal = vi.fn();
  render(
    <NgorderModals
      modal={{ type: "delete", toko: TOKO as never }}
      setModal={setModal}
      tokoById={new Map()}
      daerahOptions={[]}
      rencana={{ rows: [] } as never}
    />,
  );
  return setModal;
}

beforeEach(() => vi.clearAllMocks());

describe("NgorderModals hapus toko", () => {
  it("memakai dialog konfirmasi Aurum yang menyebut akibatnya", async () => {
    deleteMock.mockResolvedValue(undefined);
    const setModal = renderDelete();
    const dialog = screen.getByRole("dialog", { name: "Hapus toko ini?" });
    expect(dialog).toHaveTextContent("Toko Mawar akan dihapus beserta seluruh riwayat sampel");
    fireEvent.click(within(dialog).getByRole("button", { name: "Hapus Toko" }));
    await waitFor(() => expect(deleteMock).toHaveBeenCalledWith("t1"));
    expect(setModal).toHaveBeenCalledWith(null);
  });

  it("gagal hapus memberi pesan ramah", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    deleteMock.mockRejectedValue(new Error("Failed to fetch"));
    renderDelete();
    fireEvent.click(screen.getByRole("button", { name: "Hapus Toko" }));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "Gagal menghapus toko. Periksa internet lalu coba lagi.",
      ),
    );
  });
});
