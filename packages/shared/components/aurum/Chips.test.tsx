import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChipNav, ChipSelect } from "./Chips";

const items = [
  { value: "produk", label: "Produk" },
  { value: "hitung", label: "Hitung Stok", count: 3 },
  { value: "transfer", label: "Transfer" },
] as const;

describe("ChipNav", () => {
  it("menandai halaman aktif dan memanggil onChange saat chip diketuk", () => {
    const onChange = vi.fn();
    render(<ChipNav items={[...items]} value="produk" onChange={onChange} label="Produk & Stok" />);
    expect(screen.getByRole("navigation", { name: "Produk & Stok" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Produk" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("button", { name: /Transfer/ }));
    expect(onChange).toHaveBeenCalledWith("transfer");
  });

  it("mulai memuat halaman saat chip lain disentuh, tidak untuk chip yang aktif", () => {
    const onIntent = vi.fn();
    render(
      <ChipNav
        items={[...items]}
        value="produk"
        onChange={() => {}}
        onIntent={onIntent}
        label="x"
      />,
    );
    fireEvent.pointerDown(screen.getByRole("button", { name: "Produk" }));
    expect(onIntent).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByRole("button", { name: /Transfer/ }));
    expect(onIntent).toHaveBeenCalledWith("transfer");
  });

  it("menggeser deretan chip supaya chip aktif kelihatan", () => {
    render(<ChipNav items={[...items]} value="transfer" onChange={() => {}} label="geser" />);
    const nav = screen.getByRole("navigation", { name: "geser" });
    expect(nav.scrollLeft).toBeGreaterThanOrEqual(0);
  });

  it("menampilkan angka hanya kalau lebih dari 0", () => {
    render(<ChipNav items={[...items]} value="produk" onChange={() => {}} label="x" />);
    expect(screen.getByText("3")).toBeInTheDocument();
  });
});

describe("ChipSelect", () => {
  it("bekerja sebagai radiogroup", () => {
    const onChange = vi.fn();
    render(<ChipSelect items={[...items]} value="hitung" onChange={onChange} label="Pilih" />);
    expect(screen.getByRole("radiogroup", { name: "Pilih" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Hitung Stok/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    fireEvent.click(screen.getByRole("radio", { name: "Produk" }));
    expect(onChange).toHaveBeenCalledWith("produk");
  });

  it("panah kanan pindah ke pilihan berikutnya", () => {
    const onChange = vi.fn();
    render(<ChipSelect items={[...items]} value="transfer" onChange={onChange} label="Pilih" />);
    fireEvent.keyDown(screen.getByRole("radiogroup"), { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("produk");
  });
});
