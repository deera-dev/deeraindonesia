import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/components/BackToTop", () => ({
  default: () => null,
}));
vi.mock("../../../shared/components/AdminBottomNav", () => ({
  default: () => <nav>AdminBottomNav</nav>,
}));
vi.mock("../../../shared/components/AdminSidebar", () => ({
  default: () => <aside>AdminSidebar</aside>,
}));
vi.mock("./HistoryDetailModal", () => ({
  default: ({ item, onClose }) =>
    item ? (
      <div data-testid="history-modal">
        <span>{item.id}</span>
        <button onClick={onClose}>CloseModal</button>
      </div>
    ) : null,
}));

const toastErrorMock = vi.fn();
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { error: (...a) => toastErrorMock(...a) },
}));

const historyState = {
  history: [] as unknown[],
  loading: false,
  error: null as unknown,
  reload: vi.fn(),
};
const deleteHistoryMock = vi.fn();
const useHistoryMock = vi.fn((..._a: unknown[]) => historyState);
vi.mock("../hooks", () => ({
  useHistory: (...a) => useHistoryMock(...a),
  useDeleteHistory: () => deleteHistoryMock,
}));

const { default: HistoryPage } = await import("./HistoryPage");
const { formatTime } = await import("../utils");

function makeEntry(overrides = {}) {
  return {
    id: "ent-1",
    action: "tambah",
    category: "produk",
    kode: "D-01-OSK",
    nama: "Gamis A",
    changed_at: "2024-01-15T10:00:00Z",
    user_name: "Admin",
    snapshot: { nama: "Gamis A" },
    before_snapshot: null,
    ...overrides,
  };
}

beforeEach(() => {
  historyState.history = [];
  historyState.loading = false;
  historyState.error = null;
  historyState.reload.mockReset();
  deleteHistoryMock.mockReset();
  toastErrorMock.mockReset();
});

async function askDelete() {
  await userEvent.click(screen.getAllByRole("button", { name: /^Menu entri/ })[0]);
  await userEvent.click(screen.getByRole("menuitem", { name: "Hapus entri" }));
}

