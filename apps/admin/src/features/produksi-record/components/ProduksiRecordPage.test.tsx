import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const searchState = { value: {} };
vi.mock("../../../shared/components/GroupChips", () => ({ default: () => null }));
const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({
  useSearch: () => searchState.value,
  useNavigate: () => mockNavigate,
}));
const mockSetTarget = vi.fn();
vi.mock("@deera/shared/features/search/hooks", () => ({
  useSearchDialog: () => ({ setTarget: mockSetTarget }),
  useSearchTarget: vi.fn(),
  highlightRecord: vi.fn(),
}));
const templatesState = { templates: [], loading: false };
vi.mock("../../produksi-hpp", async () => ({
  useHppTemplates: () => templatesState,
  hasHpp: (await import("../../produksi-hpp/utils")).hasHpp,
}));

vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ children, title, headerAction }) => (
    <div>
      <h1>{title}</h1>
      {headerAction}
      {children}
    </div>
  ),
}));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useInvalidateProducts: () => vi.fn(),
  useProducts: () => ({ products: [{ kode: "D-07-OSK", image: "oskelin.jpg" }] }),
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

const mockDeleteBatch = vi.fn();
const mockResyncBahanDipakai = vi.fn();
const mockOpenModal = vi.fn();
const mockCloseModal = vi.fn();
const mockSetDraft = vi.fn();
const mockApplyDraft = vi.fn();
const mockResetAll = vi.fn();
const mockPatchApplied = vi.fn();
vi.mock("../hooks", () => ({
  useBatches: vi.fn(),
  useDeleteBatch: () => mockDeleteBatch,
  useResyncBahanDipakai: () => mockResyncBahanDipakai,
  useBatchFilter: vi.fn(),
}));

const mockInvalidateStokBahan = vi.fn();
vi.mock("../../produksi-bahan/hooks", () => ({
  useInvalidateStokBahan: () => mockInvalidateStokBahan,
}));

vi.mock("./NewBatchScreen", () => ({
  default: ({ onSaved, onClose, lastWage }) => (
    <div>
      <span>NewBatch {lastWage}</span>
      <button onClick={onSaved}>SaveBatch</button>
      <button onClick={onClose}>CancelBatch</button>
    </div>
  ),
}));

vi.mock("./BatchDetailScreen", () => ({
  default: ({ batch, onSaved, onDelete, onClose }) => (
    <div>
      <span>Detail {batch.batch_no}</span>
      <button onClick={onSaved}>SaveBatch</button>
      <button onClick={() => onDelete(batch)}>Delete</button>
      <button onClick={onClose}>CloseDetail</button>
    </div>
  ),
}));

vi.mock("./BatchFilterModal", () => ({
  default: ({ onApply, onReset, onClose, previewCount }) => (
    <div data-testid="batch-filter-modal">
      <span>Preview: {previewCount}</span>
      <button onClick={onApply}>ApplyFilter</button>
      <button onClick={onReset}>ResetFilter</button>
      <button onClick={onClose}>CloseFilter</button>
    </div>
  ),
}));

import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBatches, useBatchFilter } from "../hooks";
import { DEFAULT_BATCH_FILTER } from "../store";
import ProduksiRecordPage from "./ProduksiRecordPage";

const fakeBatches = [
  {
    id: "b1",
    kode_produk: "D-07-OSK",
    batch_no: "PROD-001",
    bahan_dipakai: [],
    upah_jahit: 25000,
    created_at: "2026-12-02",
  },
  {
    id: "b2",
    kode_produk: "D-82-SFN",
    batch_no: "PROD-002",
    bahan_dipakai: [{ nama_bahan: "Sifon", jumlah: 2 }],
    upah_jahit: 30000,
    created_at: "2026-12-01",
  },
];
const openRow = (user, kode = "D-07-OSK") =>
  user.click(screen.getByRole("button", { name: new RegExp(`^Buka ${kode}`) }));
