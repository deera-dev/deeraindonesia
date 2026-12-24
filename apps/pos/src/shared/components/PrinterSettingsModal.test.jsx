import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
  LOCATION_LABELS: {},
  getMarketLabel: (l) => l,
  getMarketLocation: () => "gudang",
}));

import PrinterSettingsModal from "./PrinterSettingsModal";

beforeEach(() => localStorage.clear());

describe("PrinterSettingsModal", () => {
  it("uses plain names for the printer and image choices", () => {
    render(<PrinterSettingsModal open onClose={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Printer label" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Printer struk" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Halus" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tajam" })).toBeInTheDocument();
    expect(screen.queryByText(/TSPL|ESC\/POS|Dithering|Biner/)).not.toBeInTheDocument();
  });

  it("shows paper type only for the label printer and trimming only for the receipt printer", () => {
    render(<PrinterSettingsModal open onClose={vi.fn()} />);
    expect(screen.getByText("Jenis kertas")).toBeInTheDocument();
    expect(screen.queryByText("Pangkas pinggir kosong")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Printer struk" }));
    expect(screen.queryByText("Jenis kertas")).not.toBeInTheDocument();
    expect(screen.getByText("Pangkas pinggir kosong")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "80mm (Bawaan)" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("saves only when Simpan Pengaturan is pressed", () => {
    const onClose = vi.fn();
    render(<PrinterSettingsModal open onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Printer struk" }));
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(localStorage.getItem("deera-printer-protocol")).toBeNull();
    expect(onClose).toHaveBeenCalledWith();
  });

  it("saves the choices and returns them", () => {
    const onClose = vi.fn();
    render(<PrinterSettingsModal open onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Printer struk" }));
    fireEvent.click(screen.getByRole("button", { name: "Tajam" }));
    fireEvent.click(screen.getByRole("button", { name: "Simpan Pengaturan" }));
    expect(localStorage.getItem("deera-printer-protocol")).toBe("escpos");
    expect(localStorage.getItem("deera-img-algo")).toBe("binary");
    expect(onClose).toHaveBeenCalledWith(
      expect.objectContaining({ protocol: "escpos", imgAlgo: "binary", paperWidth: "80" }),
    );
  });
});
