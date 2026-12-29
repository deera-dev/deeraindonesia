import type { Product } from "@deera/shared/features/products/schema";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SearchModal from "./SearchModal";

const products = [
  { kode: "D-07-OSK", nama: "Gamis Dewi", bahan: "Oscar", image: "gamis-dewi.jpg" },
  { kode: "D-08-SFN", nama: "Mukena Aisyah", bahan: "Sifon", image: "mukena-aisyah.jpg" },
] as unknown as Product[];

function renderModal(props = {}) {
  return render(
    <SearchModal
      open
      query=""
      products={products}
      soldOutSet={new Set()}
      onSetQuery={vi.fn()}
      onSelect={vi.fn()}
      onOpenDetail={vi.fn()}
      onClose={vi.fn()}
      {...props}
    />,
  );
}

describe("SearchModal", () => {
  it("tidak render apa pun saat open=false", () => {
    const { container } = render(
      <SearchModal
        open={false}
        query=""
        products={products}
        soldOutSet={new Set()}
        onSetQuery={vi.fn()}
        onSelect={vi.fn()}
        onOpenDetail={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("menampilkan pesan KETIK KODE ATAU BAHAN saat query kosong", () => {
    renderModal({ query: "" });
    expect(screen.getByText("Ketik kode atau bahan.")).toBeInTheDocument();
  });

  it("menampilkan TIDAK DITEMUKAN saat query tidak cocok", () => {
    renderModal({ query: "zzz" });
    expect(screen.getByText("Produk tidak ditemukan.")).toBeInTheDocument();
  });

  it("menampilkan hasil filter by kode", () => {
    renderModal({ query: "D-07" });
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
    expect(screen.queryByText("D-08-SFN")).toBeNull();
  });

  it("menampilkan hasil filter by bahan", () => {
    renderModal({ query: "sifon" });
    expect(screen.getByText("D-08-SFN")).toBeInTheDocument();
    expect(screen.queryByText("D-07-OSK")).toBeNull();
  });

  it("nama lama tidak dipakai mencari dan tidak ditampilkan", () => {
    renderModal({ query: "aisyah" });
    expect(screen.getByText("Produk tidak ditemukan.")).toBeInTheDocument();
    renderModal({ query: "D-08" });
    expect(screen.getByText("D-08-SFN")).toBeInTheDocument();
    expect(screen.queryByText(/Aisyah/)).toBeNull();
  });

  it("menandai SOLD OUT pada hasil yang ada di soldOutSet", () => {
    renderModal({ query: "oscar", soldOutSet: new Set(["D-07-OSK"]) });
    expect(screen.getByText("Habis")).toBeInTheDocument();
  });

  it("mengetik di input memanggil onSetQuery", () => {
    const onSetQuery = vi.fn();
    renderModal({ onSetQuery });
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "sifon" },
    });
    expect(onSetQuery).toHaveBeenCalledWith("sifon");
  });

  it("Lihat di katalog memanggil onSelect dengan kode produk", () => {
    const onSelect = vi.fn();
    renderModal({ query: "D-07", onSelect });
    fireEvent.click(screen.getByRole("button", { name: "Lihat D-07-OSK di katalog" }));
    expect(onSelect).toHaveBeenCalledWith("D-07-OSK");
  });

  it("Buka detail memanggil onOpenDetail dengan kode produk", () => {
    const onOpenDetail = vi.fn();
    renderModal({ query: "D-07", onOpenDetail });
    fireEvent.click(screen.getByRole("button", { name: "Buka detail D-07-OSK" }));
    expect(onOpenDetail).toHaveBeenCalledWith("D-07-OSK");
  });

  it("klik tombol tutup / overlay memanggil onClose", () => {
    const onClose = vi.fn();
    renderModal({ onClose });
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("seluruh baris (foto, kode, keterangan) membuka detail", () => {
    const onOpenDetail = vi.fn();
    const onSelect = vi.fn();
    renderModal({ query: "oscar", onOpenDetail, onSelect });
    const row = screen.getByRole("button", { name: "Buka detail D-07-OSK" });
    expect(row.querySelector("img")).toBeTruthy();
    fireEvent.click(screen.getByText("Oscar"));
    expect(onOpenDetail).toHaveBeenCalledWith("D-07-OSK");
    expect(onSelect).not.toHaveBeenCalled();
  });
});
