import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import PetaMapControls from "./PetaMapControls";

function setup(props = {}) {
  const p = {
    locating: false,
    showPelanggan: false,
    onZoomIn: vi.fn(),
    onZoomOut: vi.fn(),
    onLocate: vi.fn(),
    ...props,
  };
  render(<PetaMapControls {...p} />);
  return p;
}

describe("PetaMapControls", () => {
  it("tombol perbesar, perkecil dan lokasi saya memanggil handler", () => {
    const p = setup();
    fireEvent.click(screen.getByRole("button", { name: "Perbesar" }));
    fireEvent.click(screen.getByRole("button", { name: "Perkecil" }));
    fireEvent.click(screen.getByRole("button", { name: "Lokasi saya" }));
    expect(p.onZoomIn).toHaveBeenCalled();
    expect(p.onZoomOut).toHaveBeenCalled();
    expect(p.onLocate).toHaveBeenCalled();
  });

  it("legenda dibuka lewat tombol dan menampilkan pin pelanggan kalau aktif", () => {
    setup({ showPelanggan: true });
    expect(screen.queryByText("Belum didatangi")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Legenda pin" }));
    expect(screen.getByText("Belum didatangi")).toBeInTheDocument();
    expect(screen.getByText("Pelanggan (perkiraan)")).toBeInTheDocument();
  });

  it("tombol lokasi saya mati saat sedang mencari lokasi", () => {
    setup({ locating: true });
    expect(screen.getByRole("button", { name: "Lokasi saya" })).toBeDisabled();
  });

  it("naik kalau kartu toko berikutnya tampil", () => {
    setup({ bottomClass: "bottom-[196px]" });
    expect(screen.getByRole("button", { name: "Lokasi saya" }).parentElement).toHaveClass(
      "bottom-[196px]",
    );
  });
});
