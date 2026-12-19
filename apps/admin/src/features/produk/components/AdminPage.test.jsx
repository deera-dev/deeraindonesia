import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../../../shared/testing/TestRouter";

const navigateMock = vi.fn();
vi.mock("../../notifikasi", () => ({ NotifBell: () => null }));
vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigateMock };
});

const useProductsMock = vi.fn();
const invalidateProductsMock = vi.fn();
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: (...a) => useProductsMock(...a),
  useInvalidateProducts: () => invalidateProductsMock,
}));

const realtimeState = { handler: null };
const channelOnMock = vi.fn();
const channelSubscribeMock = vi.fn();
const channelObj = {
  on: (event, filter, callback) => {
    channelOnMock(event, filter, callback);
    realtimeState.handler = callback;
    return channelObj;
  },
  subscribe: (...a) => {
    channelSubscribeMock(...a);
    return channelObj;
  },
};
const channelMock = vi.fn(() => channelObj);
const removeChannelMock = vi.fn();
vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: {
    channel: (...a) => channelMock(...a),
    removeChannel: (...a) => removeChannelMock(...a),
  },
}));

const signOutMock = vi.fn();
const authState = { user: null };
vi.mock("@deera/shared/features/auth/hooks", () => ({
  signOut: (...a) => signOutMock(...a),
  useAuth: () => authState,
}));

const useKeepQtyByKodeMock = vi.fn(() => ({}));
vi.mock("@deera/shared/features/keep/hooks", () => ({
  useKeepQtyByKode: (...a) => useKeepQtyByKodeMock(...a),
}));

vi.mock("@deera/shared/components/BackToTop", () => ({
  default: () => <div data-testid="back-to-top" />,
}));

const shareProductViaWAMock = vi.fn().mockResolvedValue({ method: "share-file" });
vi.mock("../utils", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    shareProductViaWA: (...a) => shareProductViaWAMock(...a),
  };
});

vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATION_LABELS: { gudang: "Gudang", cideng: "Cideng", tegalgubug: "Tegalgubug" },
}));

vi.mock("@deera/shared/components/ToastContainer", () => ({
  default: () => <div data-testid="toast-container" />,
}));

const toastMock = { success: vi.fn(), error: vi.fn() };
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: toastMock }));

const logHistoryMock = vi.fn();
vi.mock("../../history/hooks", () => ({
  logHistory: (...a) => logHistoryMock(...a),
}));

const DEFAULT_FILTER = {
  size: "",
  warna: "",
  stokStatus: "semua",
  lokasi: "semua",
  hargaMin: "",
  hargaMax: "",
  hppMin: "",
  hppMax: "",
  belumKePasar: "semua",
  sort: "terbaru",
};

const reloadStokMock = vi.fn();
const deleteProductCascadeMock = vi.fn();
const toggleProductDiscontinuedMock = vi.fn();
const openModalMock = vi.fn();
const closeModalMock = vi.fn();
const setDraftMock = vi.fn();
const applyDraftMock = vi.fn();
const resetAllMock = vi.fn();
const useProductFilterMock = vi.fn();
const useStokMapMock = vi.fn();
let badgesMock = {};
vi.mock("../hooks", () => ({
  useStokMap: (...a) => useStokMapMock(...a),
  useKodeBelumKePasar: () => ({}),
  useSoldQtyMap: () => ({}),
  useProductBadges: () => badgesMock,
  useDeleteProductCascade: () => deleteProductCascadeMock,
  useToggleProductDiscontinued: () => toggleProductDiscontinuedMock,
  usePushNotification: vi.fn(),
  useProductFilter: (...a) => useProductFilterMock(...a),
}));

vi.mock("../../../shared/components/AdminBottomNav", () => ({
  default: () => <div data-testid="bottom-nav" />,
}));

vi.mock("../../../shared/components/AdminSidebar", () => ({
  default: () => <div data-testid="sidebar" />,
}));

vi.mock("./ProductCard", () => ({
  default: ({ product, stok, hasStok, onTap, onCopyWA, isCopied }) => (
    <div data-testid={`card-${product.kode}`}>
      <span data-testid={`stok-${product.kode}`}>{JSON.stringify(stok)}</span>
      <span data-testid={`hasStok-${product.kode}`}>{String(hasStok)}</span>
      <button onClick={onTap}>tap-{product.kode}</button>
      <button onClick={onCopyWA}>copy-{product.kode}</button>
      {isCopied && <span>copied</span>}
    </div>
  ),
}));

