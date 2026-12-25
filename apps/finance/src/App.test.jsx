import { act, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: vi.fn(() => ({ user: { email: "u@u.com" }, loading: false })),
}));
vi.mock("./features/auth", () => ({ LoginPage: () => <div data-testid="login-page" /> }));
vi.mock("./features/dashboard", () => ({
  DashboardPage: () => <div data-testid="dashboard-page" />,
}));
vi.mock("./features/karyawan", () => ({ KaryawanPage: () => <div data-testid="karyawan-page" /> }));
vi.mock("./features/gajian", () => ({
  GajianListPage: () => <div data-testid="gajian-list-page" />,
  GajianDetailPage: () => <div data-testid="gajian-detail-page" />,
}));
vi.mock("./features/kasbon", () => ({ KasbonPage: () => <div data-testid="kasbon-page" /> }));
vi.mock("./features/pettycash", () => ({
  PettycashPage: () => <div data-testid="pettycash-page" />,
}));
vi.mock("./features/pengaturan", () => ({
  PengaturanPage: () => <div data-testid="pengaturan-page" />,
}));
vi.mock("./shared/components/ProtectedRoute", () => ({
  default: ({ children }) => <>{children}</>,
}));

import { useAuth } from "@deera/shared/features/auth/hooks";
import App from "./App";
import { router } from "./router";

async function renderApp(path = "/") {
  const result = render(<App />);
  await router.navigate({ to: path });
  return result;
}

afterEach(async () => {
  await router.navigate({ to: "/" });
});

beforeEach(() => {
  vi.clearAllMocks();
  useAuth.mockReturnValue({ user: { email: "u@u.com" }, loading: false });
});

describe("App routing", () => {
  it("renders DashboardPage at /", async () => {
    await renderApp("/");
    expect(await screen.findByTestId("dashboard-page")).toBeInTheDocument();
  });
  it("renders LoginPage at /login", async () => {
    await renderApp("/login");
    expect(await screen.findByTestId("login-page")).toBeInTheDocument();
  });
  it("renders KaryawanPage at /karyawan", async () => {
    await renderApp("/karyawan");
    expect(await screen.findByTestId("karyawan-page")).toBeInTheDocument();
  });
  it("renders GajianListPage at /gajian", async () => {
    await renderApp("/gajian");
    expect(await screen.findByTestId("gajian-list-page")).toBeInTheDocument();
  });
  it("renders GajianDetailPage at /gajian/:id", async () => {
    await renderApp("/gajian/g1");
    expect(await screen.findByTestId("gajian-detail-page")).toBeInTheDocument();
  });
  it("renders KasbonPage at /kasbon", async () => {
    await renderApp("/kasbon");
    expect(await screen.findByTestId("kasbon-page")).toBeInTheDocument();
  });
  it("renders PettycashPage at /pettycash", async () => {
    await renderApp("/pettycash");
    expect(await screen.findByTestId("pettycash-page")).toBeInTheDocument();
  });
  it("renders PengaturanPage at /pengaturan", async () => {
    await renderApp("/pengaturan");
    expect(await screen.findByTestId("pengaturan-page")).toBeInTheDocument();
  });
  it("redirects unknown routes to /", async () => {
    await renderApp("/unknown-route");
    expect(await screen.findByTestId("dashboard-page")).toBeInTheDocument();
  });
});

describe("App toasts", () => {
  it("shows toast messages pushed by any page", async () => {
    const { toast } = await import("@deera/shared/features/toast/hooks");
    await renderApp("/");
    act(() => toast.error("Kasbon belum tersimpan."));
    expect(await screen.findByRole("alert")).toHaveTextContent("Kasbon belum tersimpan.");
  });
});