describe("HistoryPage", () => {
  it("menampilkan pesan loading saat loading=true", () => {
    historyState.loading = true;
    render(<HistoryPage />);
    expect(screen.getByText(/memuat riwayat/i)).toBeInTheDocument();
  });

  it("menampilkan pesan error saat error tersedia", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    historyState.error = new Error("Gagal fetch");
    render(<HistoryPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Gagal memuat riwayat.");
  });

  it("menampilkan pesan kosong saat history empty", () => {
    render(<HistoryPage />);
    expect(screen.getByText(/belum ada perubahan di periode ini/i)).toBeInTheDocument();
  });

  it("menampilkan jumlah entri saat tidak loading", () => {
    historyState.history = [makeEntry()];
    render(<HistoryPage />);
    expect(screen.getByText("1 perubahan")).toBeInTheDocument();
  });

  it("entry produk hanya menampilkan kode, nama produk dari data lama tidak", () => {
    historyState.history = [
      makeEntry({
        action: "edit",
        snapshot: { nama: "Gamis B" },
        before_snapshot: { nama: "Gamis A" },
      }),
    ];
    render(<HistoryPage />);
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.queryByText(/Gamis/)).not.toBeInTheDocument();
  });

  it("entry bahan tetap menampilkan nama bahan", () => {
    historyState.history = [
      makeEntry({ action: "bahan-beli", kode: "WLF", nama: "Wolfis", snapshot: {} }),
    ];
    render(<HistoryPage />);
    expect(screen.getByText("Wolfis")).toBeInTheDocument();
  });

  it("membuka modal saat entry dengan snapshot diklik", async () => {
    historyState.history = [makeEntry({ snapshot: { bahan: "Ceruti" } })];
    render(<HistoryPage />);
    await userEvent.click(screen.getByText("D-01-OSK"));
    await waitFor(() => expect(screen.getByTestId("history-modal")).toBeInTheDocument());
  });

  it("menutup modal saat CloseModal diklik", async () => {
    historyState.history = [makeEntry({ snapshot: { bahan: "X" } })];
    render(<HistoryPage />);
    await userEvent.click(screen.getByText("D-01-OSK"));
    await waitFor(() => expect(screen.getByTestId("history-modal")).toBeInTheDocument());
    await userEvent.click(screen.getByText("CloseModal"));
    await waitFor(() => expect(screen.queryByTestId("history-modal")).not.toBeInTheDocument());
  });

  it("memperlihatkan konfirmasi saat Hapus entri dipilih dari menu", async () => {
    historyState.history = [makeEntry()];
    render(<HistoryPage />);
    await askDelete();
    expect(screen.getByText(/hapus entri riwayat/i)).toBeInTheDocument();
  });

  it("menutup confirm modal saat Batal diklik", async () => {
    historyState.history = [makeEntry()];
    render(<HistoryPage />);
    await askDelete();
    await userEvent.click(screen.getByText("Batal"));
    expect(screen.queryByText(/hapus entri riwayat/i)).not.toBeInTheDocument();
  });

  it("menutup konfirmasi hapus saat Batal diklik", async () => {
    historyState.history = [makeEntry()];
    render(<HistoryPage />);
    await askDelete();
    expect(screen.getByText(/hapus entri riwayat/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.queryByText(/hapus entri riwayat/i)).not.toBeInTheDocument();
  });

  it("handleConfirmDelete: memanggil deleteHistory, reload(), dan menutup confirm modal", async () => {
    deleteHistoryMock.mockResolvedValue(undefined);
    historyState.history = [makeEntry()];
    render(<HistoryPage />);
    await askDelete();
    await userEvent.click(screen.getByText("Hapus"));
    await waitFor(() => expect(deleteHistoryMock).toHaveBeenCalledWith("ent-1"));
    expect(historyState.reload).toHaveBeenCalled();
    expect(screen.queryByText(/hapus entri riwayat/i)).not.toBeInTheDocument();
  });

  it("handleConfirmDelete: menutup modal item yang sedang ditampilkan saat id sama", async () => {
    deleteHistoryMock.mockResolvedValue(undefined);
    const entry = makeEntry({ id: "ent-2", snapshot: { bahan: "X" } });
    historyState.history = [entry];
    render(<HistoryPage />);
    await userEvent.click(screen.getByText("D-01-OSK"));
    await waitFor(() => expect(screen.getByTestId("history-modal")).toBeInTheDocument());
    await askDelete();
    await userEvent.click(screen.getByText("Hapus"));
    await waitFor(() => expect(screen.queryByTestId("history-modal")).not.toBeInTheDocument());
  });

  it("handleConfirmDelete gagal: toast.error dipanggil", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    deleteHistoryMock.mockRejectedValue(new Error("koneksi putus"));
    historyState.history = [makeEntry()];
    render(<HistoryPage />);
    await askDelete();
    await userEvent.click(screen.getByText("Hapus"));
    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menghapus riwayat"),
      ),
    );
  });

  it("periode default 7 hari, ganti ke Hari ini mengirim tanggal yang sama", async () => {
    render(<HistoryPage />);
    expect(screen.getByRole("button", { name: "7 hari" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Hari ini" }));
    const last = useHistoryMock.mock.calls.at(-1)![0];
    expect((last! as any).dateFrom).toBe((last! as any).dateTo);
  });

  it("entry tanpa snapshot/before tidak clickable (tidak ada cursor-pointer atau modal dibuka)", async () => {
    historyState.history = [makeEntry({ snapshot: null, before_snapshot: null })];
    render(<HistoryPage />);
    expect(screen.queryByTestId("history-modal")).not.toBeInTheDocument();
    await userEvent.click(screen.getByText("D-01-OSK"));
    expect(screen.queryByTestId("history-modal")).not.toBeInTheDocument();
  });

  it("menampilkan nama pelanggan saat action pelanggan-tambah", () => {
    historyState.history = [
      makeEntry({
        action: "pelanggan-tambah",
        nama: null,
        kode: undefined,
        snapshot: { nama: "Pak Budi" },
      }),
    ];
    render(<HistoryPage />);
    expect(screen.getByText("Pak Budi")).toBeInTheDocument();
    expect(screen.getByTestId("history-who")).toHaveTextContent("Admin");
  });

  it("siapa dan jam berapa tampil di semua ukuran layar, tanpa membuka detail", () => {
    const changed_at = "2024-01-15T07:32:00Z";
    historyState.history = [makeEntry({ user_name: "Wulan", changed_at })];
    render(<HistoryPage />);
    const who = screen.getByTestId("history-who");
    expect(who).toHaveTextContent(`Wulan · ${formatTime(changed_at)}`);
    for (let el: HTMLElement | null = who; el; el = el.parentElement)
      expect(el).not.toHaveClass("hidden");
  });

  it("kategori mengirim filter yang sama seperti sebelumnya", async () => {
    render(<HistoryPage />);
    expect(useHistoryMock.mock.calls.at(-1)![0]).toMatchObject({ category: "all" });
    for (const [label, category] of [
      ["Produk", "produk"],
      ["Produksi", "produksi"],
      ["Transfer", "transfer"],
      ["Stok", "stok"],
      ["Pelanggan", "pelanggan"],
      ["Semua", "all"],
    ]) {
      await userEvent.click(screen.getByRole("radio", { name: label }));
      expect(useHistoryMock.mock.calls.at(-1)![0]).toMatchObject({ category });
    }
  });
});
