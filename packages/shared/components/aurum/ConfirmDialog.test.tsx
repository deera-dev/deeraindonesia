import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "./ConfirmDialog";

const base = {
  open: true,
  title: "Hapus produk D-07-OSK?",
  message: "Stok dan riwayat produk ini ikut terhapus.",
  confirmLabel: "Hapus Produk",
};

describe("ConfirmDialog", () => {
  it("render judul, akibat, dan dua tombol", () => {
    render(<ConfirmDialog {...base} onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.getByRole("dialog", { name: base.title })).toBeInTheDocument();
    expect(screen.getByText(base.message)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Batal" })).toBeInTheDocument();
  });

  it("tombol aksi dan batal memanggil callback", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog {...base} danger onConfirm={onConfirm} onCancel={onCancel} />);
    const confirm = screen.getByRole("button", { name: "Hapus Produk" });
    expect(confirm).toHaveClass("aurum-btn--danger");
    fireEvent.click(confirm);
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("loading mengunci kedua tombol", () => {
    render(<ConfirmDialog {...base} loading onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.getByRole("button", { name: "Hapus Produk" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Batal" })).toBeDisabled();
  });

  it("confirmText: tombol aktif hanya setelah teks persis diketik", () => {
    render(
      <ConfirmDialog {...base} confirmText="Cideng" onConfirm={() => {}} onCancel={() => {}} />,
    );
    const confirm = screen.getByRole("button", { name: "Hapus Produk" });
    const input = screen.getByLabelText(/untuk melanjutkan/);
    expect(confirm).toBeDisabled();
    fireEvent.change(input, { target: { value: "cideng" } });
    expect(confirm).toBeDisabled();
    fireEvent.change(input, { target: { value: "Cideng" } });
    expect(confirm).toBeEnabled();
  });
});
