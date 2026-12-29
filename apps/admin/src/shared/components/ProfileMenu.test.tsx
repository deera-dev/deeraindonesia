import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../testing/TestRouter";

const signOutMock = vi.fn();
const toggleThemeMock = vi.fn();
const themeState = { isDark: false };
const notifState = { unreadCount: 0 };

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "sari@deera.id", user_metadata: { full_name: "Sari" } } }),
  signOut: (...a) => signOutMock(...a),
}));
vi.mock("@deera/shared/features/theme/hooks", () => ({
  useTheme: () => ({ isDark: themeState.isDark, toggleTheme: toggleThemeMock }),
}));
vi.mock("../../features/notifikasi", () => ({ useNotifications: () => notifState }));

import ProfileMenu from "./ProfileMenu";

function renderMenu() {
  return render(
    <MemoryRouter>
      <ProfileMenu />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  signOutMock.mockResolvedValue(undefined);
  themeState.isDark = false;
  notifState.unreadCount = 0;
});

describe("ProfileMenu", () => {
  it("tombol memakai huruf awal nama dan tertutup di awal", () => {
    renderMenu();
    const btn = screen.getByRole("button", { name: "Akun Sari" });
    expect(btn).toHaveTextContent("S");
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("membuka menu berisi nama, email, notifikasi, tema, dan keluar", () => {
    notifState.unreadCount = 2;
    renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Akun Sari" }));
    expect(screen.getByRole("menu")).toHaveTextContent("sari@deera.id");
    expect(screen.getByRole("menuitem", { name: /Notifikasi/ })).toHaveAttribute(
      "href",
      "/notifikasi",
    );
    expect(screen.getByRole("menuitem", { name: /Notifikasi/ })).toHaveTextContent("2");
    expect(screen.getByRole("menuitem", { name: /Mode gelap/ })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Keluar" })).toBeInTheDocument();
  });

  it("tombol tema memanggil toggleTheme dan labelnya mengikuti tema", () => {
    themeState.isDark = true;
    renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Akun Sari" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Mode terang/ }));
    expect(toggleThemeMock).toHaveBeenCalledTimes(1);
  });

  it("Escape menutup menu", () => {
    renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Akun Sari" }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("Keluar minta konfirmasi dulu, Batal tidak keluar", () => {
    renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Akun Sari" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Keluar" }));
    expect(screen.getByText("Keluar dari akun?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(signOutMock).not.toHaveBeenCalled();
  });

  it("konfirmasi Keluar memanggil signOut", async () => {
    renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Akun Sari" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Keluar" }));
    const buttons = screen.getAllByRole("button", { name: "Keluar" });
    fireEvent.click(buttons[buttons.length - 1]);
    await waitFor(() => expect(signOutMock).toHaveBeenCalledTimes(1));
  });
});
