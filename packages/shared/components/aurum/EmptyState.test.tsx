import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EmptyState, ErrorState } from "./EmptyState";

describe("EmptyState", () => {
  it("render pesan dan tombol tindakan", () => {
    const onClick = vi.fn();
    render(
      <EmptyState message="Belum ada transfer." action={{ label: "Buat Transfer", onClick }} />,
    );
    expect(screen.getByText("Belum ada transfer.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Buat Transfer" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("tanpa action tidak ada tombol", () => {
    render(<EmptyState message="Kosong" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("ErrorState", () => {
  it("role alert dengan judul bawaan dan tombol Coba lagi", () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        message="Gagal memuat produk. Periksa internet lalu coba lagi."
        onRetry={onRetry}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Ada yang gagal");
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
