import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CatalogChips from "./CatalogChips";

const filter = {
  status: null as "terlaris" | "baru" | null,
  bahan: null as string | null,
  ukuran: null as string | null,
  show: vi.fn(),
  setStatus: vi.fn(),
  setBahan: vi.fn(),
  setUkuran: vi.fn(),
  reset: vi.fn(),
};

function renderChips(state = {}) {
  return render(
    <CatalogChips
      filter={{ ...filter, ...state }}
      ukuranList={["Gamis", "Midi"]}
      hasTerlaris
      hasBaru
    />,
  );
}

beforeEach(() => vi.clearAllMocks());

describe("CatalogChips", () => {
  it("filters with one tap per chip", () => {
    renderChips();
    fireEvent.click(screen.getByRole("button", { name: "Terlaris" }));
    fireEvent.click(screen.getByRole("button", { name: "Baru" }));
    fireEvent.click(screen.getByRole("button", { name: "Midi" }));
    expect(filter.setStatus.mock.calls).toEqual([["terlaris"], ["baru"]]);
    expect(filter.setUkuran).toHaveBeenCalledWith("Midi");
  });

  it("marks Semua as active without a filter, and clears everything", () => {
    const { rerender } = renderChips();
    const all = () => screen.getByRole("button", { name: "Semua" });
    expect(all()).toHaveAttribute("aria-pressed", "true");
    rerender(
      <CatalogChips
        filter={{ ...filter, ukuran: "Midi" }}
        ukuranList={["Gamis", "Midi"]}
        hasTerlaris
        hasBaru
      />,
    );
    expect(all()).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Midi" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(all());
    expect(filter.reset).toHaveBeenCalledTimes(1);
  });

  it("shows which fabric is active and removes it with one tap", () => {
    renderChips({ bahan: "Ceruti" });
    fireEvent.click(screen.getByRole("button", { name: "Hapus filter Ceruti" }));
    expect(filter.setBahan).toHaveBeenCalledWith("Ceruti");
  });

  it("opens the filter sheet for the fabrics", () => {
    renderChips();
    fireEvent.click(screen.getByRole("button", { name: "Filter bahan dan ukuran" }));
    expect(filter.show).toHaveBeenCalledTimes(1);
  });
});
