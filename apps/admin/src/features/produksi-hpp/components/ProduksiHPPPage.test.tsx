import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../../../shared/testing/TestRouter";

vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: vi.fn(),
  useInvalidateProducts: vi.fn(),
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ children, headerAction }) => (
    <div>
      {headerAction}
      {children}
    </div>
  ),
}));
vi.mock("../hooks", () => ({
  useHppTemplates: vi.fn(),
  useHppTemplateFilter: vi.fn(),
  useHppConfig: vi.fn(),
  useHppConfigRows: vi.fn(),
  useBahanOptions: vi.fn(),
  useSaveHppTemplates: vi.fn(),
  useDeleteHppTemplate: vi.fn(),
  useSaveHppConfig: vi.fn(),
}));
vi.mock("../../produksi-record/hooks", () => ({
  useBatches: vi.fn(),
}));
vi.mock("./HPPForm", () => ({
  default: ({ onSave, onCancel, siblingKodes, templates, produksiTotalByKode }) => (
    <div data-testid="hpp-form">
      <span data-testid="hpp-form-sibling-kodes">{(siblingKodes ?? []).join(",")}</span>
      <span data-testid="hpp-form-templates-count">{(templates ?? []).length}</span>
      <span data-testid="hpp-form-produksi-total-by-kode">
        {JSON.stringify(produksiTotalByKode ?? {})}
      </span>
      <button
        onClick={() => onSave([{ kode_produk: "D-07-OSK", total_hpp: 85000, bahan_items: [] }])}
      >
        SaveForm
      </button>
      <button onClick={onCancel}>CancelForm</button>
    </div>
  ),
}));
vi.mock("./HPPCard", () => ({
  default: ({ tpl, onEdit, onDelete, onShare, onOpenDetail }) => (
    <div data-testid="hpp-card">
      <span>{tpl.kode_produk}</span>
      <button onClick={() => onEdit(tpl)}>EditCard</button>
      <button onClick={() => onDelete(tpl)}>DeleteCard</button>
      <button onClick={() => onShare(tpl)}>ShareCard</button>
      <button onClick={() => onOpenDetail(tpl)}>OpenDetailCard</button>
    </div>
  ),
}));
vi.mock("./HppTemplateDetailSheet", () => ({
  default: ({ tpl, onClose, onEdit, onDelete, onShare }) => (
    <div data-testid="detail-sheet">
      <span>Detail {tpl.kode_produk}</span>
      <button onClick={onClose}>CloseDetail</button>
      <button onClick={() => onEdit(tpl)}>EditFromDetail</button>
      <button onClick={() => onDelete(tpl)}>DeleteFromDetail</button>
      <button onClick={() => onShare(tpl)}>ShareFromDetail</button>
    </div>
  ),
}));
vi.mock("./HPPShareModal", () => ({
  default: ({ tpl, onClose }) => (
    <div data-testid="share-modal">
      <span>Share {tpl.kode_produk}</span>
      <button onClick={onClose}>CloseShare</button>
    </div>
  ),
}));
vi.mock("./HargaDasarPanel", () => ({
  default: ({ rows }) => (
    <div data-testid="harga-dasar-panel">HargaDasarPanel rows={rows.length}</div>
  ),
}));
vi.mock("./KalkulatorHPP", () => ({
  default: ({ config, templates }) => (
    <div data-testid="kalkulator-hpp">
      Kalkulator bahan. config-keys={Object.keys(config ?? {}).length} templates=
      {(templates ?? []).length}
    </div>
  ),
}));
vi.mock("./HPPFilterModal", () => ({
  default: ({ onApply, onReset, onClose, previewCount }) => (
    <div data-testid="hpp-filter-modal">
      <span>Preview: {previewCount}</span>
      <button onClick={onApply}>ApplyHppFilter</button>
      <button onClick={onReset}>ResetHppFilter</button>
      <button onClick={onClose}>CloseHppFilter</button>
    </div>
  ),
}));

import { useInvalidateProducts, useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBatches } from "../../produksi-record/hooks";
import {
  useBahanOptions,
  useDeleteHppTemplate,
  useHppConfig,
  useHppConfigRows,
  useHppTemplateFilter,
  useHppTemplates,
  useSaveHppConfig,
  useSaveHppTemplates,
} from "../hooks";
import { DEFAULT_HPP_FILTER } from "../store";
import ProduksiHPPPage from "./ProduksiHPPPage";

