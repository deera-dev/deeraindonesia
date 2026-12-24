import { screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../../../test/helpers/renderWithRouter.jsx";
import FinanceBottomNav from "./FinanceBottomNav";

function renderNav(path = "/") {
  return renderWithRouter({ initialPath: path, routes: { [path]: FinanceBottomNav } });
}

describe("FinanceBottomNav", () => {
  it("renders all nav labels (6 items, kas dihapus)", async () => {
    await renderNav();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Gajian")).toBeInTheDocument();
    expect(screen.queryByText("Kas")).toBeNull();
    expect(screen.getByText("Kasbon")).toBeInTheDocument();
    expect(screen.getByText("Petty")).toBeInTheDocument();
    expect(screen.getByText("Karyawan")).toBeInTheDocument();
    expect(screen.getByText("Setelan")).toBeInTheDocument();
  });

  it("renders 6 nav links (kas sudah dihapus)", async () => {
    await renderNav();
    const links = document.querySelectorAll("a");
    expect(links.length).toBe(6);
  });

  it("Dashboard link goes to /", async () => {
    await renderNav();
    const dashLink = screen.getByText("Dashboard").closest("a");
    expect(dashLink.getAttribute("href")).toBe("/");
  });

  it("Gajian link goes to /gajian", async () => {
    await renderNav();
    const link = screen.getByText("Gajian").closest("a");
    expect(link.getAttribute("href")).toBe("/gajian");
  });

  it("Kasbon link goes to /kasbon", async () => {
    await renderNav();
    const link = screen.getByText("Kasbon").closest("a");
    expect(link.getAttribute("href")).toBe("/kasbon");
  });

  it("Petty link goes to /pettycash", async () => {
    await renderNav();
    const link = screen.getByText("Petty").closest("a");
    expect(link.getAttribute("href")).toBe("/pettycash");
  });
});

describe("FinanceBottomNav — active icon branches per route", () => {
  it("Gajian icon active=true when at /gajian", async () => {
    await renderNav("/gajian");
    const link = screen.getByText("Gajian").closest("a");
    expect(link.className).toContain("aurum-accent");
  });

  it("Kasbon icon active=true when at /kasbon", async () => {
    await renderNav("/kasbon");
    const link = screen.getByText("Kasbon").closest("a");
    expect(link.className).toContain("aurum-accent");
  });

  it("Petty icon active=true when at /pettycash", async () => {
    await renderNav("/pettycash");
    const link = screen.getByText("Petty").closest("a");
    expect(link.className).toContain("aurum-accent");
  });

  it("Karyawan icon active=true when at /karyawan", async () => {
    await renderNav("/karyawan");
    const link = screen.getByText("Karyawan").closest("a");
    expect(link.className).toContain("aurum-accent");
  });

  it("Setelan icon active=true when at /pengaturan", async () => {
    await renderNav("/pengaturan");
    const link = screen.getByText("Setelan").closest("a");
    expect(link.className).toContain("aurum-accent");
  });

  it("Gajian active=true via startsWith when at /gajian/123", async () => {
    await renderNav("/gajian/123");
    const link = screen.getByText("Gajian").closest("a");
    expect(link.className).toContain("aurum-accent");
  });

  it("Dashboard active=true at / (exact match)", async () => {
    await renderNav("/");
    const link = screen.getByText("Dashboard").closest("a");
    expect(link.className).toContain("aurum-accent");
  });

  it('memakai padding safe-area yang benar (bukan class "safe-area-inset-bottom" mati, redesign 2026-07)', async () => {
    const { container } = await renderNav();
    const nav = container.querySelector("nav");
    expect(nav.className).toContain("pb-[env(safe-area-inset-bottom)]");
    expect(nav.className).not.toContain('safe-area-inset-bottom"');
  });
});
