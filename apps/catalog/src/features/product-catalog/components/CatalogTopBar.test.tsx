import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CatalogTopBar from "./CatalogTopBar";

describe("CatalogTopBar", () => {
  it("shows Cari and Filter right away and calls their handlers", () => {
    const onSearch = vi.fn();
    const onFilter = vi.fn();
    const onShowGrid = vi.fn();
    render(
      <CatalogTopBar
        hasActiveFilter={false}
        onSearch={onSearch}
        onFilter={onFilter}
        onShowGrid={onShowGrid}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Cari" }));
    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    fireEvent.click(screen.getByRole("button", { name: "Tampilan dua foto" }));
    expect(onShowGrid).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onFilter).toHaveBeenCalledTimes(1);
  });

  it("tells screen readers when a filter is active", () => {
    render(
      <CatalogTopBar hasActiveFilter onSearch={vi.fn()} onFilter={vi.fn()} onShowGrid={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Filter (ada filter aktif)" })).toBeInTheDocument();
  });
});
