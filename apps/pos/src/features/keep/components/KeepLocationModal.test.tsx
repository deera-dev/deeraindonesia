import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/marketDay", () => {
  const LOCATION_LABELS = { gudang: "Gudang", cideng: "Cideng", tegalgubug: "Tegalgubug" };
  return {
    LOCATIONS: ["gudang", "cideng", "tegalgubug"],
    LOCATION_LABELS,
    getMarketLabel: (loc) => LOCATION_LABELS[loc] ?? loc,
  };
});

import KeepLocationModal from "./KeepLocationModal";

describe("KeepLocationModal", () => {
  it("menampilkan 3 lokasi, menandai lokasi saat ini", () => {
    render(<KeepLocationModal currentLocation="cideng" onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText(/Gudang/)).toBeInTheDocument();
    expect(screen.getByText(/Cideng \(saat ini\)/)).toBeInTheDocument();
    expect(screen.getByText(/Tegalgubug/)).toBeInTheDocument();
  });

  it("bilang stok baru berkurang saat keep dikirim atau dibayar", () => {
    render(<KeepLocationModal currentLocation="cideng" onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText(/berkurang saat keep dikirim atau dibayar/)).toBeInTheDocument();
  });

  it("klik salah satu lokasi -> onConfirm dgn lokasi itu (satu tap, bukan 2 langkah)", () => {
    const onConfirm = vi.fn();
    render(<KeepLocationModal currentLocation="cideng" onConfirm={onConfirm} onCancel={vi.fn()} />);
    fireEvent.click(screen.getByText(/Tegalgubug/));
    expect(onConfirm).toHaveBeenCalledWith("tegalgubug");
  });

  it("klik Batal, Tutup, atau backdrop -> onCancel, TIDAK memanggil onConfirm", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const { container } = render(
      <KeepLocationModal currentLocation="gudang" onConfirm={onConfirm} onCancel={onCancel} />,
    );
    fireEvent.click(screen.getByText("Batal"));
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    fireEvent.click(container.querySelector(".aurum-modal-scrim") as never);
    expect(onCancel).toHaveBeenCalledTimes(3);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