vi.mock("./ProductDetailModal", () => ({
  default: ({ product, stok, hasStok, onClose, onEdit }) => (
    <div data-testid="detail-modal">
      <span>detail-{product.kode}</span>
      <span data-testid="detail-stok">{JSON.stringify(stok)}</span>
      <span data-testid="detail-hasStok">{String(hasStok)}</span>
      <button onClick={onClose}>close-detail</button>
      <button onClick={onEdit}>edit-{product.kode}</button>
    </div>
  ),
}));

vi.mock("./ProductForm", () => ({
  default: ({ product, onClose, onSaved, onDelete, onToggleDiscontinued }) => (
    <div data-testid="product-form">
      <span>form-{product ? product.kode : "new"}</span>
      <button onClick={onClose}>close-form</button>
      <button onClick={() => onSaved("custom msg")}>save-form</button>
      <button onClick={() => onSaved()}>save-form-default</button>
      {onDelete && <button onClick={onDelete}>delete-from-form</button>}
      {onToggleDiscontinued && (
        <button onClick={() => onToggleDiscontinued(true)}>toggle-discontinued-true</button>
      )}
      {onToggleDiscontinued && (
        <button onClick={() => onToggleDiscontinued(false)}>toggle-discontinued-false</button>
      )}
    </div>
  ),
}));

vi.mock("./ProductFilterModal", () => ({
  default: ({ onApply, onReset, onClose }) => (
    <div data-testid="filter-modal">
      <button onClick={onApply}>apply-filter</button>
      <button onClick={onReset}>reset-filter</button>
      <button onClick={onClose}>close-filter</button>
    </div>
  ),
}));

vi.mock("./BulkShareModal", () => ({
  default: ({ products, onClose, onShared }) => (
    <div data-testid="bulk-share-modal">
      <span data-testid="bulk-share-count">{products?.length ?? 0}</span>
      <button onClick={onClose}>close-bulk-share</button>
      <button onClick={() => onShared(2)}>simulate-shared</button>
    </div>
  ),
}));

vi.mock("./BulkSaveImageModal", () => ({
  default: ({ products, onClose, onSaved }) => (
    <div data-testid="bulk-save-image-modal">
      <span data-testid="bulk-save-image-count">{products?.length ?? 0}</span>
      <button onClick={onClose}>close-bulk-save-image</button>
      <button onClick={() => onSaved(2)}>simulate-saved</button>
    </div>
  ),
}));

const { default: AdminPage } = await import("./AdminPage");

