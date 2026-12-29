import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import { PosBottomNav, PosSidebar } from "./PosNav";

function renderWith(ui, path = "/") {
  const rootRoute = createRootRoute();
  const splatRoute = createRoute({ getParentRoute: () => rootRoute, path: "$" });
  const router = createRouter({
    routeTree: rootRoute.addChildren([splatRoute]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  return render(<RouterContextProvider router={router}>{ui}</RouterContextProvider>);
}

describe("PosBottomNav", () => {
  it("shows the 4 menus in order", () => {
    renderWith(<PosBottomNav />);
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual([
      "Kasir",
      "Penjualan",
      "Pelanggan",
      "Laporan",
    ]);
  });

  it("links to the right pages", () => {
    renderWith(<PosBottomNav />);
    expect(screen.getByText("Kasir").closest("a")).toHaveAttribute("href", "/");
    expect(screen.getByText("Penjualan").closest("a")).toHaveAttribute("href", "/penjualan");
    expect(screen.getByText("Pelanggan").closest("a")).toHaveAttribute("href", "/pelanggan");
    expect(screen.getByText("Laporan").closest("a")).toHaveAttribute("href", "/laporan");
  });

  it("marks only Kasir as active on /", () => {
    renderWith(<PosBottomNav />, "/");
    expect(screen.getByText("Kasir").closest("a")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Penjualan").closest("a")).not.toHaveAttribute("aria-current");
  });

  it("marks Penjualan as active on /penjualan", () => {
    renderWith(<PosBottomNav />, "/penjualan");
    expect(screen.getByText("Penjualan").closest("a")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Kasir").closest("a")).not.toHaveAttribute("aria-current");
  });

  it("keeps the menu names the same on every page", () => {
    renderWith(<PosBottomNav />, "/laporan");
    expect(screen.getByText("Laporan")).toBeInTheDocument();
  });
});

describe("PosSidebar", () => {
  it("shows the same 4 menus for wide screens", () => {
    renderWith(<PosSidebar />, "/pelanggan");
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.getByText("Pelanggan").closest("a")).toHaveAttribute("aria-current", "page");
  });
});
