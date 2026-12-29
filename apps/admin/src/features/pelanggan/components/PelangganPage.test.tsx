import { useSearchDialog } from "@deera/shared/features/search/hooks";
import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => null }));
vi.mock("./PelangganDetailModal", () => ({
  default: ({ pelanggan }) => <div data-testid="detail">{pelanggan.nama}</div>,
}));

const routeSearch = { value: {} };
vi.mock("../../../shared/components/GroupChips", () => ({ default: () => null }));
vi.mock("@tanstack/react-router", () => ({ useSearch: () => routeSearch.value }));

const pelangganState = { pelanggan: [] as unknown[], loading: false, error: null as unknown };
vi.mock("../hooks", () => ({ usePelangganList: () => pelangganState }));

vi.mock("../../calon-customer", () => ({
  useCalonCustomerListQuery: () => ({ data: [{ id: "c1" }, { id: "c2" }] }),
  CalonCustomerList: ({ adding }) => (
    <div data-testid="calon-list">{adding ? "form terbuka" : "form tertutup"}</div>
  ),
}));

const { default: PelangganPage } = await import("./PelangganPage");

const LIST = [
  { id: "1", nama: "Bu Ani", no_hp: "0812", alamat: "Cideng" },
  { id: "2", nama: "Pak Budi", no_hp: "", alamat: "" },
];

beforeEach(() => {
  routeSearch.value = {};
  Object.assign(pelangganState, { pelanggan: LIST, loading: false, error: null });
});

describe("PelangganPage", () => {
  it("judul Pelanggan dengan tab Pelanggan dan Calon Pelanggan beserta jumlahnya", () => {
    render(<PelangganPage />);
    expect(screen.getByRole("heading", { name: "Pelanggan" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /^Pelanggan\s*2/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: /Calon Pelanggan\s*2/ })).toBeInTheDocument();
    expect(screen.queryByText("DEERA")).not.toBeInTheDocument();
  });

  it("mencari pelanggan dan membuka detail", () => {
    render(<PelangganPage />);
    fireEvent.change(screen.getByPlaceholderText("Cari nama atau no HP"), {
      target: { value: "budi" },
    });
    expect(screen.queryByText("Bu Ani")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Pak Budi"));
    expect(screen.getByTestId("detail")).toHaveTextContent("Pak Budi");
  });

  it("tombol WA di kartu, hanya untuk yang punya nomor, tidak membuka detail", () => {
    render(<PelangganPage />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName("WA Bu Ani");
    expect(links[0]).toHaveAttribute("href", "https://wa.me/62812?text=Halo%20Bu%20Ani");
    expect(links[0].closest("button")).toBeNull();
  });

  it("tombol Filter bertulisan membuka pilihan dan menampilkan chip filter aktif", () => {
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    const dialog = screen.getByRole("dialog", { name: "Saring pelanggan" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Punya no HP" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Bu Ani")).toBeInTheDocument();
    expect(screen.queryByText("Pak Budi")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hapus filter Punya no HP" }));
    expect(screen.getByText("Pak Budi")).toBeInTheDocument();
  });

  it("pesan ramah saat gagal memuat, tanpa pesan server mentah", () => {
    Object.assign(pelangganState, { pelanggan: [], error: new Error("JWT expired") });
    render(<PelangganPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Periksa internet");
    expect(screen.queryByText("JWT expired")).not.toBeInTheDocument();
  });

  it("halaman kosong menjelaskan pelanggan ditambahkan dari POS", () => {
    Object.assign(pelangganState, { pelanggan: [] });
    render(<PelangganPage />);
    expect(screen.getByText(/ditambahkan dari halaman Pelanggan di POS/)).toBeInTheDocument();
  });

  it("?tab=calon membuka tab Calon dan tombol Tambah Calon ada di header", () => {
    routeSearch.value = { tab: "calon" };
    render(<PelangganPage />);
    expect(screen.getByTestId("calon-list")).toHaveTextContent("form tertutup");
    fireEvent.click(screen.getByRole("button", { name: "+ Tambah Calon" }));
    expect(screen.getByTestId("calon-list")).toHaveTextContent("form terbuka");
  });

  it("tombol Tambah Calon tidak tampil di tab Pelanggan", () => {
    render(<PelangganPage />);
    expect(screen.queryByRole("button", { name: "+ Tambah Calon" })).not.toBeInTheDocument();
  });

  it("hasil pencarian segalanya membuka pelanggan yang dipilih", () => {
    const { result } = renderHook(() => useSearchDialog());
    act(() => result.current.setTarget({ page: "/penjualan/pelanggan", open: "2" }));
    render(<PelangganPage />);
    expect(screen.getByTestId("detail")).toHaveTextContent("Pak Budi");
    act(() =>
      result.current.setTarget({ page: "/penjualan/pelanggan", tab: "calon", create: true }),
    );
    expect(screen.getByTestId("calon-list")).toHaveTextContent("form terbuka");
  });
});
