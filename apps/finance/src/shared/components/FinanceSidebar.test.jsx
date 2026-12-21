import { screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import { renderWithRouter } from "../../../../../test/helpers/renderWithRouter.jsx";
import FinanceSidebar from "./FinanceSidebar";

function renderSidebar(path = "/") {
  return renderWithRouter({ initialPath: path, routes: { [path]: FinanceSidebar } });
}

describe("FinanceSidebar", () => {
  it("renders FINANCE wordmark", async () => {
    await renderSidebar();
    expect(screen.getByText("FINANCE")).toBeInTheDocument();
  });

  it("renders all 6 nav labels (sama seperti FinanceBottomNav)", async () => {
    await renderSidebar();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Gajian")).toBeInTheDocument();
    expect(screen.getByText("Kasbon")).toBeInTheDocument();
    expect(screen.getByText("Petty")).toBeInTheDocument();
    expect(screen.getByText("Karyawan")).toBeInTheDocument();
    expect(screen.getByText("Setelan")).toBeInTheDocument();
  });

  it("renders 6 nav links", async () => {
    await renderSidebar();
    const links = document.querySelectorAll("aside a");
    expect(links.length).toBe(6);
  });

  it("is hidden on mobile, flex on md+ (className check)", async () => {
    const { container } = await renderSidebar();
    const aside = container.querySelector("aside");
    expect(aside.className).toContain("hidden");
    expect(aside.className).toContain("md:flex");
  });

  it("Gajian link active=true (highlight) when at /gajian/123 (startsWith match)", async () => {
    await renderSidebar("/gajian/123");
    const link = screen.getByText("Gajian").closest("a");
    expect(link.className).toContain("aurum-accent");
  });

  it("Dashboard link active=true only at exact /", async () => {
    await renderSidebar("/gajian");
    const link = screen.getByText("Dashboard").closest("a");
    expect(link.className).not.toContain("bg-aurum-accent-soft");
  });
});