const PRODUCTS = [
  { kode: "D-01-OSK", nama: "Gamis A", bahan: "Ceruti", created_at: "2026-01-01" },
  { kode: "D-02-OSK", nama: "Gamis B", bahan: "Katun", created_at: "2026-03-01" },
  { kode: "D-03-OSK", nama: "Mukena C", bahan: "Sutra", created_at: "2026-02-01" },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  badgesMock = {};
  navigateMock.mockReset();
  useProductsMock.mockReturnValue({ products: [], loading: false, error: null });
  invalidateProductsMock.mockReset();
  channelOnMock.mockReset();
  channelSubscribeMock.mockReset();
  channelMock.mockClear();
  removeChannelMock.mockReset();
  realtimeState.handler = null;
  signOutMock.mockReset();
  authState.user = null;
  shareProductViaWAMock.mockReset().mockResolvedValue({ method: "share-file" });
  toastMock.success.mockReset();
  toastMock.error.mockReset();
  logHistoryMock.mockReset();
  reloadStokMock.mockReset();
  deleteProductCascadeMock.mockReset();
  toggleProductDiscontinuedMock.mockReset().mockResolvedValue();
  openModalMock.mockReset();
  closeModalMock.mockReset();
  setDraftMock.mockReset();
  applyDraftMock.mockReset();
  resetAllMock.mockReset();
  useProductFilterMock.mockReset().mockReturnValue({
    applied: DEFAULT_FILTER,
    draft: DEFAULT_FILTER,
    isModalOpen: false,
    openModal: openModalMock,
    closeModal: closeModalMock,
    setDraft: setDraftMock,
    applyDraft: applyDraftMock,
    resetAll: resetAllMock,
    hasActiveFilter: false,
  });
  useStokMapMock.mockReset().mockReturnValue({ stokMap: {}, reload: reloadStokMock });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AdminPage", () => {
  it("menampilkan 'Memuat produk...' saat loading=true", () => {
    useProductsMock.mockReturnValue({ products: undefined, loading: true, error: null });
    renderPage();
    expect(screen.getByText("Memuat produk...")).toBeInTheDocument();
  });

  it("menampilkan pesan error saat gagal load produk", () => {
    useProductsMock.mockReturnValue({
      products: undefined,
      loading: false,
      error: new Error("fetch gagal"),
    });
    renderPage();
    expect(screen.getByText("fetch gagal")).toBeInTheDocument();
  });

  it("menampilkan empty state saat products kosong", () => {
    useProductsMock.mockReturnValue({ products: [], loading: false, error: null });
    renderPage();
    expect(screen.getByText("Belum ada produk")).toBeInTheDocument();
  });

  it("menampilkan link ke /produksi/record pada empty state", () => {
    useProductsMock.mockReturnValue({ products: [], loading: false, error: null });
    renderPage();
    expect(screen.getByText("Tambah Produk Pertama").closest("a")).toHaveAttribute(
      "href",
      "/produksi/record",
    );
  });

  it("menampilkan produk terurut desc berdasarkan created_at & jumlah produk di header", () => {
    useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
    renderPage();
    expect(screen.getByText(/3 Produk/)).toBeInTheDocument();
    const cards = screen.getAllByTestId(/^card-/).map((el) => el.getAttribute("data-testid"));
    expect(cards).toEqual(["card-D-02-OSK", "card-D-03-OSK", "card-D-01-OSK"]);
  });

  it("menampilkan search input saat products.length > 0", () => {
    useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
    renderPage();
    expect(screen.getByPlaceholderText(/Cari kode, nama, bahan/)).toBeInTheDocument();
  });

  it("filter produk berdasarkan nama (case-insensitive)", () => {
    useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/Cari kode, nama, bahan/), {
      target: { value: "katun" },
    });
    expect(screen.getByTestId("card-D-02-OSK")).toBeInTheDocument();
    expect(screen.queryByTestId("card-D-01-OSK")).toBeNull();
    expect(screen.getByText(/1 produk/)).toBeInTheDocument();
  });

  it("filter produk berdasarkan kode", () => {
    useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/Cari kode, nama, bahan/), {
      target: { value: "D-03" },
    });
    expect(screen.getByTestId("card-D-03-OSK")).toBeInTheDocument();
    expect(screen.queryByTestId("card-D-01-OSK")).toBeNull();
  });

  it("menampilkan 'Tidak ada produk yang cocok' saat search tidak match", () => {
    useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/Cari kode, nama, bahan/), {
      target: { value: "zzz" },
    });
    expect(screen.getByText("Tidak ada produk yang cocok")).toBeInTheDocument();
  });

  it("tidak menampilkan pesan hasil pencarian saat query kosong", () => {
    useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
    renderPage();
    expect(screen.queryByText(/produk ·/)).toBeNull();
  });

  it("produk tanpa nama/bahan tidak crash saat filter (fallback ke string kosong)", () => {
    const withNoNama = [...PRODUCTS, { kode: "D-04-OSK", created_at: "2026-04-01" }];
    useProductsMock.mockReturnValue({ products: withNoNama, loading: false, error: null });
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/Cari kode, nama, bahan/), {
      target: { value: "D-04" },
    });
    expect(screen.getByTestId("card-D-04-OSK")).toBeInTheDocument();
  });

  it("produk tanpa created_at tidak crash di sort (fallback ke string kosong)", () => {
    const withNoDate = [{ kode: "D-05-OSK", nama: "X" }, ...PRODUCTS];
    useProductsMock.mockReturnValue({ products: withNoDate, loading: false, error: null });
    renderPage();
    expect(screen.getAllByTestId(/^card-/).length).toBe(4);
  });

  describe("displayName", () => {
    it("pakai full_name saat user.user_metadata.full_name tersedia", () => {
      authState.user = { email: "a@deera.id", user_metadata: { full_name: "Budi Santoso" } };
      useProductsMock.mockReturnValue({ products: [], loading: false, error: null });
      renderPage();
      expect(screen.getByText(/Budi Santoso/)).toBeInTheDocument();
    });

    it("fallback ke bagian email sebelum '@' saat tanpa full_name", () => {
      authState.user = { email: "kasir1@deera.id" };
      useProductsMock.mockReturnValue({ products: [], loading: false, error: null });
      renderPage();
      expect(screen.getByText(/kasir1/)).toBeInTheDocument();
    });

    it("fallback ke 'Admin' saat user null", () => {
      authState.user = null;
      useProductsMock.mockReturnValue({ products: [], loading: false, error: null });
      renderPage();
      expect(screen.getByText(/Admin/)).toBeInTheDocument();
    });
  });

  it("klik Keluar membuka dialog konfirmasi, belum langsung signOut", () => {
    renderPage();
    fireEvent.click(screen.getByText("Keluar"));
    expect(screen.getByText("Keluar dari Akun?")).toBeInTheDocument();
    expect(signOutMock).not.toHaveBeenCalled();
  });

  it("klik Keluar lalu konfirmasi 'Ya, Keluar' memanggil signOut & navigate ke /login", async () => {
    signOutMock.mockResolvedValue(undefined);
    renderPage();
    fireEvent.click(screen.getByText("Keluar"));
    fireEvent.click(screen.getByText("Ya, Keluar"));
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: "/login", replace: true }));
    expect(signOutMock).toHaveBeenCalled();
  });

  it("klik Keluar lalu Batal tidak memanggil signOut", () => {
    renderPage();
    fireEvent.click(screen.getByText("Keluar"));
    fireEvent.click(screen.getByText("Batal"));
    expect(screen.queryByText("Keluar dari Akun?")).not.toBeInTheDocument();
    expect(signOutMock).not.toHaveBeenCalled();
  });

  it("subscribe ke channel realtime 'admin-transfer-notif' saat mount", () => {
    renderPage();
    expect(channelMock).toHaveBeenCalledWith("admin-transfer-notif");
    expect(channelOnMock).toHaveBeenCalledWith(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "transfers" },
      expect.any(Function),
    );
  });

  it("unmount memanggil removeChannel", () => {
    const { unmount } = renderPage();
    unmount();
    expect(removeChannelMock).toHaveBeenCalledWith(channelObj);
  });

  it("menampilkan notif transfer baru pending dari user lain", () => {
    authState.user = { email: "admin@deera.id" };
    renderPage();
    act(() => {
      realtimeState.handler({
        new: {
          status: "pending",
          created_by: "lain@deera.id",
          created_by_name: "Lain",
          from_location: "gudang",
          to_location: "cideng",
          items: [{ qty: 2 }, { qty: 3 }],
        },
      });
    });
    const notifTitle = screen.getByText("Transfer Baru");
    expect(notifTitle).toBeInTheDocument();
    expect(screen.getByText("Lain")).toBeInTheDocument();
    const notifBox = notifTitle.closest("div");
    expect(notifBox).toHaveTextContent("Gudang");
    expect(notifBox).toHaveTextContent("Cideng");
    expect(notifBox).toHaveTextContent("5 pcs");
  });

  it("tidak menampilkan notif saat created_by === user.email (self)", () => {
    authState.user = { email: "admin@deera.id" };
    renderPage();
    act(() => {
      realtimeState.handler({ new: { status: "pending", created_by: "admin@deera.id" } });
    });
    expect(screen.queryByText("Transfer Baru")).toBeNull();
  });

  it("tidak menampilkan notif saat status bukan pending", () => {
    authState.user = { email: "admin@deera.id" };
    renderPage();
    act(() => {
      realtimeState.handler({ new: { status: "approved", created_by: "lain@deera.id" } });
    });
    expect(screen.queryByText("Transfer Baru")).toBeNull();
  });

  it("tombol X pada notif transfer menutup notif", () => {
    authState.user = { email: "admin@deera.id" };
    renderPage();
    act(() => {
      realtimeState.handler({ new: { status: "pending", created_by: "lain@deera.id", items: [] } });
    });
    fireEvent.click(screen.getByText("X"));
    expect(screen.queryByText("Transfer Baru")).toBeNull();
  });

  it("klik 'Lihat Transfer' menutup notif", () => {
    authState.user = { email: "admin@deera.id" };
    renderPage();
    act(() => {
      realtimeState.handler({ new: { status: "pending", created_by: "lain@deera.id", items: [] } });
    });
    fireEvent.click(screen.getByText("Lihat Transfer"));
    expect(screen.queryByText("Transfer Baru")).toBeNull();
  });

  it("auto-dismiss notif setelah 12 detik", () => {
    vi.useFakeTimers();
    authState.user = { email: "admin@deera.id" };
    renderPage();
    act(() => {
      realtimeState.handler({ new: { status: "pending", created_by: "lain@deera.id", items: [] } });
    });
    expect(screen.getByText("Transfer Baru")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(12000);
    });
    expect(screen.queryByText("Transfer Baru")).toBeNull();
    vi.useRealTimers();
  });

  describe("ProductCard stok prop", () => {
    it("stok fallback ke default { gudang:0, cideng:0, tegalgubug:0, ngorder:0 } saat kode tidak ada di stokMap", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      const stokD02 = JSON.parse(screen.getByTestId("stok-D-02-OSK").textContent);
      expect(stokD02).toEqual({ gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 });
    });
  });

  describe("ProductCard/ProductDetailModal hasStok prop (permintaan Denny 2026-09: jangan HABIS kalau stok belum pernah diisi)", () => {
    it("hasStok=false saat kode TIDAK ada di stokMap sama sekali (belum pernah stok opname)", () => {
      useStokMapMock.mockReturnValue({ stokMap: {}, reload: reloadStokMock });
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      expect(screen.getByTestId("hasStok-D-02-OSK").textContent).toBe("false");
    });

    it("hasStok=true saat kode ADA di stokMap, walau semua nilainya 0 (beneran pernah diisi lalu 0)", () => {
      useStokMapMock.mockReturnValue({
        stokMap: { "D-02-OSK": { gudang: 0, cideng: 0, tegalgubug: 0 } },
        reload: reloadStokMock,
      });
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      expect(screen.getByTestId("hasStok-D-02-OSK").textContent).toBe("true");
    });

    it("detail modal juga menerima hasStok yang sama", () => {
      useStokMapMock.mockReturnValue({ stokMap: {}, reload: reloadStokMock });
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByText("tap-D-01-OSK"));
      expect(screen.getByTestId("detail-hasStok").textContent).toBe("false");
    });
  });

  describe("tap ProductCard → detail modal → edit form", () => {
    it("tap ProductCard membuka ProductDetailModal", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByText("tap-D-01-OSK"));
      expect(screen.getByTestId("detail-modal")).toBeInTheDocument();
      expect(screen.getByText("detail-D-01-OSK")).toBeInTheDocument();
    });

    it("close detail modal menutup modal", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByText("tap-D-01-OSK"));
      fireEvent.click(screen.getByText("close-detail"));
      expect(screen.queryByTestId("detail-modal")).toBeNull();
    });

    it("edit dari detail modal membuka ProductForm dengan produk terkait", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByText("tap-D-01-OSK"));
      fireEvent.click(screen.getByText("edit-D-01-OSK"));
      expect(screen.getByTestId("product-form")).toBeInTheDocument();
      expect(screen.getByText("form-D-01-OSK")).toBeInTheDocument();
    });

    it("close-form dari ProductForm menutup form", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByText("tap-D-01-OSK"));
      fireEvent.click(screen.getByText("edit-D-01-OSK"));
      fireEvent.click(screen.getByText("close-form"));
      expect(screen.queryByTestId("product-form")).toBeNull();
    });

    it("detail modal stok fallback ke default saat tidak ada di stokMap", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByText("tap-D-01-OSK"));
      const stok = JSON.parse(screen.getByTestId("detail-stok").textContent);
      expect(stok.gudang).toBe(0);
      expect(stok.cideng).toBe(0);
      expect(stok.tegalgubug).toBe(0);
    });
  });

  describe("onSaved dari ProductForm", () => {
    function openForm() {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByText("tap-D-01-OSK"));
      fireEvent.click(screen.getByText("edit-D-01-OSK"));
    }

    it("menutup form, invalidate, reload stok, & toast sukses (custom msg)", () => {
      openForm();
      fireEvent.click(screen.getByText("save-form"));
      expect(screen.queryByTestId("product-form")).toBeNull();
      expect(invalidateProductsMock).toHaveBeenCalled();
      expect(reloadStokMock).toHaveBeenCalled();
      expect(toastMock.success).toHaveBeenCalledWith("custom msg");
    });

    it("onSaved tanpa pesan → default toast", () => {
      openForm();
      fireEvent.click(screen.getByText("save-form-default"));
      expect(toastMock.success).toHaveBeenCalledWith("Produk berhasil disimpan.");
    });
  });

  describe("delete flow", () => {
    function openDeleteModal() {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByText("tap-D-01-OSK"));
      fireEvent.click(screen.getByText("edit-D-01-OSK"));
      fireEvent.click(screen.getByText("delete-from-form"));
    }

    it("delete-from-form membuka modal konfirmasi & menutup form", () => {
      openDeleteModal();
      expect(screen.queryByTestId("product-form")).toBeNull();
      const deleteTitle = screen.getByText("Hapus Produk");
      expect(deleteTitle).toBeInTheDocument();
      const deleteModal = deleteTitle.closest("div");
      expect(deleteModal).toHaveTextContent("D-01-OSK");
      expect(deleteModal).toHaveTextContent("Gamis A");
    });

    it("Batal pada modal hapus menutup modal tanpa delete", () => {
      openDeleteModal();
      fireEvent.click(screen.getByRole("button", { name: "Batal" }));
      expect(screen.queryByText("Hapus Produk")).toBeNull();
      expect(deleteProductCascadeMock).not.toHaveBeenCalled();
    });

    it("confirmDelete sukses: cascade, logHistory, invalidate, reload, toast, tutup modal", async () => {
      deleteProductCascadeMock.mockResolvedValue(undefined);
      logHistoryMock.mockResolvedValue(undefined);
      openDeleteModal();
      fireEvent.click(screen.getByRole("button", { name: "Hapus Semua" }));
      await waitFor(() => {
        expect(deleteProductCascadeMock).toHaveBeenCalledWith("D-01-OSK");
      });
      expect(logHistoryMock).toHaveBeenCalledWith(
        expect.objectContaining({ action: "hapus", category: "produk", kode: "D-01-OSK" }),
      );
      expect(invalidateProductsMock).toHaveBeenCalled();
      expect(reloadStokMock).toHaveBeenCalled();
      expect(toastMock.success).toHaveBeenCalledWith("D-01-OSK berhasil dihapus.");
      expect(screen.queryByText("Hapus Produk")).toBeNull();
    });

    it("confirmDelete gagal: toast error & modal tetap terbuka", async () => {
      deleteProductCascadeMock.mockRejectedValue(new Error("network err"));
      openDeleteModal();
      fireEvent.click(screen.getByRole("button", { name: "Hapus Semua" }));
      await waitFor(() => {
        expect(toastMock.error).toHaveBeenCalledWith("Gagal hapus produk: network err");
      });
      expect(screen.getByText("Hapus Produk")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Hapus Semua" })).not.toBeDisabled();
    });
  });

  // Admin: "fitur sold out atau barang udah ga ready lagi dan udah ga
  // bakal ada lagi ... kalau button ini diklik, produk tersebut
  // dihilangkan aja dari list produk active, tapi nanti bisa tetap
  // dilihat, bisa dengan filter".
  describe("toggle sold out permanen (discontinued) dari ProductForm", () => {
    function openForm() {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByText("tap-D-01-OSK"));
      fireEvent.click(screen.getByText("edit-D-01-OSK"));
    }

    it("tandai sold out: memanggil toggleProductDiscontinued(kode, true, product), invalidate, tutup form, toast", async () => {
      openForm();
      fireEvent.click(screen.getByText("toggle-discontinued-true"));
      await waitFor(() => expect(toggleProductDiscontinuedMock).toHaveBeenCalled());
      expect(toggleProductDiscontinuedMock).toHaveBeenCalledWith(
        "D-01-OSK",
        true,
        expect.objectContaining({ kode: "D-01-OSK" }),
      );
      expect(invalidateProductsMock).toHaveBeenCalled();
      expect(screen.queryByTestId("product-form")).toBeNull();
      expect(toastMock.success).toHaveBeenCalledWith(
        "D-01-OSK ditandai sold out permanen — disembunyikan dari list aktif.",
      );
    });

    it("aktifkan kembali: memanggil toggleProductDiscontinued(kode, false, product) & toast berbeda", async () => {
      openForm();
      fireEvent.click(screen.getByText("toggle-discontinued-false"));
      await waitFor(() =>
        expect(toggleProductDiscontinuedMock).toHaveBeenCalledWith(
          "D-01-OSK",
          false,
          expect.anything(),
        ),
      );
      expect(toastMock.success).toHaveBeenCalledWith("D-01-OSK diaktifkan kembali.");
    });
  });

  describe("handleShareWA", () => {
    it("memanggil shareProductViaWA & set copied state, clear setelah 3000ms", async () => {
      vi.useFakeTimers();
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();

      fireEvent.click(screen.getByText("copy-D-01-OSK"));
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(shareProductViaWAMock).toHaveBeenCalledWith(
        expect.objectContaining({ kode: "D-01-OSK" }),
      );
      expect(screen.getByTestId("card-D-01-OSK").textContent).toContain("copied");

      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(screen.getByTestId("card-D-01-OSK").textContent).not.toContain("copied");

      vi.useRealTimers();
    });

    it("tidak crash saat shareProductViaWA melempar error", async () => {
      shareProductViaWAMock.mockRejectedValue(new Error("share error"));
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();

      fireEvent.click(screen.getByText("copy-D-01-OSK"));
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(screen.getByTestId("card-D-01-OSK")).toBeInTheDocument();
    });

    it("TIDAK set copied state saat shareProductViaWA resolve method 'wa-link' (bukan konfirmasi terkirim)", async () => {
      shareProductViaWAMock.mockResolvedValue({ method: "wa-link" });
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();

      fireEvent.click(screen.getByText("copy-D-01-OSK"));
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(screen.getByTestId("card-D-01-OSK").textContent).not.toContain("copied");
    });

    it("TIDAK set copied state saat shareProductViaWA resolve method 'aborted'", async () => {
      shareProductViaWAMock.mockResolvedValue({ method: "aborted" });
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();

      fireEvent.click(screen.getByText("copy-D-01-OSK"));
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(screen.getByTestId("card-D-01-OSK").textContent).not.toContain("copied");
    });
  });

  describe("Filter modal wiring", () => {
    it("tombol Filter memanggil openModal", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByLabelText("Filter"));
      expect(openModalMock).toHaveBeenCalled();
    });

    it("ProductFilterModal dirender saat isModalOpen true", () => {
      useProductFilterMock.mockReturnValue({
        applied: DEFAULT_FILTER,
        draft: DEFAULT_FILTER,
        isModalOpen: true,
        openModal: openModalMock,
        closeModal: closeModalMock,
        setDraft: setDraftMock,
        applyDraft: applyDraftMock,
        resetAll: resetAllMock,
        hasActiveFilter: false,
      });
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      expect(screen.getByTestId("filter-modal")).toBeInTheDocument();
    });

    it("label tombol Filter menampilkan jumlah hasil saat hasActiveFilter true", () => {
      useProductFilterMock.mockReturnValue({
        applied: DEFAULT_FILTER,
        draft: DEFAULT_FILTER,
        isModalOpen: false,
        openModal: openModalMock,
        closeModal: closeModalMock,
        setDraft: setDraftMock,
        applyDraft: applyDraftMock,
        resetAll: resetAllMock,
        hasActiveFilter: true,
      });
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      expect(screen.getByLabelText("Filter (3)")).toBeInTheDocument();
      expect(screen.getByText("Hapus Filter")).toBeInTheDocument();
    });

    it("klik 'Hapus Filter' memanggil resetAll", () => {
      useProductFilterMock.mockReturnValue({
        applied: DEFAULT_FILTER,
        draft: DEFAULT_FILTER,
        isModalOpen: false,
        openModal: openModalMock,
        closeModal: closeModalMock,
        setDraft: setDraftMock,
        applyDraft: applyDraftMock,
        resetAll: resetAllMock,
        hasActiveFilter: true,
      });
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByText("Hapus Filter"));
      expect(resetAllMock).toHaveBeenCalled();
    });
  });

  describe("Bagikan (BulkShareModal wiring, tombol dipendekkan dari 'Share Banyak' 2026-09)", () => {
    it("tombol 'Bagikan' hanya tampil saat ada produk (search bar dirender)", () => {
      useProductsMock.mockReturnValue({ products: [], loading: false, error: null });
      renderPage();
      expect(screen.queryByLabelText("Bagikan")).toBeNull();
    });

    it("BulkShareModal TIDAK dirender secara default", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      expect(screen.queryByTestId("bulk-share-modal")).toBeNull();
    });

    it("klik 'Bagikan' membuka BulkShareModal dengan seluruh produk (bukan hasil filter/search)", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByLabelText("Bagikan"));
      expect(screen.getByTestId("bulk-share-modal")).toBeInTheDocument();
      expect(screen.getByTestId("bulk-share-count").textContent).toBe("3");
    });

    it("close-bulk-share menutup modal", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByLabelText("Bagikan"));
      fireEvent.click(screen.getByText("close-bulk-share"));
      expect(screen.queryByTestId("bulk-share-modal")).toBeNull();
    });

    it("onShared menutup modal & menampilkan toast sukses dengan jumlah produk", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByLabelText("Bagikan"));
      fireEvent.click(screen.getByText("simulate-shared"));
      expect(toastMock.success).toHaveBeenCalledWith("2 produk berhasil dibagikan.");
    });
  });

  describe("Unduh (BulkSaveImageModal wiring, tombol dipendekkan dari 'Unduh Gambar' 2026-10)", () => {
    it("tombol 'Unduh' hanya tampil saat ada produk (search bar dirender)", () => {
      useProductsMock.mockReturnValue({ products: [], loading: false, error: null });
      renderPage();
      expect(screen.queryByLabelText("Unduh")).toBeNull();
    });

    it("BulkSaveImageModal TIDAK dirender secara default", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      expect(screen.queryByTestId("bulk-save-image-modal")).toBeNull();
    });

    it("klik 'Unduh' membuka BulkSaveImageModal dengan seluruh produk (bukan hasil filter/search)", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByLabelText("Unduh"));
      expect(screen.getByTestId("bulk-save-image-modal")).toBeInTheDocument();
      expect(screen.getByTestId("bulk-save-image-count").textContent).toBe("3");
    });

    it("close-bulk-save-image menutup modal", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByLabelText("Unduh"));
      fireEvent.click(screen.getByText("close-bulk-save-image"));
      expect(screen.queryByTestId("bulk-save-image-modal")).toBeNull();
    });

    it("onSaved menutup modal & menampilkan toast sukses dengan jumlah gambar", () => {
      useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
      renderPage();
      fireEvent.click(screen.getByLabelText("Unduh"));
      fireEvent.click(screen.getByText("simulate-saved"));
      expect(toastMock.success).toHaveBeenCalledWith("2 gambar berhasil diunduh.");
    });
  });

  it("toolbar berisi ikon Filter, Bagikan, Unduh — tanpa Blast & tanpa menu Aksi", () => {
    useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
    renderPage();
    expect(screen.queryByText("Aksi ▾")).toBeNull();
    expect(screen.getByLabelText("Filter")).toBeInTheDocument();
    expect(screen.queryByText("Blast")).toBeNull();
    expect(screen.getByLabelText("Bagikan")).toBeInTheDocument();
    expect(screen.getByLabelText("Unduh")).toBeInTheDocument();
  });

  it("renders BackToTop", () => {
    useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
    renderPage();
    expect(screen.getByTestId("back-to-top")).toBeInTheDocument();
  });

  it("legenda produk istimewa + filter menyaring produk berlencana", async () => {
    badgesMock = { "D-02-OSK": "terbaru" };
    useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false, error: null });
    renderPage();
    expect(screen.getByTestId("badge-legend")).toBeInTheDocument();
    expect(screen.getAllByTestId(/^card-/)).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: /Istimewa/ }));
    expect(screen.getAllByTestId(/^card-/)).toHaveLength(1);
    expect(screen.getByTestId("card-D-02-OSK")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Istimewa/ }));
    expect(screen.getAllByTestId(/^card-/)).toHaveLength(3);
  });
});
