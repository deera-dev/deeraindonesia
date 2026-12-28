import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../../../shared/testing/TestRouter";

const useProductsMock = vi.fn();
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: (...a: any[]) => (useProductsMock as any)(...a),
}));

vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));

const toastMock = { success: vi.fn(), error: vi.fn() };
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: toastMock }));

vi.mock("../../../shared/components/AdminBottomNav", () => ({
  default: () => <div data-testid="bottom-nav" />,
}));
vi.mock("../../../shared/components/AdminSidebar", () => ({
  default: () => <div data-testid="sidebar" />,
}));

const useBukuPotonganDataMock = vi.fn();
const useSaveExpectedStokMock = vi.fn();
vi.mock("../hooks", () => ({
  useBukuPotonganData: (...a: any[]) => (useBukuPotonganDataMock as any)(...a),
  useSaveExpectedStok: (...a: any[]) => (useSaveExpectedStokMock as any)(...a),
}));

vi.mock("./ProductBukuCard", () => ({
  default: ({ product, isOpen, onToggle, onChangeExpected }) => (
    <div data-testid={`card-${product.kode}`}>
      <button onClick={() => onToggle(product.kode)}>toggle-{product.kode}</button>
      {isOpen && (
        <button onClick={() => onChangeExpected(product.kode, "Midi", "_", "20")}>
          change-{product.kode}
        </button>
      )}
    </div>
  ),
}));

const { default: BukuPotonganPage } = await import("./BukuPotonganPage");

const PRODUCTS = [
  { kode: "D-02-OSK", bahan: "Katun Jepang" },
  { kode: "D-01-OSK", bahan: "Ceruti" },
];
const STOK_ROWS = [
  { kode: "D-01-OSK", size: "Midi", warna: "_", gudang: 10, cideng: 0, tegalgubug: 0 },
];
const EXPECTED_ROWS = [{ kode: "D-01-OSK", size: "Midi", warna: "_", expected_qty: 15 }];

const saveExpectedStokFn = vi.fn();
const reloadFn = vi.fn();

beforeEach(() => {
  useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false });
  useBukuPotonganDataMock.mockReturnValue({
    stokRows: STOK_ROWS,
    expectedRows: EXPECTED_ROWS,
    soldMap: {},
    dikirimMap: {},
    tableError: false,
    loading: false,
    reload: reloadFn,
  });
  useSaveExpectedStokMock.mockReturnValue({ saveExpectedStok: saveExpectedStokFn, saving: false });
  saveExpectedStokFn.mockReset();
  reloadFn.mockReset();
  toastMock.success.mockReset();
  toastMock.error.mockReset();
});

function renderPage() {
  return render(
    <MemoryRouter>
      <BukuPotonganPage />
    </MemoryRouter>,
  );
}

