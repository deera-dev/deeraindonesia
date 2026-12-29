import { fireEvent, render, screen, within } from "@testing-library/react";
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
  foto: "semua",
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

const group = (name: string) => within(screen.getByRole("group", { name }));
const labels = (name: string) =>
  group(name)
    .getAllByRole("button")
    .map((b) => b.textContent);

// Admin: "fitur sold out atau barang udah ga ready lagi ... bisa dengan
// filter atau apapun itu" — filter "Status produk" utk melihat kembali
// produk yang ditandai sold out permanen (discontinued).
describe("ProductFilterModal — Status produk (sold out permanen)", () => {
  it("menandai pilihan draft saat ini dan menampilkan semua pilihan", () => {
    renderModal({ draft: { ...DRAFT, statusProduk: "nonaktif" } });
    expect(labels("Status produk")).toEqual(["Aktif", "Sold out permanen", "Semua"]);
    expect(
      group("Status produk").getByRole("button", { name: "Sold out permanen" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("ganti pilihan memanggil onChange dengan statusProduk baru", () => {
    const onChange = vi.fn();
    renderModal({ onChange });
    fireEvent.click(group("Status produk").getByRole("button", { name: "Semua" }));
    expect(onChange).toHaveBeenCalledWith({ statusProduk: "semua" });
  });
});

// Admin: "tambahin juga ke filter, mana aja yang belum pernah dibawa ke
// cideng, mana aja yang belum pernah dibawa ke tegalgubug".
describe("ProductFilterModal — Belum pernah ke pasar", () => {
  it("menandai pilihan draft saat ini", () => {
    renderModal({ draft: { ...DRAFT, belumKePasar: "cideng" } });
    expect(
      group("Belum pernah ke pasar").getByRole("button", { name: "Belum ke Cideng" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("ganti pilihan memanggil onChange dengan belumKePasar baru", () => {
    const onChange = vi.fn();
    renderModal({ onChange });
    fireEvent.click(
      group("Belum pernah ke pasar").getByRole("button", { name: "Belum ke Tegalgubug" }),
    );
    expect(onChange).toHaveBeenCalledWith({ belumKePasar: "tegalgubug" });
  });
});

describe("ProductFilterModal — isian lain", () => {
  it("urutan, ukuran, warna, lokasi, stok, dan foto dikirim dengan nilai yang sama seperti dulu", () => {
    const onChange = vi.fn();
    renderModal({ onChange, allWarna: ["HITAM", "NAVY"] });
    const tap = (g: string, name: string) =>
      fireEvent.click(group(g).getByRole("button", { name }));
    tap("Urutkan", "Terlaris");
    tap("Urutkan", "Stok paling sedikit");
    tap("Ukuran", "Midi");
    tap("Ada stok di", "Cideng");
    tap("Status stok", "Habis");
    tap("Foto", "Belum ada kolase");
    fireEvent.click(screen.getByRole("radio", { name: "Navy" }));
    expect(onChange.mock.calls.map((c) => c[0])).toEqual([
      { sort: "terlaris" },
      { sort: "stok-sedikit" },
      { size: "Midi" },
      { lokasi: "cideng" },
      { stokStatus: "habis" },
      { foto: "tanpa-kolase" },
      { warna: "NAVY" },
    ]);
  });

  it("harga dan HPP terlipat, terbuka sendiri kalau sudah diisi", () => {
    const { unmount } = renderModal();
    expect(screen.queryByLabelText("Harga jual paling rendah")).toBeNull();
    unmount();
    const onChange = vi.fn();
    renderModal({ onChange, draft: { ...DRAFT, hppMax: "90000" } });
    fireEvent.change(screen.getByLabelText("Harga jual paling rendah"), {
      target: { value: "100000" },
    });
    expect(onChange).toHaveBeenCalledWith({ hargaMin: "100000" });
  });

  it("tombol bawah menyebut jumlah hasil", () => {
    const onApply = vi.fn();
    const onReset = vi.fn();
    renderModal({ previewCount: 12, onApply, onReset });
    fireEvent.click(screen.getByRole("button", { name: "Lihat 12 produk" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onApply).toHaveBeenCalled();
    expect(onReset).toHaveBeenCalled();
  });
});
