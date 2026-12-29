import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: vi.fn(() => ({ user: null, loading: false })),
  signIn: vi.fn().mockResolvedValue({ error: null }),
}));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: vi.fn(() => vi.fn()),
}));

import { signIn, useAuth } from "@deera/shared/features/auth/hooks";
import LoginPage from "./LoginPage";

function renderLogin() {
  return render(
    <>
      <LoginPage />
    </>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useAuth).mockReturnValue({ user: null, loading: false });
  vi.mocked(signIn).mockResolvedValue({ error: null } as never);
});

describe("LoginPage", () => {
  it("renders DEERA heading", () => {
    renderLogin();
    expect(screen.getByText("DEERA")).toBeInTheDocument();
  });

  it("renders Finance label", () => {
    renderLogin();
    expect(screen.getByText(/Finance/i)).toBeInTheDocument();
  });

  it("renders Masuk button", () => {
    renderLogin();
    expect(screen.getByRole("button", { name: /Masuk/i })).toBeInTheDocument();
  });

  it("calls signIn on form submit", async () => {
    renderLogin();
    fireEvent.change(document.querySelector('input[type="text"]') as never, {
      target: { value: "admin@deera.id" },
    });
    fireEvent.change(document.querySelector('input[type="password"]') as never, {
      target: { value: "secret" },
    });
    fireEvent.submit(screen.getByRole("button", { name: /Masuk/i }).closest("form")!);
    await waitFor(() => expect(signIn).toHaveBeenCalledWith("admin@deera.id", "secret"));
  });

  it("shows error on failed signIn", async () => {
    vi.mocked(signIn).mockResolvedValue({ error: { message: "invalid" } as never } as never);
    renderLogin();
    fireEvent.submit(screen.getByRole("button", { name: /Masuk/i }).closest("form")!);
    await waitFor(() =>
      expect(screen.getByText("Username atau password salah.")).toBeInTheDocument(),
    );
  });

  it("shows loading state during submit", async () => {
    vi.mocked(signIn).mockReturnValue(new Promise(() => {}));
    renderLogin();
    fireEvent.submit(screen.getByRole("button", { name: /Masuk/i }).closest("form")!);
    await waitFor(() => expect(screen.getByText("Masuk...")).toBeInTheDocument());
  });

  it("toggle tombol mata menampilkan/menyembunyikan password (PasswordInput)", () => {
    renderLogin();
    expect(document.querySelector('input[type="password"]')).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tampilkan password" }));
    expect(
      document.querySelector('input[type="text"][autocomplete="current-password"]'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sembunyikan password" }));
    expect(document.querySelector('input[type="password"]')).toBeInTheDocument();
  });

  it("redirects when user is already logged in", () => {
    vi.mocked(useAuth).mockReturnValue({ user: { email: "a@b.com" }, loading: false } as never);
    renderLogin();
    expect(screen.queryByRole("button", { name: /Masuk/i })).toBeNull();
  });
});