const mockTpl = {
  id: "t1",
  kode_produk: "D-07-OSK",
  total_hpp: 85000,
  bahan_items: [] as unknown[],
};
const mockOpenFilterModal = vi.fn();
const mockCloseFilterModal = vi.fn();
const mockSetFilterDraft = vi.fn();
const mockApplyFilterDraft = vi.fn();
const mockResetFilters = vi.fn();

function setup() {
  vi.clearAllMocks();
  const saveFn = vi.fn().mockResolvedValue(undefined);
  const deleteFn = vi.fn().mockResolvedValue(undefined);
  const saveConfigFn = vi.fn().mockResolvedValue(undefined);
  vi.mocked(useProducts).mockReturnValue([{ kode: "D-07-OSK", nama: "Gamis Oskelin" }] as never);
  vi.mocked(useInvalidateProducts).mockReturnValue(vi.fn());
  vi.mocked(useHppTemplates).mockReturnValue({ templates: [mockTpl as never], loading: false });
  vi.mocked(useHppTemplateFilter).mockReturnValue({
    applied: { ...DEFAULT_HPP_FILTER },
    draft: { ...DEFAULT_HPP_FILTER },
    isModalOpen: false,
    openModal: mockOpenFilterModal,
    closeModal: mockCloseFilterModal,
    setDraft: mockSetFilterDraft,
    applyDraft: mockApplyFilterDraft,
    resetAll: mockResetFilters,
    hasActiveFilter: false,
  });
  vi.mocked(useBatches).mockReturnValue({ batches: [], loading: false });
  vi.mocked(useHppConfig).mockReturnValue({ plastik: 1800 });
  vi.mocked(useHppConfigRows).mockReturnValue({
    rows: [],
    loading: false,
    error: false,
    refetch: vi.fn(),
  });
  vi.mocked(useBahanOptions).mockReturnValue([]);
  vi.mocked(useSaveHppTemplates).mockReturnValue(saveFn);
  vi.mocked(useDeleteHppTemplate).mockReturnValue(deleteFn);
  vi.mocked(useSaveHppConfig).mockReturnValue(saveConfigFn);
  return { saveFn, deleteFn, saveConfigFn };
}

function renderPage() {
  return render(
    <MemoryRouter>
      <ProduksiHPPPage />
    </MemoryRouter>,
  );
}

