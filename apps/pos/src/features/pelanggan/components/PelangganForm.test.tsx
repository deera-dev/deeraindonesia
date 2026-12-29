import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import PelangganForm from "./PelangganForm";

describe("PelangganForm", () => {
  it("renders name input", () => {
    render(<PelangganForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} saving={false} />);
    expect(screen.getByPlaceholderText("IBU SARI")).toBeInTheDocument();
  });

  it("pre-fills existing pelanggan data", () => {
    render(
      <PelangganForm
        initial={{ nama: "BUDI", no_hp: "081" }}
        onSave={vi.fn()}
        onCancel={vi.fn()}
        saving={false}
      />,
    );
    expect(screen.getByDisplayValue("BUDI")).toBeInTheDocument();
    expect(screen.getByDisplayValue("081")).toBeInTheDocument();
  });

  it("calls onSave with nama when submitted", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<PelangganForm initial={null} onSave={onSave} onCancel={vi.fn()} saving={false} />);
    fireEvent.change(screen.getByPlaceholderText("IBU SARI"), { target: { value: "WIDARI" } });
    fireEvent.submit(
      screen.getByRole("button", { name: /Simpan/i }).closest("form")! ??
        document.querySelector("form"),
    );
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ nama: "WIDARI" })),
    );
  });

  it("shows error when nama is empty", async () => {
    render(<PelangganForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} saving={false} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(screen.getByText("Nama pelanggan belum diisi.")).toBeInTheDocument(),
    );
  });

  it("calls onCancel when Batal clicked", () => {
    const onCancel = vi.fn();
    render(<PelangganForm initial={null} onSave={vi.fn()} onCancel={onCancel} saving={false} />);
    fireEvent.click(screen.getByText("Batal"));
    expect(onCancel).toHaveBeenCalled();
  });

  it("offers Hapus only when it can delete", () => {
    const onDelete = vi.fn();
    const onSave = vi.fn();
    const props = { initial: { nama: "BUDI" }, onSave, onCancel: vi.fn(), saving: false };
    const { rerender } = render(<PelangganForm {...props} />);
    expect(screen.queryByRole("button", { name: "Hapus" })).not.toBeInTheDocument();
    rerender(<PelangganForm {...props} onDelete={onDelete} />);
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    expect(onDelete).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("locks the buttons while saving", () => {
    render(<PelangganForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} saving={true} />);
    expect(screen.getByRole("button", { name: "Simpan Pelanggan" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Batal" })).toBeDisabled();
  });

  it("shows a friendly message when saving fails", async () => {
    const onSave = vi.fn().mockRejectedValue(new Error("Failed to fetch"));
    render(<PelangganForm initial={null} onSave={onSave} onCancel={vi.fn()} saving={false} />);
    fireEvent.change(screen.getByLabelText("Nama"), { target: { value: "SARI" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Pelanggan" }));
    expect(await screen.findByText(/Gagal menyimpan pelanggan/)).toBeInTheDocument();
  });

  it("uppercases name input", () => {
    render(<PelangganForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} saving={false} />);
    const nameInput = screen.getByPlaceholderText("IBU SARI");
    fireEvent.change(nameInput, { target: { value: "budi" } });
    expect((nameInput as HTMLInputElement).value).toBe("BUDI");
  });
});
