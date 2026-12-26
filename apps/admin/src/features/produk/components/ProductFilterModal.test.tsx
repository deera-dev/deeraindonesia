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
  belumKePasar: "semua",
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

// Admin: "tambahin juga ke filter, mana aja yang belum pernah dibawa ke
// cideng, mana aja yang belum pernah dibawa ke tegalgubug".
describe("ProductFilterModal — Belum Pernah Ke Pasar", () => {
  it("menampilkan select dengan value draft saat ini", () => {
    renderModal({ draft: { ...DRAFT, belumKePasar: "cideng" } });
    expect(screen.getByLabelText("Belum Pernah Ke Pasar")).toHaveValue("cideng");
  });

  it("ganti pilihan memanggil onChange dengan belumKePasar baru", () => {
    const onChange = vi.fn();
    renderModal({ onChange });
    fireEvent.change(screen.getByLabelText("Belum Pernah Ke Pasar"), {
      target: { value: "tegalgubug" },
    });
    expect(onChange).toHaveBeenCalledWith({ belumKePasar: "tegalgubug" });
  });

  it("opsi mencakup semua/cideng/tegalgubug", () => {
    renderModal();
    const select = screen.getByLabelText("Belum Pernah Ke Pasar");
    const values = [...select.querySelectorAll("option")].map((o) => o.value);
    expect(values).toEqual(["semua", "cideng", "tegalgubug"]);
  });
});