describe("ProduksiHPPPage", () => {
  beforeEach(setup);

  it("renders tab buttons", () => {
    renderPage();
    expect(screen.getByText("Template HPP")).toBeInTheDocument();
    expect(screen.getByText("Kalkulator")).toBeInTheDocument();
    expect(screen.getByText("Harga Dasar")).toBeInTheDocument();
  });

  it("renders HPPCard for each template", () => {
    renderPage();
    expect(screen.getAllByTestId("hpp-card").length).toBe(1);
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
  });

  it("shows form when + Buat HPP clicked", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Buat HPP" }));
    expect(screen.getByTestId("hpp-form")).toBeInTheDocument();
  });

  it("calls onSave and shows toast when form saved", async () => {
    const { saveFn } = setup();
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Buat HPP" }));
    await user.click(screen.getByText("SaveForm"));
    await waitFor(() => expect(saveFn).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalled();
  });

  it("closes form on CancelForm", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Buat HPP" }));
    await user.click(screen.getByText("CancelForm"));
    expect(screen.queryByTestId("hpp-form")).not.toBeInTheDocument();
  });

  it("opens edit form when EditCard clicked", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("EditCard"));
    expect(screen.getByTestId("hpp-form")).toBeInTheDocument();
  });

  it("shows delete confirm modal when DeleteCard clicked", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("DeleteCard"));
    expect(screen.getByText(/Hapus Template HPP/)).toBeInTheDocument();
  });

  it("calls deleteHpp on confirm delete", async () => {
    const { deleteFn } = setup();
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("DeleteCard"));
    await user.click(screen.getByText("Hapus"));
    await waitFor(() => expect(deleteFn).toHaveBeenCalled());
  });

  it("gagal hapus -> toast.error yang jelas, dialog tetap terbuka", async () => {
    const { deleteFn } = setup();
    deleteFn.mockRejectedValueOnce(new Error("boom"));
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("DeleteCard"));
    await user.click(screen.getByText("Hapus"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menghapus template HPP"),
      ),
    );
    expect(screen.getByText(/Hapus Template HPP/)).toBeInTheDocument();
  });

  it("cancels delete modal on Batal", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("DeleteCard"));
    await user.click(screen.getByText("Batal"));
    expect(screen.queryByText(/Hapus Template HPP/)).not.toBeInTheDocument();
  });

  it("switches to Kalkulator tab", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("Kalkulator"));
    expect(screen.getByTestId("kalkulator-hpp")).toBeInTheDocument();
  });

  it("passes real Harga Dasar config into KalkulatorHPP (regresi bug: dulu tidak menerima config sama sekali)", async () => {
    vi.mocked(useHppConfig).mockReturnValue({
      plastik: 1800,
      poin_denny: 10000,
      poin_haikal: 10000,
    });
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("Kalkulator"));
    expect(screen.getByText(/config-keys=3/)).toBeInTheDocument();
  });

  it("meneruskan templates HPP ke KalkulatorHPP (sumber rata-rata pemakaian bahan)", async () => {
    vi.mocked(useHppTemplates).mockReturnValue({
      templates: [
        { id: "t1", kode_produk: "D-1", bahan_items: [] } as never,
        { id: "t2", kode_produk: "D-2", bahan_items: [] } as never,
      ],
      loading: false,
    });
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("Kalkulator"));
    expect(screen.getByText(/templates=2/)).toBeInTheDocument();
  });

  it("shows empty state when no templates", () => {
    vi.mocked(useHppTemplates).mockReturnValue({ templates: [], loading: false });
    renderPage();
    expect(screen.getByText(/Belum ada template HPP/)).toBeInTheDocument();
  });

  it("shows loading when loading=true", () => {
    vi.mocked(useHppTemplates).mockReturnValue({ templates: [], loading: true });
    render(
      <MemoryRouter>
        <ProduksiHPPPage />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Memuat/)).toBeInTheDocument();
  });

  it("renders HargaDasarPanel when Harga Dasar tab clicked (regresi bug key mismatch)", async () => {
    vi.mocked(useHppConfigRows).mockReturnValue({
      rows: [{ key: "plastik" } as never],
      loading: false,
      error: false,
      refetch: vi.fn(),
    });
    const user = userEvent.setup();
    renderPage();
    expect(screen.queryByTestId("harga-dasar-panel")).not.toBeInTheDocument();
    await user.click(screen.getByText("Harga Dasar"));
    expect(screen.getByTestId("harga-dasar-panel")).toBeInTheDocument();
    expect(screen.getByText("HargaDasarPanel rows=1")).toBeInTheDocument();
  });

  it("opens HppTemplateDetailSheet when OpenDetailCard clicked", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("OpenDetailCard"));
    expect(screen.getByTestId("detail-sheet")).toBeInTheDocument();
    expect(screen.getByText("Detail D-07-OSK")).toBeInTheDocument();
  });

  it("closes detail sheet on CloseDetail", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("OpenDetailCard"));
    await user.click(screen.getByText("CloseDetail"));
    expect(screen.queryByTestId("detail-sheet")).not.toBeInTheDocument();
  });

  it("opens edit form from detail sheet and closes the sheet", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("OpenDetailCard"));
    await user.click(screen.getByText("EditFromDetail"));
    expect(screen.getByTestId("hpp-form")).toBeInTheDocument();
    expect(screen.queryByTestId("detail-sheet")).not.toBeInTheDocument();
  });

  it("opens delete confirm from detail sheet and closes the sheet", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("OpenDetailCard"));
    await user.click(screen.getByText("DeleteFromDetail"));
    expect(screen.getByText(/Hapus Template HPP/)).toBeInTheDocument();
    expect(screen.queryByTestId("detail-sheet")).not.toBeInTheDocument();
  });

  it("opens share modal from card ShareCard button", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("ShareCard"));
    expect(screen.getByTestId("share-modal")).toBeInTheDocument();
    expect(screen.getByText("Share D-07-OSK")).toBeInTheDocument();
  });

  it("opens share modal from detail sheet CTA and closes the detail sheet", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("OpenDetailCard"));
    await user.click(screen.getByText("ShareFromDetail"));
    expect(screen.getByTestId("share-modal")).toBeInTheDocument();
    expect(screen.queryByTestId("detail-sheet")).not.toBeInTheDocument();
  });

  it("closes share modal on CloseShare", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("ShareCard"));
    await user.click(screen.getByText("CloseShare"));
    expect(screen.queryByTestId("share-modal")).not.toBeInTheDocument();
  });

  it("passes siblingKodes (from same batch_no) down to HPPForm when editing, and shows the '(+N produk 1 gelaran)' suffix in the modal header", async () => {
    vi.mocked(useBatches).mockReturnValue({
      batches: [
        {
          kode_produk: "D-07-OSK",
          batch_no: "PROD-1",
          created_at: "2026-07-01T00:00:00Z",
        } as never,
        {
          kode_produk: "D-08-SFN",
          batch_no: "PROD-1",
          created_at: "2026-07-01T00:00:00Z",
        } as never,
      ],
      loading: false,
    });
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("EditCard"));
    expect(screen.getByTestId("hpp-form-sibling-kodes")).toHaveTextContent("D-08-SFN");
    expect(screen.getByText(/Edit HPP — D-07-OSK \(\+1 produk 1 gelaran\)/)).toBeInTheDocument();
  });

  it("passes empty siblingKodes and no suffix when the product has no same-batch siblings", async () => {
    vi.mocked(useBatches).mockReturnValue({ batches: [], loading: false });
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("EditCard"));
    expect(screen.getByTestId("hpp-form-sibling-kodes")).toHaveTextContent("");
    expect(screen.getByText("Edit HPP — D-07-OSK")).toBeInTheDocument();
    expect(screen.queryByText(/produk 1 gelaran/)).not.toBeInTheDocument();
  });

  it("passes templates down to HPPForm so sibling saved HPP data can be pre-loaded", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("EditCard"));
    expect(screen.getByTestId("hpp-form-templates-count")).toHaveTextContent("1");
  });

  it("menghitung produksiTotalByKode dari batches (semua warna+batch digabung) & meneruskannya ke HPPForm", async () => {
    vi.mocked(useBatches).mockReturnValue({
      batches: [
        {
          kode_produk: "D-07-OSK",
          sizes: [
            {
              size: "Midi",
              warna: [
                { warna: "MERAH", qty: 5 },
                { warna: "BIRU", qty: 5 },
                { warna: "HIJAU", qty: 5 },
              ],
            },
          ],
        } as never,
      ],
      loading: false,
    });
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("EditCard"));
    const el = screen.getByTestId("hpp-form-produksi-total-by-kode");
    expect(JSON.parse(el.textContent)).toEqual({ "D-07-OSK": 15 });
  });

  it("batches kosong -> produksiTotalByKode object kosong", async () => {
    vi.mocked(useBatches).mockReturnValue({ batches: [], loading: false });
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByText("EditCard"));
    const el = screen.getByTestId("hpp-form-produksi-total-by-kode");
    expect(JSON.parse(el.textContent)).toEqual({});
  });

  it("shows plain 'Buat Template HPP' title (no suffix) when creating a new template", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Buat HPP" }));
    expect(screen.getByText("Buat Template HPP")).toBeInTheDocument();
    expect(screen.getByTestId("hpp-form-sibling-kodes")).toHaveTextContent("");
  });

  describe("Search & Filter (tab Template HPP)", () => {
    it("menampilkan search box dan tombol Filter saat ada template", () => {
      renderPage();
      expect(screen.getByPlaceholderText("Cari kode atau nama produk...")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Filter" })).toBeInTheDocument();
    });

    it("TIDAK menampilkan search box saat belum ada template", () => {
      vi.mocked(useHppTemplates).mockReturnValue({ templates: [], loading: false });
      renderPage();
      expect(
        screen.queryByPlaceholderText("Cari kode atau nama produk..."),
      ).not.toBeInTheDocument();
    });

    it("mengetik di search box memfilter HPPCard berdasarkan kode_produk", async () => {
      vi.mocked(useHppTemplates).mockReturnValue({
        templates: [
          mockTpl as never,
          { id: "t2", kode_produk: "D-08-SFN", total_hpp: 90000, bahan_items: [] } as never,
        ],
        loading: false,
      });
      const user = userEvent.setup();
      renderPage();
      expect(screen.getAllByTestId("hpp-card")).toHaveLength(2);
      await user.type(screen.getByPlaceholderText("Cari kode atau nama produk..."), "D-08");
      expect(screen.getAllByTestId("hpp-card")).toHaveLength(1);
      expect(screen.getByText("D-08-SFN")).toBeInTheDocument();
    });

    it("mengetik di search box memfilter HPPCard berdasarkan nama produk (via join products)", async () => {
      vi.mocked(useProducts).mockReturnValue({
        products: [
          { kode: "D-07-OSK", nama: "Gamis Oskelin" } as never,
          { kode: "D-08-SFN", nama: "Mukena Safina" } as never,
        ],
      } as never);
      vi.mocked(useHppTemplates).mockReturnValue({
        templates: [
          mockTpl as never,
          { id: "t2", kode_produk: "D-08-SFN", total_hpp: 90000, bahan_items: [] } as never,
        ],
        loading: false,
      });
      const user = userEvent.setup();
      renderPage();
      await user.type(screen.getByPlaceholderText("Cari kode atau nama produk..."), "safina");
      expect(screen.getAllByTestId("hpp-card")).toHaveLength(1);
      expect(screen.getByText("D-08-SFN")).toBeInTheDocument();
    });

    it("search tanpa hasil menampilkan pesan 'tidak ada yang cocok'", async () => {
      const user = userEvent.setup();
      renderPage();
      await user.type(screen.getByPlaceholderText("Cari kode atau nama produk..."), "zzzz");
      expect(screen.getByText(/Tidak ada template HPP yang cocok/)).toBeInTheDocument();
    });

    it("klik tombol Filter memanggil openModal", async () => {
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getByRole("button", { name: "Filter" }));
      expect(mockOpenFilterModal).toHaveBeenCalled();
    });

    it("tombol Filter menampilkan badge count & 'Hapus Filter' saat hasActiveFilter true", () => {
      vi.mocked(useHppTemplateFilter).mockReturnValue({
        applied: { ...DEFAULT_HPP_FILTER, hppMin: "50000" },
        draft: { ...DEFAULT_HPP_FILTER },
        isModalOpen: false,
        openModal: mockOpenFilterModal,
        closeModal: mockCloseFilterModal,
        setDraft: mockSetFilterDraft,
        applyDraft: mockApplyFilterDraft,
        resetAll: mockResetFilters,
        hasActiveFilter: true,
      });
      renderPage();
      expect(screen.getByLabelText(/Filter \(\d+\)/)).toBeInTheDocument();
      expect(screen.getByText("Hapus")).toBeInTheDocument();
    });

    it("klik 'Hapus Filter' memanggil resetAll", async () => {
      vi.mocked(useHppTemplateFilter).mockReturnValue({
        applied: { ...DEFAULT_HPP_FILTER, hppMin: "50000" },
        draft: { ...DEFAULT_HPP_FILTER },
        isModalOpen: false,
        openModal: mockOpenFilterModal,
        closeModal: mockCloseFilterModal,
        setDraft: mockSetFilterDraft,
        applyDraft: mockApplyFilterDraft,
        resetAll: mockResetFilters,
        hasActiveFilter: true,
      });
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getByText("Hapus"));
      expect(mockResetFilters).toHaveBeenCalled();
    });

    it("menampilkan HPPFilterModal saat isModalOpen true", () => {
      vi.mocked(useHppTemplateFilter).mockReturnValue({
        applied: { ...DEFAULT_HPP_FILTER },
        draft: { ...DEFAULT_HPP_FILTER },
        isModalOpen: true,
        openModal: mockOpenFilterModal,
        closeModal: mockCloseFilterModal,
        setDraft: mockSetFilterDraft,
        applyDraft: mockApplyFilterDraft,
        resetAll: mockResetFilters,
        hasActiveFilter: false,
      });
      renderPage();
      expect(screen.getByTestId("hpp-filter-modal")).toBeInTheDocument();
    });

    it("TIDAK menampilkan HPPFilterModal saat isModalOpen false", () => {
      renderPage();
      expect(screen.queryByTestId("hpp-filter-modal")).not.toBeInTheDocument();
    });

    it("search box & filter TIDAK muncul di tab Kalkulator/Harga Dasar", async () => {
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getByText("Kalkulator"));
      expect(
        screen.queryByPlaceholderText("Cari kode atau nama produk..."),
      ).not.toBeInTheDocument();
    });
  });
});
