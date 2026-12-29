import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: toastMock }));
vi.mock("./BlastCampaignDetail", () => ({ default: () => <div>Detail</div> }));

const campaignsState = { data: [] as unknown[], isLoading: false };
const deleteMock = vi.fn();
vi.mock("../hooks", () => ({
  useCampaignsQuery: () => campaignsState,
  useTargetCountsQuery: () => ({ data: { k1: { total: 4, terkirim: 1 } } }),
  useCampaignDetailQuery: () => ({ data: null }),
  useDeleteCampaignMutation: () => ({ mutateAsync: deleteMock, isPending: false }),
}));

const { default: BlastHistoryList } = await import("./BlastHistoryList");

beforeEach(() => {
  vi.clearAllMocks();
  campaignsState.data = [
    { id: "k1", nama: "Promo Lebaran", status: "berjalan", product_kodes: ["D-01"] },
  ];
});

function askDelete() {
  fireEvent.click(screen.getByRole("button", { name: "Menu Promo Lebaran" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Hapus" }));
}

describe("BlastHistoryList", () => {
  it("menampilkan progres dan status sebagai label", () => {
    render(<BlastHistoryList />);
    expect(screen.getByText("Promo Lebaran")).toBeInTheDocument();
    expect(screen.getByText("1 produk · 1/4 terkirim")).toBeInTheDocument();
    expect(screen.getByText("Berjalan")).toBeInTheDocument();
    expect(screen.getByText("Lanjut kirim")).toBeInTheDocument();
  });

  it("hapus lewat dialog konfirmasi Aurum", async () => {
    deleteMock.mockResolvedValue(undefined);
    render(<BlastHistoryList />);
    askDelete();
    const dialog = screen.getByRole("dialog", { name: "Hapus WA massal ini?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(deleteMock).toHaveBeenCalledWith("k1"));
  });

  it("gagal hapus memberi pesan ramah", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    deleteMock.mockRejectedValue(new Error("Failed to fetch"));
    render(<BlastHistoryList />);
    askDelete();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Hapus" }));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "Gagal menghapus WA massal. Periksa internet lalu coba lagi.",
      ),
    );
  });

  it("riwayat kosong punya tombol Buat WA Massal", () => {
    campaignsState.data = [];
    const onCreateNew = vi.fn();
    render(<BlastHistoryList onCreateNew={onCreateNew} />);
    fireEvent.click(screen.getByRole("button", { name: "Buat WA Massal" }));
    expect(onCreateNew).toHaveBeenCalled();
  });
});
