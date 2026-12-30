import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useSearchStore } from "../../features/search/store";
import { PageHeader } from "./PageHeader";

describe("PageHeader", () => {
  it("render judul sebagai h1 tanpa subjudul", () => {
    render(<PageHeader title="Hitung Stok" description="Hitung stok fisik per lokasi." />);
    expect(screen.getByRole("heading", { level: 1, name: "Hitung Stok" })).toBeInTheDocument();
    expect(screen.queryByText("Hitung stok fisik per lokasi.")).toBeNull();
  });

  it("angka di samping judul hanya tampil kalau lebih dari 0", () => {
    const { rerender } = render(<PageHeader title="Transfer Stok" count={2} />);
    expect(screen.getByText("2")).toBeInTheDocument();
    rerender(<PageHeader title="Transfer Stok" count={0} />);
    expect(screen.queryByText("0")).toBeNull();
  });

  it("angka pindah ke bawah kalau sempit, judul tidak ikut terpotong", () => {
    render(<PageHeader title="Produk" count={250} />);
    expect(screen.getByRole("heading", { name: "Produk" }).parentElement).toHaveClass("flex-wrap");
  });

  it("tombol kembali hanya muncul kalau onBack diisi", () => {
    const { rerender } = render(<PageHeader title="X" />);
    expect(screen.queryByRole("button", { name: "Kembali" })).toBeNull();
    const onBack = vi.fn();
    rerender(<PageHeader title="X" onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("tombol cari muncul di tiap halaman kalau app punya pencarian", () => {
    act(() => useSearchStore.getState().setReady(true, true));
    const { rerender } = render(<PageHeader title="X" />);
    expect(screen.getByRole("button", { name: "Cari apa saja" })).toBeInTheDocument();
    rerender(<PageHeader title="X" hideSearch />);
    expect(screen.queryByRole("button", { name: "Cari apa saja" })).toBeNull();
    act(() => useSearchStore.getState().setReady(false, false));
  });

  it("render aksi dan menu", () => {
    render(
      <PageHeader title="X" action={<button>Buat Transfer</button>} menu={<button>⋯</button>} />,
    );
    expect(screen.getByRole("button", { name: "Buat Transfer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "⋯" })).toBeInTheDocument();
  });
});
