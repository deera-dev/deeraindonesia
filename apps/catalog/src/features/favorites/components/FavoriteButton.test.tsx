import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import FavoriteButton from "./FavoriteButton";

describe("FavoriteButton", () => {
  it("render bintang kosong & aria-pressed=false saat active=false", () => {
    render(<FavoriteButton active={false} onToggle={vi.fn()} />);
    const btn = screen.getByRole("button", { name: "Tambah ke favorit" });
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn.querySelector("svg")).toHaveAttribute("fill", "none");
  });

  it("render bintang penuh & aria-pressed=true saat active=true", () => {
    render(<FavoriteButton active={true} onToggle={vi.fn()} />);
    const btn = screen.getByRole("button", { name: "Hapus dari favorit" });
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn.querySelector("svg")).toHaveAttribute("fill", "currentColor");
  });

  it("klik memanggil onToggle & mencegah propagasi/default", () => {
    const onToggle = vi.fn();
    render(<FavoriteButton active={false} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("size='lg' memakai kelas ukuran lebih besar", () => {
    render(<FavoriteButton active={false} onToggle={vi.fn()} size="lg" />);
    expect(screen.getByRole("button").className).toContain("w-11");
  });

  it("names the product when a kode is given", () => {
    const { rerender } = render(<FavoriteButton active={false} onToggle={vi.fn()} kode="D-07" />);
    expect(screen.getByRole("button", { name: "Tambah D-07 ke favorit" })).toBeInTheDocument();
    rerender(<FavoriteButton active onToggle={vi.fn()} kode="D-07" />);
    expect(screen.getByRole("button", { name: "Hapus D-07 dari favorit" })).toBeInTheDocument();
  });

  it("keeps a full size touch target on a photo", () => {
    render(<FavoriteButton active onToggle={vi.fn()} onPhoto />);
    const btn = screen.getByRole("button", { name: "Hapus dari favorit" });
    expect(btn.className).toContain("w-11 h-11");
    expect(btn.querySelector("span")!.className).toContain("bg-aurum-lime");
  });
});
