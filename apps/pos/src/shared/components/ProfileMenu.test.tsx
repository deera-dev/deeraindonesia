import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const signOut = vi.fn();
const toggleTheme = vi.fn();
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "rina@deera.id", user_metadata: {} } }),
  signOut: (...a) => signOut(...a),
}));
vi.mock("@deera/shared/features/theme/hooks", () => ({
  useTheme: () => ({ isDark: false, toggleTheme }),
}));

import ProfileMenu from "./ProfileMenu";

function renderMenu() {
  const rootRoute = createRootRoute();
  const splatRoute = createRoute({ getParentRoute: () => rootRoute, path: "$" });
  const router = createRouter({
    routeTree: rootRoute.addChildren([splatRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(
    <RouterContextProvider router={router}>
      <ProfileMenu />
    </RouterContextProvider>,
  );
}

beforeEach(() => vi.clearAllMocks());

describe("ProfileMenu", () => {
  it("shows the cashier's initial and opens the menu", () => {
    renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Akun rina" }));
    expect(screen.getByText("rina@deera.id")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Riwayat Perubahan" })).toHaveAttribute(
      "href",
      "/riwayat",
    );
  });

  it("opens Pengaturan Printer", () => {
    renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Akun rina" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Pengaturan Printer" }));
    expect(screen.getByRole("dialog", { name: "Pengaturan Printer" })).toBeInTheDocument();
  });

  it("switches the theme", () => {
    renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Akun rina" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Mode gelap/ }));
    expect(toggleTheme).toHaveBeenCalled();
  });

  it("asks before logging out", () => {
    renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Akun rina" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Keluar" }));
    expect(signOut).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: "Keluar" }).at(-1)!);
    expect(signOut).toHaveBeenCalled();
  });
});
