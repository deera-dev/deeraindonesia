import { act, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: vi.fn(() => ({ user: { email: "admin@deera.id" }, loading: false })),
  signOut: vi.fn(),
  displayName: vi.fn(() => "Admin"),
}));
vi.mock("@deera/shared/features/theme/hooks", () => ({
  useTheme: vi.fn(() => ({ toggleTheme: vi.fn(), isDark: false })),
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  getMarketLocation: vi.fn(() => "gudang"),
  getMarketLabel: vi.fn((l) => l),
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
  LOCATION_LABELS: { gudang: "Gudang", cideng: "Cideng", tegalgubug: "Tegalgubug" },
}));
vi.mock("./lib/sync", () => ({
  flushPendingSales: vi.fn().mockResolvedValue({ errors: 0 }),
  syncProducts: vi.fn().mockResolvedValue(undefined),
  syncStok: vi.fn().mockResolvedValue(undefined),
  syncPelanggan: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("./shared/hooks/usePasarNotification", () => ({
  usePasarNotification: vi.fn(),
}));
vi.mock("./shared/hooks/usePushSubscription", () => ({
  usePushSubscription: vi.fn(),
}));
vi.mock("./shared/components/PosHeader", () => ({
  default: () => <div data-testid="pos-header" />,
}));
vi.mock("./shared/components/LoginScreen", () => ({
  default: () => <div data-testid="login-screen">Login</div>,
}));
vi.mock("./shared/components/PosNav", () => ({
  PosBottomNav: () => <nav data-testid="bottom-nav" />,
  PosSidebar: () => <nav data-testid="sidebar-nav" />,
}));
vi.mock("./shared/components/NotificationGate", () => ({
  default: ({ children }) => <div data-testid="notif-gate">{children}</div>,
}));
vi.mock("@deera/shared/components/ToastContainer", () => ({
  default: () => <div data-testid="toast" />,
}));
vi.mock("./features/search", () => ({ PosSearch: () => null }));
vi.mock("./features/kasir", () => ({
  KasirPage: ({ location }) => <div data-testid="kasir-page">{location}</div>,
}));
vi.mock("./features/laporan", () => ({
  LaporanPage: () => <div data-testid="laporan-page" />,
}));
vi.mock("./features/pelanggan", () => ({
  PelangganPage: () => <div data-testid="pelanggan-page" />,
}));
vi.mock("./features/daftar-penjualan", () => ({
  PenjualanPage: () => <div data-testid="penjualan-page" />,
}));
vi.mock("./features/riwayat", () => ({
  RiwayatPage: () => <div data-testid="riwayat-page" />,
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
  vi.mocked(useAuth).mockReturnValue({
    user: { email: "admin@deera.id" } as never,
    loading: false,
  });
  window.history.pushState({}, "", "/");
});

describe("App", () => {
  it("shows loading when authLoading=true", async () => {
    vi.mocked(useAuth).mockReturnValue({ user: null, loading: true });
    await renderApp();
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows LoginScreen when user is null", async () => {
    vi.mocked(useAuth).mockReturnValue({ user: null, loading: false });
    await renderApp();
    expect(screen.getByTestId("login-screen")).toBeInTheDocument();
  });

  it("renders the POS header when user is logged in", async () => {
    await renderApp();
    expect(await screen.findByTestId("pos-header")).toBeInTheDocument();
  });

  it("renders KasirPage at /", async () => {
    await renderApp("/");
    expect(await screen.findByTestId("kasir-page")).toBeInTheDocument();
  });

  it("renders the sales list at /penjualan", async () => {
    await renderApp("/penjualan");
    expect(await screen.findByTestId("penjualan-page")).toBeInTheDocument();
  });

  it("renders LaporanPage at /laporan", async () => {
    await renderApp("/laporan");
    expect(await screen.findByTestId("laporan-page")).toBeInTheDocument();
  });

  it("renders PelangganPage at /pelanggan", async () => {
    await renderApp("/pelanggan");
    expect(await screen.findByTestId("pelanggan-page")).toBeInTheDocument();
  });

  it("renders RiwayatPage at /riwayat", async () => {
    await renderApp("/riwayat");
    expect(await screen.findByTestId("riwayat-page")).toBeInTheDocument();
  });

  it("redirects unknown route to /", async () => {
    await renderApp("/unknown");
    expect(await screen.findByTestId("kasir-page")).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("renders the bottom menu and the sidebar", async () => {
    await renderApp();
    expect(await screen.findByTestId("bottom-nav")).toBeInTheDocument();
    expect(screen.getByTestId("sidebar-nav")).toBeInTheDocument();
  });

  it("renders NotificationGate", async () => {
    await renderApp();
    expect(screen.getByTestId("notif-gate")).toBeInTheDocument();
  });

  it("calls sync functions on user login", async () => {
    const { syncProducts, syncStok } = await import("./lib/sync");
    await renderApp();
    await waitFor(() => expect(syncProducts).toHaveBeenCalled());
    expect(syncStok).toHaveBeenCalled();
  });

  it("sends waiting sales even when the products could not be read", async () => {
    const { flushPendingSales, syncProducts } = await import("./lib/sync");
    vi.mocked(syncProducts).mockRejectedValueOnce(new Error("Failed to fetch"));
    await renderApp();
    await waitFor(() => expect(flushPendingSales).toHaveBeenCalled());
  });

  it("tries sales that are still waiting again every minute", async () => {
    const every = vi.spyOn(globalThis, "setInterval");
    const { flushPendingSales } = await import("./lib/sync");
    await renderApp();
    await waitFor(() => expect(flushPendingSales).toHaveBeenCalledTimes(1));
    const tick = every.mock.calls.find(([, ms]) => ms === 60_000)?.[0] as () => Promise<void>;
    await act(() => tick());
    expect(flushPendingSales).toHaveBeenCalledTimes(2);
    expect(flushPendingSales).toHaveBeenLastCalledWith({ olderThanMs: 60_000 });
    every.mockRestore();
  });
});
