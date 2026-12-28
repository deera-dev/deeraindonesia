import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_BULK_FILTER } from "../utils";
import BulkProductFilters from "./BulkProductFilters";

const PRODUCTS = [
  { kode: "D-01", variants: [{ size: "Midi" }, { size: "Gamis" }] },
  { kode: "D-02", variants: [{ size: "Midi" }] },
];

describe("BulkProductFilters", () => {
  it("ganti urutan memanggil onChange dengan sort baru", () => {
    const onChange = vi.fn();
    render(
      <BulkProductFilters filter={DEFAULT_BULK_FILTER} onChange={onChange} products={PRODUCTS} />,
    );
    fireEvent.change(screen.getByLabelText("Urutkan"), { target: { value: "stok-terbanyak" } });
    expect(onChange).toHaveBeenCalledWith({ sort: "stok-terbanyak" });
  });

  it("panel filter tertutup di awal, terbuka saat tombol Filter diklik, ukuran diambil dari produk", () => {
    const onChange = vi.fn();
    render(
      <BulkProductFilters filter={DEFAULT_BULK_FILTER} onChange={onChange} products={PRODUCTS} />,
    );
    expect(screen.queryByLabelText("Foto")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    const ukuran = screen.getByLabelText("Ukuran");
    expect([...(ukuran as HTMLSelectElement).options].map((o) => o.value)).toEqual([
      "",
      "Gamis",
      "Midi",
    ]);
    fireEvent.change(screen.getByLabelText("Foto"), { target: { value: "kolase" } });
    expect(onChange).toHaveBeenCalledWith({ foto: "kolase" });
  });

  it("jumlah filter aktif tampil di tombol, Reset filter mempertahankan urutan", () => {
    const onChange = vi.fn();
    render(
      <BulkProductFilters
        filter={{ ...DEFAULT_BULK_FILTER, sort: "kode-az", foto: "kolase", stokStatus: "ada" }}
        onChange={onChange}
        products={PRODUCTS}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Filter (2)" }));
    fireEvent.click(screen.getByText("Reset filter"));
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_BULK_FILTER, sort: "kode-az" });
  });
});
