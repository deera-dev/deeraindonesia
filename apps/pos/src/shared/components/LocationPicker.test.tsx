import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/marketDay", () => ({
  getMarketLocation: vi.fn(() => "cideng"),
  getMarketLabel: (l) => ({ gudang: "Gudang", cideng: "Cideng", tegalgubug: "Tegalgubug" })[l],
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
}));

import LocationPicker from "./LocationPicker";

describe("LocationPicker", () => {
  it("shows the market of the day as automatic", () => {
    render(<LocationPicker location="cideng" onChange={vi.fn()} />);
    expect(screen.getByRole("combobox")).toHaveValue("cideng");
    expect(screen.getByText("otomatis")).toBeInTheDocument();
    expect(screen.queryByText("Kembalikan")).not.toBeInTheDocument();
  });

  it("changes the location", () => {
    const onChange = vi.fn();
    render(<LocationPicker location="cideng" onChange={onChange} />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "gudang" } });
    expect(onChange).toHaveBeenCalledWith("gudang");
  });

  it("marks a manual choice and can go back to automatic", () => {
    const onChange = vi.fn();
    render(<LocationPicker location="gudang" onChange={onChange} />);
    expect(screen.getByText("diganti manual")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kembalikan" }));
    expect(onChange).toHaveBeenCalledWith("cideng");
  });
});
