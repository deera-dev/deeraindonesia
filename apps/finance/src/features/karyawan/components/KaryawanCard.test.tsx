import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import KaryawanCard from "./KaryawanCard";

const kAktif = {
  id: "k1",
  nama: "BUDI",
  tim: "jahit",
  no_rekening: "1234567",
  nama_bank: "BCA",
  aktif: true,
};
const kNonAktif = { ...kAktif, aktif: false };
const openMenu = () => fireEvent.click(screen.getByRole("button", { name: "Menu BUDI" }));

describe("KaryawanCard", () => {
  it("renders nama", () => {
    render(<KaryawanCard k={kAktif} onEdit={vi.fn()} onToggleAktif={vi.fn()} />);
    expect(screen.getByText("BUDI")).toBeInTheDocument();
  });

  it("renders rekening and bank", () => {
    render(<KaryawanCard k={kAktif} onEdit={vi.fn()} onToggleAktif={vi.fn()} />);
    expect(screen.getByText(/BCA/)).toBeInTheDocument();
    expect(screen.getByText(/1234567/)).toBeInTheDocument();
  });

  it("shows Non-aktifkan button when aktif=true", () => {
    render(<KaryawanCard k={kAktif} onEdit={vi.fn()} onToggleAktif={vi.fn()} />);
    openMenu();
    expect(screen.getByText("Non-aktifkan")).toBeInTheDocument();
  });

  it("shows Aktifkan button when aktif=false", () => {
    render(<KaryawanCard k={kNonAktif} onEdit={vi.fn()} onToggleAktif={vi.fn()} />);
    openMenu();
    expect(screen.getByText("Aktifkan")).toBeInTheDocument();
  });

  it("shows non-aktif badge when aktif=false", () => {
    render(<KaryawanCard k={kNonAktif} onEdit={vi.fn()} onToggleAktif={vi.fn()} />);
    expect(screen.getByText("Non-aktif")).toBeInTheDocument();
  });

  it("a tap on the row, marked Ubah, opens the form", () => {
    const onEdit = vi.fn();
    render(<KaryawanCard k={kAktif} onEdit={onEdit} onToggleAktif={vi.fn()} />);
    fireEvent.click(screen.getByText("Ubah"));
    expect(onEdit).toHaveBeenCalledWith(kAktif);
  });

  it("calls onToggleAktif with k when toggle button clicked", () => {
    const onToggleAktif = vi.fn();
    render(<KaryawanCard k={kAktif} onEdit={vi.fn()} onToggleAktif={onToggleAktif} />);
    openMenu();
    fireEvent.click(screen.getByText("Non-aktifkan"));
    expect(onToggleAktif).toHaveBeenCalledWith(kAktif);
  });

  it("dims someone who is not active", () => {
    const { container } = render(
      <KaryawanCard k={kNonAktif} onEdit={vi.fn()} onToggleAktif={vi.fn()} />,
    );
    expect(container.querySelector("article")).toHaveClass("opacity-60");
  });
});

describe("KaryawanCard — null rekening/bank", () => {
  it("says so when there is no bank number", () => {
    const k = { ...kAktif, no_rekening: null, nama_bank: null };
    render(<KaryawanCard k={k} onEdit={vi.fn()} onToggleAktif={vi.fn()} />);
    expect(screen.getByText("Belum ada rekening")).toBeInTheDocument();
  });
});
