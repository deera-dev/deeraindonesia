import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import UkuranList from "./UkuranList";

const baseEntry = {
  _key: "k1",
  kodeAngka: "07",
  kodeBahan: "OSK",
  variants: [
    { size: "Midi", aktif: true, ld: 110, pb: 130 },
    { size: "Gamis", aktif: false, ld: 110, pb: 140 },
  ],
};

describe("UkuranList", () => {
  it("shows the product's kode as a label above its size checkboxes", () => {
    render(<UkuranList entries={[baseEntry as never]} onToggleVariant={vi.fn()} />);
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
  });

  it("falls back to 'Produk N' label when kode is incomplete", () => {
    render(
      <UkuranList
        entries={[{ ...baseEntry, kodeAngka: "", kodeBahan: "" } as never]}
        onToggleVariant={vi.fn()}
      />,
    );
    expect(screen.getByText("Produk 1")).toBeInTheDocument();
  });

  it("shows all size checkboxes with LD/PB", () => {
    render(<UkuranList entries={[baseEntry as never]} onToggleVariant={vi.fn()} />);
    expect(screen.getByText("Midi")).toBeInTheDocument();
    expect(screen.getByText("Gamis")).toBeInTheDocument();
    expect(screen.getByText("LD 110 · PB 130")).toBeInTheDocument();
  });

  it("checkbox reflects aktif state", () => {
    render(<UkuranList entries={[baseEntry as never]} onToggleVariant={vi.fn()} />);
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).not.toBeChecked();
  });

  it("calls onToggleVariant(idx, vidx) when a checkbox is clicked", async () => {
    const onToggleVariant = vi.fn();
    const user = userEvent.setup();
    render(<UkuranList entries={[baseEntry as never]} onToggleVariant={onToggleVariant} />);
    const checkboxes = screen.getAllByRole("checkbox");
    await user.click(checkboxes[1]);
    expect(onToggleVariant).toHaveBeenCalledWith(0, 1);
  });

  it("renders a separate block per entry, each addressed by its own idx", async () => {
    const onToggleVariant = vi.fn();
    const user = userEvent.setup();
    const entries = [
      { ...baseEntry, _key: "k1", kodeAngka: "07" },
      { ...baseEntry, _key: "k2", kodeAngka: "08" },
    ];
    render(<UkuranList entries={entries as never} onToggleVariant={onToggleVariant} />);
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
    expect(screen.getByText("D-08-OSK")).toBeInTheDocument();
    const checkboxes = screen.getAllByRole("checkbox");
    await user.click(checkboxes[2]);
    expect(onToggleVariant).toHaveBeenCalledWith(1, 0);
  });
});
