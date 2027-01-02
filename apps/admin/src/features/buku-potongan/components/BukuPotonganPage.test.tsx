import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
  default: ({ product, lines, isOpen, onToggle, onChangeExpected }) => (
    <div data-testid={`card-${product.kode}`}>
      <span data-testid={`lines-${product.kode}`}>
        {lines
          .map((l) => [l.size, l.warna, l.target, l.terjual, l.dikirim, l.stok, l.selisih])
          .join(";")}
      </span>
      <button onClick={() => onToggle(product.kode)}>toggle-{product.kode}</button>
      {isOpen && (
        <button onClick={() => onChangeExpected(product.kode, "Midi", "_", "20")}>
          change-{product.kode}
        </button>
      )}
      {isOpen && (
        <button onClick={() => onChangeExpected(product.kode, "Midi", "_", "10")}>
          match-{product.kode}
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

const showDifferences = () => fireEvent.click(screen.getByRole("button", { name: /^Ada selisih/ }));

describe("BukuPotonganPage", () => {
  it("opens on every product, with the ones that differ counted next to it", () => {
    renderPage();
    const [all, differ] = within(screen.getByRole("group", { name: "Tampilkan" })).getAllByRole(
      "button",
    );
    expect(all).toHaveTextContent(/^Semua$/);
    expect(all).toHaveAttribute("aria-pressed", "true");
    expect(differ).toHaveTextContent(/^Ada selisih\s*1$/);
    expect(screen.getAllByTestId(/^card-/)).toHaveLength(2);
  });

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
    fireEvent.click(screen.getByRole("button", { name: "Arti selisih" }));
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

  it("klik 'Buka semua' expand semua", () => {
    renderPage();
    fireEvent.click(screen.getByText("Buka semua"));
    expect(screen.getByText("change-D-01-OSK")).toBeInTheDocument();
  });

  it("klik 'Tutup semua' collapse semua", () => {
    renderPage();
    fireEvent.click(screen.getByText("Buka semua"));
    fireEvent.click(screen.getByText("Tutup semua"));
    expect(screen.queryByText("change-D-01-OSK")).toBeNull();
  });

  it("klik toggle kartu membuka/menutup accordion", () => {
    renderPage();
    fireEvent.click(screen.getByText("toggle-D-01-OSK"));
    expect(screen.getByText("change-D-01-OSK")).toBeInTheDocument();
  });

  it("tombol Simpan baru muncul setelah ada yang diubah", () => {
    renderPage();
    expect(screen.queryByRole("button", { name: "Simpan" })).toBeNull();
  });

  it("onChangeExpected → jumlah yang diubah muncul di sebelah Simpan", () => {
    renderPage();
    fireEvent.click(screen.getByText("toggle-D-01-OSK"));
    fireEvent.click(screen.getByText("change-D-01-OSK"));
    expect(screen.getByRole("status")).toHaveTextContent("1 target diubah");
    expect(screen.getByRole("button", { name: "Simpan" })).toBeEnabled();
  });

  it("handleSave sukses: toast.success, setChanged reset, reload dipanggil", async () => {
    saveExpectedStokFn.mockResolvedValue([]);
    renderPage();
    fireEvent.click(screen.getByText("toggle-D-01-OSK"));
    fireEvent.click(screen.getByText("change-D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Simpan/ }));
    await waitFor(() =>
      expect(toastMock.success).toHaveBeenCalledWith("1 baris target produksi tersimpan."),
    );
    expect(saveExpectedStokFn).toHaveBeenCalledWith([
      { kode: "D-01-OSK", size: "Midi", warna: "_", expected_qty: 20 },
    ]);
    expect(reloadFn).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Simpan" })).toBeNull();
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

  it("Ada selisih: hanya tampilkan produk dengan selisih (tanpa data terjual, stok tersisa != expected)", () => {
    renderPage();
    showDifferences();
    expect(screen.getByTestId("card-D-01-OSK")).toBeInTheDocument();
    expect(screen.queryByTestId("card-D-02-OSK")).toBeNull();
  });

  it("Ada selisih: produk terjual+sisa sudah COCOK dengan expected TIDAK dianggap selisih (bugfix rekonsiliasi)", () => {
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
    showDifferences();
    expect(screen.queryByTestId("card-D-01-OSK")).toBeNull();
    expect(screen.queryByTestId("card-D-02-OSK")).toBeNull();
  });

  it("Ada selisih: produk dikirim(keep terkirim)+sisa sudah COCOK dengan expected TIDAK dianggap selisih", () => {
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
    showDifferences();
    expect(screen.queryByTestId("card-D-01-OSK")).toBeNull();
    expect(screen.queryByTestId("card-D-02-OSK")).toBeNull();
  });

  it("goods out on Ngorder are still stock, not a shortage", () => {
    useBukuPotonganDataMock.mockReturnValue({
      stokRows: [{ ...STOK_ROWS[0], ngorder: 5 }],
      expectedRows: EXPECTED_ROWS,
      soldMap: {},
      dikirimMap: {},
      tableError: false,
      loading: false,
      reload: reloadFn,
    });
    renderPage();
    showDifferences();
    expect(screen.queryByTestId("card-D-01-OSK")).toBeNull();
  });

  it("yang sedang diubah tidak hilang dari daftar walau jadi cocok, dan tidak disimpan kalau kembali ke semula", () => {
    renderPage();
    showDifferences();
    fireEvent.click(screen.getByText("toggle-D-01-OSK"));
    fireEvent.click(screen.getByText("match-D-01-OSK"));
    expect(screen.getByTestId("lines-D-01-OSK")).toHaveTextContent("Midi,_,10,0,0,10,0");
    expect(screen.getByTestId("card-D-01-OSK")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("1 target diubah");
  });
});
