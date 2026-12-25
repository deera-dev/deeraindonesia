import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockNavigate = vi.hoisted(() => vi.fn());
const mockSignOut = vi.hoisted(() => vi.fn());
const mockToggle = vi.hoisted(() => vi.fn());
const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "denny@deera.id" } }),
  displayName: () => "DENNY",
  signOut: mockSignOut,
}));
vi.mock("@deera/shared/features/theme/hooks", () => ({
  useTheme: () => ({ isDark: false, toggleTheme: mockToggle }),
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

import ProfileMenu from "./ProfileMenu";

beforeEach(() => {
  vi.clearAllMocks();
  mockSignOut.mockResolvedValue(undefined);
});

function openMenu() {
  render(<ProfileMenu />);
  fireEvent.click(screen.getByLabelText("Akun"));
}

describe("ProfileMenu", () => {
  it("opens the Akun window with the account name", () => {
    openMenu();
    expect(screen.getByRole("dialog", { name: "Akun" })).toBeInTheDocument();
    expect(screen.getByText("DENNY")).toBeInTheDocument();
  });

  it("switches the theme", () => {
    openMenu();
    fireEvent.click(screen.getByText("Pakai Mode Gelap"));
    expect(mockToggle).toHaveBeenCalled();
  });

  it("opens Pengaturan Tarif", () => {
    openMenu();
    fireEvent.click(screen.getByText("Pengaturan Tarif"));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/pengaturan" });
  });

  it("signs out and goes to the login page", async () => {
    openMenu();
    fireEvent.click(screen.getByText("Keluar"));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith({ to: "/login" }));
    expect(mockSignOut).toHaveBeenCalled();
  });

  it("shows an error when signing out fails", async () => {
    mockSignOut.mockRejectedValueOnce(new Error("offline"));
    openMenu();
    fireEvent.click(screen.getByText("Keluar"));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Belum bisa keluar. offline"));
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
