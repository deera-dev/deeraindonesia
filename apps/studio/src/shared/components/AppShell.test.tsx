import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../../../test/helpers/renderWithRouter.jsx";

const signOut = vi.fn();
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "tim@deera.id" } }),
  displayName: () => "Tim Kreatif",
  signOut: () => signOut(),
}));

const toggleTheme = vi.fn();
vi.mock("@deera/shared/features/theme/hooks", () => ({
  useTheme: () => ({ isDark: false, toggleTheme: () => toggleTheme() }),
}));

import { AppShell } from "./AppShell";

function renderAt(path) {
  return renderWithRouter({
    initialPath: path,
    routes: {
      [path]: () => (
        <AppShell>
          <p>Isi halaman</p>
        </AppShell>
      ),
    },
  });
}

beforeEach(() => signOut.mockReset());

describe("AppShell Studio", () => {
  it("shows the 5 menus in the sidebar and marks the current one", async () => {
    await renderAt("/hasil-foto");
    const nav = screen.getByRole("navigation", { name: "Menu utama" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual([
      "Beranda",
      "Generate",
      "Hasil Foto",
      "Konten",
      "Bahan Foto",
    ]);
    expect(within(nav).getByRole("link", { name: "Hasil Foto" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByText("Isi halaman")).toBeInTheDocument();
  });

  it("shows Model & Pose and Gaya tabs inside Bahan Foto", async () => {
    await renderAt("/models");
    const tabs = screen.getByRole("navigation", { name: "Bahan Foto" });
    const chips = within(tabs).getAllByRole("button");
    expect(chips.map((l) => l.textContent)).toEqual(["Model & Pose", "Gaya"]);
    expect(within(tabs).getByRole("button", { name: "Model & Pose" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shows Generate Produk and Generate Bebas tabs inside Generate", async () => {
    await renderAt("/generate-bebas");
    const tabs = screen.getByRole("navigation", { name: "Generate" });
    expect(within(tabs).getByRole("button", { name: "Generate Bebas" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(tabs).getByRole("button", { name: "Generate Produk" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("has no sub tabs on Beranda", async () => {
    await renderAt("/");
    expect(screen.queryByRole("navigation", { name: "Generate" })).toBeNull();
    expect(screen.queryByRole("navigation", { name: "Bahan Foto" })).toBeNull();
  });

  it("opens the account menu on mobile and signs out", async () => {
    await renderAt("/");
    const account = screen.getByRole("button", { name: "Akun" });
    expect(account).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(account);
    expect(account).toHaveAttribute("aria-expanded", "true");
    const keluar = screen.getAllByRole("button", { name: "Keluar" });
    fireEvent.click(keluar[keluar.length - 1]);
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it("shows the first letter as the account button and switches the theme", async () => {
    await renderAt("/");
    const account = screen.getByRole("button", { name: "Akun" });
    expect(account).toHaveTextContent("T");
    fireEvent.click(account);
    const dark = screen.getAllByRole("button", { name: "Mode gelap" });
    fireEvent.click(dark[dark.length - 1]);
    expect(toggleTheme).toHaveBeenCalledTimes(1);
  });

  it("puts the phone menu in the floating dock", async () => {
    await renderAt("/content");
    const items = document.querySelectorAll(".aurum-dock .aurum-dock__item");
    expect(items).toHaveLength(5);
    expect(document.querySelector('.aurum-dock [aria-current="page"]')).toHaveTextContent("Konten");
  });
});