const filterState = (patch = {}) => ({
  applied: { ...DEFAULT_BATCH_FILTER },
  draft: { ...DEFAULT_BATCH_FILTER },
  isModalOpen: false,
  openModal: mockOpenModal,
  closeModal: mockCloseModal,
  setDraft: mockSetDraft,
  applyDraft: mockApplyDraft,
  patchApplied: mockPatchApplied,
  resetAll: mockResetAll,
  hasActiveFilter: false,
  ...patch,
});

beforeEach(() => {
  searchState.value = {};
  vi.clearAllMocks();
  templatesState.templates = [
    { kode_produk: "D-07-OSK", total_hpp: 90000 },
    { kode_produk: "D-82-SFN", total_hpp: 80000 },
  ];
  mockDeleteBatch.mockResolvedValue(undefined);
  mockResyncBahanDipakai.mockResolvedValue([]);
  vi.mocked(useBatches).mockReturnValue({ batches: fakeBatches, loading: false } as never);
  vi.mocked(useBatchFilter).mockReturnValue(filterState());
});

describe("ProduksiRecordPage", () => {
  it("shows a photo row for each batch", () => {
    const { container } = render(<ProduksiRecordPage />);
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
    expect(container.querySelector('[data-record="b1"] img')).toBeInTheDocument();
  });

  it("shows loading state", () => {
    vi.mocked(useBatches).mockReturnValue({ batches: [], loading: true });
    render(<ProduksiRecordPage />);
    expect(screen.getByText(/Memuat/)).toBeInTheDocument();
  });

  it("shows empty state when no batches", () => {
    vi.mocked(useBatches).mockReturnValue({ batches: [], loading: false });
    render(<ProduksiRecordPage />);
    expect(screen.getByText(/Belum ada yang dipotong/)).toBeInTheDocument();
  });

  it("opens the cutting form on + Potong and offers the newest wage", async () => {
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await user.click(screen.getByRole("button", { name: "+ Potong" }));
    expect(screen.getByText("NewBatch 25000")).toBeInTheDocument();
  });

  it("?baru=1 dari tombol Produk Baru di halaman Produk langsung membuka form batch", () => {
    searchState.value = { baru: 1 };
    render(<ProduksiRecordPage />);
    expect(screen.getByText(/^NewBatch/)).toBeInTheDocument();
  });

  it("closes form modal on CancelBatch", async () => {
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await user.click(screen.getByRole("button", { name: "+ Potong" }));
    await user.click(screen.getByText("CancelBatch"));
    expect(screen.queryByText(/^NewBatch/)).not.toBeInTheDocument();
  });

  it("opens the batch from its row", async () => {
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await openRow(user);
    expect(screen.getByText("Detail PROD-001")).toBeInTheDocument();
    await user.click(screen.getByText("CloseDetail"));
    expect(screen.queryByText("Detail PROD-001")).not.toBeInTheDocument();
  });

  it("shows delete confirm modal when Delete clicked", async () => {
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await openRow(user);
    await user.click(screen.getByText("Delete"));
    expect(screen.getByText(/Hapus batch dan produk/i)).toBeInTheDocument();
    expect(screen.getByText(/D-07-OSK: semua batch produksi/)).toBeInTheDocument();
  });

  it("cancels delete modal on Batal", async () => {
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await openRow(user);
    await user.click(screen.getByText("Delete"));
    await user.click(screen.getByText("Batal"));
    expect(screen.queryByText(/Hapus batch dan produk/i)).not.toBeInTheDocument();
  });

  it("confirms delete and calls deleteBatch", async () => {
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await openRow(user);
    await user.click(screen.getByText("Delete"));
    await user.click(screen.getByText("Hapus semua"));
    await waitFor(() => expect(mockDeleteBatch).toHaveBeenCalledWith(fakeBatches[0]));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("invalidates Stok Bahan cache after delete succeeds", async () => {
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await openRow(user);
    await user.click(screen.getByText("Delete"));
    await user.click(screen.getByText("Hapus semua"));
    await waitFor(() => expect(mockInvalidateStokBahan).toHaveBeenCalled());
  });

  it("does NOT invalidate Stok Bahan cache when delete fails", async () => {
    mockDeleteBatch.mockRejectedValue(new Error("fail"));
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await openRow(user);
    await user.click(screen.getByText("Delete"));
    await user.click(screen.getByText("Hapus semua"));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(mockInvalidateStokBahan).not.toHaveBeenCalled();
  });

  it("calls resyncBahanDipakai + invalidates Stok Bahan + toasts from the row's button", async () => {
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await user.click(screen.getByRole("button", { name: "Hitung bahan" }));
    await waitFor(() => expect(mockResyncBahanDipakai).toHaveBeenCalledWith(fakeBatches[0]));
    await waitFor(() => expect(mockInvalidateStokBahan).toHaveBeenCalled());
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("invalidates Stok Bahan cache after add-batch save", async () => {
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await user.click(screen.getByRole("button", { name: "+ Potong" }));
    await user.click(screen.getByText("SaveBatch"));
    await waitFor(() => expect(mockInvalidateStokBahan).toHaveBeenCalled());
  });

  it("shows toast.error on delete failure", async () => {
    mockDeleteBatch.mockRejectedValue(new Error("fail"));
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await openRow(user);
    await user.click(screen.getByText("Delete"));
    await user.click(screen.getByText("Hapus semua"));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
  });

  it("closes the batch after saving", async () => {
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await openRow(user);
    await user.click(screen.getByText("SaveBatch"));
    expect(screen.queryByText("Detail PROD-001")).not.toBeInTheDocument();
  });

  it("a count that stays 0 says the HPP is still empty", async () => {
    mockResyncBahanDipakai.mockResolvedValue([{ nama_bahan: "Sifon", jumlah: 0 }]);
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await user.click(screen.getByRole("button", { name: "Hitung bahan" }));
    await waitFor(() =>
      expect(toast.warn).toHaveBeenCalledWith(expect.stringContaining("D-07-OSK")),
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("a failed count says so", async () => {
    mockResyncBahanDipakai.mockRejectedValue(new Error("fail"));
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await user.click(screen.getByRole("button", { name: "Hitung bahan" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(mockInvalidateStokBahan).not.toHaveBeenCalled();
  });

  it("a code without HPP opens the HPP form for that code", async () => {
    // Cutting leaves a row with only the fabrics: still nothing filled in.
    templatesState.templates = [
      { kode_produk: "D-82-SFN", total_hpp: 80000 },
      { kode_produk: "D-07-OSK", total_hpp: 0 },
    ];
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await user.click(screen.getByRole("button", { name: "Isi HPP" }));
    expect(mockSetTarget).toHaveBeenCalledWith({
      page: "/produksi/hpp",
      tab: "belum",
      open: "D-07-OSK",
    });
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/produksi/hpp" });
  });

  it("the search box can open the form or find one batch", () => {
    render(<ProduksiRecordPage />);
    const apply = vi.mocked(useSearchTarget).mock.calls[0]?.[1];
    act(() => apply?.({ page: "/produksi/batch", create: true }));
    expect(screen.getByText(/^NewBatch/)).toBeInTheDocument();
    act(() => apply?.({ page: "/produksi/batch", q: "D-82" }));
    expect(mockResetAll).toHaveBeenCalled();
    expect(screen.queryByText("D-07-OSK")).not.toBeInTheDocument();
  });

  it("invalidates Stok Bahan cache after edit save", async () => {
    const user = userEvent.setup();
    render(<ProduksiRecordPage />);
    await openRow(user);
    await user.click(screen.getByText("SaveBatch"));
    await waitFor(() => expect(mockInvalidateStokBahan).toHaveBeenCalled());
  });

  describe("Search & Filter", () => {
    it("menampilkan search box dan tombol Filter saat ada batch", () => {
      render(<ProduksiRecordPage />);
      expect(screen.getByPlaceholderText("Cari kode, bahan, nomor batch")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Filter" })).toBeInTheDocument();
    });

    it("TIDAK menampilkan search box saat belum ada batch", () => {
      vi.mocked(useBatches).mockReturnValue({ batches: [], loading: false });
      render(<ProduksiRecordPage />);
      expect(
        screen.queryByPlaceholderText("Cari kode, bahan, nomor batch"),
      ).not.toBeInTheDocument();
    });

    it("mengetik di search box memfilter BatchCard yang tampil", async () => {
      const user = userEvent.setup();
      render(<ProduksiRecordPage />);
      await user.type(screen.getByPlaceholderText("Cari kode, bahan, nomor batch"), "D-07");
      expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
      expect(screen.queryByText("D-82-SFN")).not.toBeInTheDocument();
    });

    it("search tanpa hasil menampilkan pesan 'tidak ada yang cocok'", async () => {
      const user = userEvent.setup();
      render(<ProduksiRecordPage />);
      await user.type(screen.getByPlaceholderText("Cari kode, bahan, nomor batch"), "zzzz");
      expect(screen.getByText(/Nggak ada batch yang cocok/)).toBeInTheDocument();
    });

    it("klik tombol Filter memanggil openModal", async () => {
      const user = userEvent.setup();
      render(<ProduksiRecordPage />);
      await user.click(screen.getByRole("button", { name: "Filter" }));
      expect(mockOpenModal).toHaveBeenCalled();
    });

    it("each filter in use shows as a chip that removes only itself", async () => {
      vi.mocked(useBatchFilter).mockReturnValue(
        filterState({
          applied: { ...DEFAULT_BATCH_FILTER, bahanStatus: "belum", potongMin: "1" },
        }) as never,
      );
      const user = userEvent.setup();
      render(<ProduksiRecordPage />);
      await user.click(screen.getByRole("button", { name: "Hapus filter Bahan belum dihitung" }));
      expect(mockPatchApplied).toHaveBeenCalledWith({ bahanStatus: "semua" });
    });

    it("the chips show what still misses HPP or fabric use", async () => {
      templatesState.templates = [{ kode_produk: "D-07-OSK", total_hpp: 90000 }];
      const user = userEvent.setup();
      render(<ProduksiRecordPage />);
      await user.click(screen.getByRole("radio", { name: /^Tanpa HPP/ }));
      expect(screen.queryByText("D-07-OSK")).not.toBeInTheDocument();
      expect(screen.getByText("D-82-SFN")).toBeInTheDocument();
      await user.click(screen.getByRole("radio", { name: /^Tanpa bahan/ }));
      expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
      expect(screen.queryByText("D-82-SFN")).not.toBeInTheDocument();
    });

    it("klik 'Hapus Filter' memanggil resetAll", async () => {
      vi.mocked(useBatchFilter).mockReturnValue(
        filterState({ applied: { ...DEFAULT_BATCH_FILTER, bahanStatus: "belum" } }),
      );
      const user = userEvent.setup();
      render(<ProduksiRecordPage />);
      await user.click(screen.getByText("Hapus filter"));
      expect(mockResetAll).toHaveBeenCalled();
    });

    it("menampilkan BatchFilterModal saat isModalOpen true", () => {
      vi.mocked(useBatchFilter).mockReturnValue(filterState({ isModalOpen: true }));
      render(<ProduksiRecordPage />);
      expect(screen.getByTestId("batch-filter-modal")).toBeInTheDocument();
    });

    it("TIDAK menampilkan BatchFilterModal saat isModalOpen false", () => {
      render(<ProduksiRecordPage />);
      expect(screen.queryByTestId("batch-filter-modal")).not.toBeInTheDocument();
    });
  });
});
