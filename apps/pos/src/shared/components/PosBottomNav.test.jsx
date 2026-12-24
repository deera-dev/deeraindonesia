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
import PosBottomNav from "./PosBottomNav";

function renderNav(path = "/") {
  const rootRoute = createRootRoute();
  const splatRoute = createRoute({ getParentRoute: () => rootRoute, path: "$" });
  const router = createRouter({
    routeTree: rootRoute.addChildren([splatRoute]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  return render(
    <RouterContextProvider router={router}>
      <PosBottomNav />
    </RouterContextProvider>,
  );
}

describe("PosBottomNav", () => {
  it("renders all 4 tab labels", () => {
    renderNav();
    expect(screen.getByText("Kasir")).toBeInTheDocument();
    expect(screen.getByText("Transaksi")).toBeInTheDocument();
    expect(screen.getByText("Pelanggan")).toBeInTheDocument();
    expect(screen.getByText("Riwayat")).toBeInTheDocument();
  });

  it("renders nav element", () => {
    renderNav();
    expect(screen.getByRole("navigation")).toBeInTheDocument();
  });

  it("all tabs are links", () => {
    renderNav();
    expect(screen.getAllByRole("link").length).toBe(4);
  });

  it("Kasir link points to /", () => {
    renderNav();
    const link = screen.getByText("Kasir").closest("a");
    expect(link).toHaveAttribute("href", "/");
  });

  it("Transaksi link points to /laporan", () => {
    renderNav();
    const link = screen.getByText("Transaksi").closest("a");
    expect(link).toHaveAttribute("href", "/laporan");
  });

  it("Pelanggan link points to /pelanggan", () => {
    renderNav();
    const link = screen.getByText("Pelanggan").closest("a");
    expect(link).toHaveAttribute("href", "/pelanggan");
  });

  it("Riwayat link points to /riwayat", () => {
    renderNav();
    const link = screen.getByText("Riwayat").closest("a");
    expect(link).toHaveAttribute("href", "/riwayat");
  });

  it("Kasir hanya aktif tepat di /", () => {
    renderNav("/laporan");
    expect(screen.getByText("Kasir").closest("a").className).toContain("text-aurum-text-muted");
    expect(screen.getByText("Transaksi").closest("a").className).toContain("text-aurum-accent");
  });

  it("tab aktif di halaman Kasir", () => {
    renderNav("/");
    expect(screen.getByText("Kasir").closest("a").className).toContain("text-aurum-accent");
    expect(screen.getByText("Riwayat").closest("a").className).toContain("text-aurum-text-muted");
  });

  it('memakai padding safe-area yang benar (bukan class "safe-area-inset-bottom" mati, redesign 2026-07)', () => {
    const { container } = renderNav();
    const nav = container.querySelector("nav");
    expect(nav.className).toContain("pb-[env(safe-area-inset-bottom)]");
    expect(nav.className).not.toContain('safe-area-inset-bottom"');
  });
});
