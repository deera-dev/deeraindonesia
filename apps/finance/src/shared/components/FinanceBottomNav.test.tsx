import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithRouter } from "../../../../../test/helpers/renderWithRouter.jsx";
import FinanceBottomNav, { NAV_ITEMS } from "./FinanceBottomNav";

function renderNav(path = "/") {
  return renderWithRouter({ initialPath: path, routes: { [path]: FinanceBottomNav } });
}

describe("FinanceBottomNav", () => {
  it("shows the 5 menus, Petty Cash as the short Kas", async () => {
    await renderNav();
    for (const label of ["Beranda", "Gajian", "Kasbon", "Kas", "Karyawan"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "Petty Cash" })).toHaveTextContent(/^Kas$/);
    expect(document.querySelectorAll("a")).toHaveLength(5);
    expect(screen.queryByText("Setelan")).toBeNull();
  });

  it("links each menu to its page", async () => {
    await renderNav();
    expect(screen.getByText("Beranda").closest("a")).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Petty Cash" })).toHaveAttribute("href", "/pettycash");
    expect(NAV_ITEMS.map((n) => n.to)).toEqual([
      "/",
      "/gajian",
      "/kasbon",
      "/pettycash",
      "/karyawan",
    ]);
  });

  it("marks Beranda active only on / exactly", async () => {
    await renderNav("/");
    expect(screen.getByText("Beranda").closest("a")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Gajian").closest("a")).not.toHaveAttribute("aria-current");
  });

  it("marks Gajian active on a period detail page", async () => {
    await renderNav("/gajian/abc");
    expect(screen.getByText("Gajian").closest("a")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Beranda").closest("a")).not.toHaveAttribute("aria-current");
  });
});
