import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ProductFilterModal from "./ProductFilterModal";

const DRAFT = {
  size: "",
  warna: "",
  stokStatus: "semua",
  lokasi: "semua",
  hargaMin: "",
  hargaMax: "",
  hppMin: "",
  hppMax: "",
  sort: "terbaru",
  statusProduk: "aktif",
};

function renderModal(overrides = {}) {
  return render(
    <ProductFilterModal
      draft={DRAFT}
      onChange={vi.fn()}
      allWarna={[]}
      previewCount={0}
      onApply={vi.fn()}
      onReset={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />,
  );
}

// Admin: "fitur sold out atau barang udah ga ready lagi ... bisa dengan
// filter atau apapun itu" — filter "Status Produk" utk melihat kembali
// produk yang ditandai sold out permanen (discontinued).
describe("ProductFilterModal — Status Produk (sold out permanen)", () => {
  it("menampilkan select Status Produk dengan value draft saat ini", () => {
    renderModal({ draft: { ...DRAFT, statusProduk: "nonaktif" } });
    expect(screen.getByLabelText("Status Produk")).toHaveValue("nonaktif");
  });

  it("ganti pilihan memanggil onChange dengan statusProduk baru", () => {
    const onChange = vi.fn();
    renderModal({ onChange });
    fireEvent.change(screen.getByLabelText("Status Produk"), { target: { value: "semua" } });
    expect(onChange).toHaveBeenCalledWith({ statusProduk: "semua" });
  });

  it("opsi mencakup aktif/nonaktif/semua", () => {
    renderModal();
    const select = screen.getByLabelText("Status Produk");
    const values = [...select.querySelectorAll("option")].map((o) => o.value);
    expect(values).toEqual(["aktif", "nonaktif", "semua"]);
  });
});
