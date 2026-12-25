import { screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import { renderWithRouter } from "../../../../../test/helpers/renderWithRouter.jsx";
import FinanceSidebar from "./FinanceSidebar";

function renderSidebar(path = "/") {
  return renderWithRouter({ initialPath: path, routes: { [path]: FinanceSidebar } });
}

describe("FinanceSidebar", () => {
  it("shows the Finance name and the same 5 menus as the bottom bar", async () => {
    await renderSidebar();
    expect(screen.getByText("Finance")).toBeInTheDocument();
    for (const label of ["Beranda", "Gajian", "Kasbon", "Petty Cash", "Karyawan"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(document.querySelectorAll("a")).toHaveLength(5);
  });

  it("marks the current menu", async () => {
    await renderSidebar("/kasbon");
    expect(screen.getByText("Kasbon").closest("a")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Beranda").closest("a")).not.toHaveAttribute("aria-current");
  });
});
