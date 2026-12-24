import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import SubTabDropdown from "./SubTabDropdown";

describe("SubTabDropdown", () => {
  it("shows active tab label", () => {
    render(<SubTabDropdown subTab="ringkasan" setSubTab={vi.fn()} />);
    expect(screen.getByText("Ringkasan")).toBeInTheDocument();
  });

  it("shows active tab for stok", () => {
    render(<SubTabDropdown subTab="stok" setSubTab={vi.fn()} />);
    expect(screen.getByText("Stok")).toBeInTheDocument();
  });

  it("opens dropdown on button click", () => {
    render(<SubTabDropdown subTab="ringkasan" setSubTab={vi.fn()} />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByText("Keuangan")).toBeInTheDocument();
  });

  it("calls setSubTab when option selected", () => {
    const setSubTab = vi.fn();
    render(<SubTabDropdown subTab="ringkasan" setSubTab={setSubTab} />);
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByText("Keuangan"));
    expect(setSubTab).toHaveBeenCalledWith("keuangan");
  });

  it("shows the 6 report sub-tabs without Transaksi, which moved to Penjualan", () => {
    render(<SubTabDropdown subTab="ringkasan" setSubTab={vi.fn()} />);
    fireEvent.click(screen.getByRole("button"));
    ["Ringkasan", "Keuangan", "Stok", "Pembeli", "Pasar", "BEP"].forEach((label) => {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    });
    expect(screen.queryByText("Transaksi")).not.toBeInTheDocument();
  });
});
