import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PageHeader } from "./PageHeader";

describe("PageHeader", () => {
  it("render judul sebagai h1 dan penjelasan", () => {
    render(<PageHeader title="Hitung Stok" description="Hitung stok fisik per lokasi." />);
    expect(screen.getByRole("heading", { level: 1, name: "Hitung Stok" })).toBeInTheDocument();
    expect(screen.getByText("Hitung stok fisik per lokasi.")).toBeInTheDocument();
  });

  it("tombol kembali hanya muncul kalau onBack diisi", () => {
    const { rerender } = render(<PageHeader title="X" />);
    expect(screen.queryByRole("button", { name: "Kembali" })).toBeNull();
    const onBack = vi.fn();
    rerender(<PageHeader title="X" onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("render aksi dan menu", () => {
    render(
      <PageHeader title="X" action={<button>Buat Transfer</button>} menu={<button>⋯</button>} />,
    );
    expect(screen.getByRole("button", { name: "Buat Transfer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "⋯" })).toBeInTheDocument();
  });
});