describe("BukuPotonganPage", () => {
  it("menampilkan 'Memuat data...' saat loading", () => {
    useBukuPotonganDataMock.mockReturnValue({
      stokRows: [],
      expectedRows: [],
      soldMap: {},
      tableError: false,
      loading: true,
      reload: vi.fn(),
    });
    renderPage();
    expect(screen.getByText("Memuat data...")).toBeInTheDocument();
  });

  it("judul Cocokkan Stok dengan tab Target produksi aktif dan link ke Stok kelebihan", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Cocokkan Stok" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Target produksi" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Stok kelebihan" })).toHaveAttribute(
      "href",
      "/stok/cocokkan/massal",
    );
  });

  it("menampilkan pesan error tableError saat tabel belum ada", () => {
    useBukuPotonganDataMock.mockReturnValue({
      stokRows: [],
      expectedRows: [],
      soldMap: {},
      tableError: true,
      loading: false,
      reload: vi.fn(),
    });
    renderPage();
    expect(screen.getByText("Data target produksi belum bisa dimuat.")).toBeInTheDocument();
  });

  it("menampilkan legenda formula selisih yang benar (Sisa Stok + Dikirim + Terjual - Target Produksi)", () => {
    renderPage();
    expect(
      screen.getByText(/Sisa Stok \+ Dikirim \+ Terjual.*Target Produksi/),
    ).toBeInTheDocument();
  });

  it("menampilkan daftar produk sesuai urutan dari useProducts() (terbaru dulu, lalu kode), tidak di-override lagi (permintaan Denny 2026-08)", () => {
    renderPage();
    const cards = screen.getAllByTestId(/^card-/);
    expect(cards.map((c) => c.getAttribute("data-testid"))).toEqual([
      "card-D-02-OSK",
      "card-D-01-OSK",
    ]);
  });

  it("filter pencarian berdasarkan kode", () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/Cari/), { target: { value: "D-01" } });
    expect(screen.getByTestId("card-D-01-OSK")).toBeInTheDocument();
    expect(screen.queryByTestId("card-D-02-OSK")).toBeNull();
  });

  it("filter pencarian berdasarkan bahan", () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/Cari/), { target: { value: "katun" } });
    expect(screen.getByTestId("card-D-02-OSK")).toBeInTheDocument();
    expect(screen.queryByTestId("card-D-01-OSK")).toBeNull();
  });

  it("klik 'Buka Semua' expand semua", () => {
    renderPage();
    fireEvent.click(screen.getByText("Buka Semua"));
    expect(screen.getByText("change-D-01-OSK")).toBeInTheDocument();
  });

  it("klik 'Tutup Semua' collapse semua", () => {
    renderPage();
    fireEvent.click(screen.getByText("Buka Semua"));
    fireEvent.click(screen.getByText("Tutup Semua"));
    expect(screen.queryByText("change-D-01-OSK")).toBeNull();
  });

  it("klik toggle kartu membuka/menutup accordion", () => {
    renderPage();
    fireEvent.click(screen.getByText("toggle-D-01-OSK"));
    expect(screen.getByText("change-D-01-OSK")).toBeInTheDocument();
  });

  it("tombol Simpan disabled saat tidak ada changed", () => {
    renderPage();
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("onChangeExpected → changed count muncul di tombol Simpan", () => {
    renderPage();
    fireEvent.click(screen.getByText("toggle-D-01-OSK"));
    fireEvent.click(screen.getByText("change-D-01-OSK"));
    expect(screen.getByRole("button", { name: /Simpan \(1\)/ })).not.toBeDisabled();
  });

  it("handleSave sukses: toast.success, setChanged reset, reload dipanggil", async () => {
    saveExpectedStokFn.mockResolvedValue([]);
    renderPage();
    fireEvent.click(screen.getByText("toggle-D-01-OSK"));
    fireEvent.click(screen.getByText("change-D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Simpan/ }));
    await waitFor(() => expect(toastMock.success).toHaveBeenCalled());
    expect(reloadFn).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("handleSave gagal: toast.error", async () => {
    saveExpectedStokFn.mockRejectedValue(new Error("network error"));
    renderPage();
    fireEvent.click(screen.getByText("toggle-D-01-OSK"));
    fireEvent.click(screen.getByText("change-D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Simpan/ }));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "Gagal menyimpan target produksi. Periksa internet lalu coba lagi.",
      ),
    );
  });

  it("Hanya Selisih toggle: hanya tampilkan produk dengan selisih (tanpa data terjual, stok tersisa != expected)", () => {
    renderPage();
    fireEvent.click(screen.getByText("Hanya Selisih"));
    expect(screen.getByTestId("card-D-01-OSK")).toBeInTheDocument();
    expect(screen.queryByTestId("card-D-02-OSK")).toBeNull();
  });

  it("Hanya Selisih toggle: produk terjual+sisa sudah COCOK dengan expected TIDAK dianggap selisih (bugfix rekonsiliasi)", () => {
    useBukuPotonganDataMock.mockReturnValue({
      stokRows: STOK_ROWS,
      expectedRows: EXPECTED_ROWS,
      soldMap: { "D-01-OSK": { Midi: { _: 5 } } },
      dikirimMap: {},
      tableError: false,
      loading: false,
      reload: reloadFn,
    });
    renderPage();
    fireEvent.click(screen.getByText("Hanya Selisih"));
    expect(screen.queryByTestId("card-D-01-OSK")).toBeNull();
    expect(screen.queryByTestId("card-D-02-OSK")).toBeNull();
  });

  it("Hanya Selisih toggle: produk dikirim(keep terkirim)+sisa sudah COCOK dengan expected TIDAK dianggap selisih", () => {
    useBukuPotonganDataMock.mockReturnValue({
      stokRows: STOK_ROWS,
      expectedRows: EXPECTED_ROWS,
      soldMap: {},
      dikirimMap: { "D-01-OSK": { Midi: { _: 5 } } },
      tableError: false,
      loading: false,
      reload: reloadFn,
    });
    renderPage();
    fireEvent.click(screen.getByText("Hanya Selisih"));
    expect(screen.queryByTestId("card-D-01-OSK")).toBeNull();
    expect(screen.queryByTestId("card-D-02-OSK")).toBeNull();
  });
});
