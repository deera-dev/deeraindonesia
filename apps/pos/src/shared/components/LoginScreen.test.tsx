import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  signIn: vi.fn().mockResolvedValue({ error: null }),
}));

import { signIn } from "@deera/shared/features/auth/hooks";
import LoginScreen from "./LoginScreen";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(signIn).mockResolvedValue({ error: null } as never);
});

describe("LoginScreen", () => {
  it("renders DEERA heading", () => {
    render(<LoginScreen />);
    expect(screen.getByText("DEERA")).toBeInTheDocument();
  });

  it("renders username and password inputs", () => {
    render(<LoginScreen />);
    expect(document.querySelector('input[type="text"]')).toBeInTheDocument();
    expect(document.querySelector('input[type="password"]')).toBeInTheDocument();
  });

  it("renders Masuk button", () => {
    render(<LoginScreen />);
    expect(screen.getByRole("button", { name: /Masuk/i })).toBeInTheDocument();
  });

  it("calls signIn with username and password on submit", async () => {
    render(<LoginScreen />);
    fireEvent.change(document.querySelector('input[type="text"]') as never, {
      target: { value: "admin@deera.id" },
    });
    fireEvent.change(document.querySelector('input[type="password"]') as never, {
      target: { value: "secret123" },
    });
    fireEvent.submit(screen.getByRole("button", { name: /Masuk/i }).closest("form")!);
    await waitFor(() => expect(signIn).toHaveBeenCalledWith("admin@deera.id", "secret123"));
  });

  it("shows error message when signIn returns error", async () => {
    vi.mocked(signIn).mockResolvedValue({
      error: { message: "Invalid credentials" } as never,
    } as never);
    render(<LoginScreen />);
    fireEvent.submit(screen.getByRole("button", { name: /Masuk/i }).closest("form")!);
    await waitFor(() =>
      expect(
        screen.getByText("Nama pengguna atau kata sandi salah. Periksa lagi lalu coba masuk."),
      ).toBeInTheDocument(),
    );
  });

  it("toggle tombol mata menampilkan/menyembunyikan password (PasswordInput)", () => {
    render(<LoginScreen />);
    expect(document.querySelector('input[type="password"]')).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tampilkan password" }));
    expect(
      document.querySelector('input[type="text"][autocomplete="current-password"]'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sembunyikan password" }));
    expect(document.querySelector('input[type="password"]')).toBeInTheDocument();
  });

  it("shows Masuk... while loading", async () => {
    vi.mocked(signIn).mockReturnValue(new Promise(() => {}));
    render(<LoginScreen />);
    fireEvent.submit(screen.getByRole("button", { name: /Masuk/i }).closest("form")!);
    await waitFor(() => expect(screen.getByText("Masuk...")).toBeInTheDocument());
  });
});
