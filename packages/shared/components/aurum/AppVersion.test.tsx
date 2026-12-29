import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  value: {
    current: { version: "aaa1111", builtAt: "2026-12-25T07:00:00.000Z", env: "production" },
    production: { version: "bbb2222", builtAt: "2026-12-25T08:00:00.000Z" } as {
      version: string;
      builtAt: string;
    } | null,
    isChecking: false,
    isError: false,
    updateAvailable: true,
  },
}));

vi.mock("../../hooks/useAppVersion", () => ({ useAppVersion: () => state.value }));

import { AppUpdatePrompt, AppVersionInfo } from "./AppVersion";

const reload = vi.fn();

beforeEach(() => {
  reload.mockClear();
  Object.defineProperty(window, "location", { value: { reload }, configurable: true });
  state.value = { ...state.value, isChecking: false, isError: false, updateAvailable: true };
});

afterEach(() => vi.useRealTimers());

describe("AppVersionInfo", () => {
  it("shows both versions and a reload button when production is newer", () => {
    render(<AppVersionInfo app="pos" />);
    expect(screen.getByText("Versi ini").parentElement).toHaveTextContent("aaa1111");
    expect(screen.getByText("Terbaru").parentElement).toHaveTextContent("bbb2222");
    fireEvent.click(screen.getByRole("button", { name: "Muat Ulang" }));
    expect(reload).toHaveBeenCalledOnce();
  });

  it("explains when the check is running or failed", () => {
    state.value = { ...state.value, isChecking: true, updateAvailable: false };
    const { rerender } = render(<AppVersionInfo app="pos" />);
    expect(screen.getByText("Mengecek…")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    state.value = { ...state.value, isChecking: false, isError: true };
    rerender(<AppVersionInfo app="pos" />);
    expect(screen.getByText("Belum bisa dicek")).toBeInTheDocument();
  });
});

describe("AppUpdatePrompt", () => {
  it("asks to reload when a newer version exists", () => {
    render(<AppUpdatePrompt app="admin" />);
    expect(screen.getByRole("status")).toHaveTextContent("Ada versi baru");
    fireEvent.click(screen.getByRole("button", { name: "Muat Ulang" }));
    expect(reload).toHaveBeenCalledOnce();
  });

  it("stays hidden when the app is up to date", () => {
    state.value = { ...state.value, updateAvailable: false };
    render(<AppUpdatePrompt app="admin" />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("waits while the app is busy and shows up once it is free", () => {
    vi.useFakeTimers();
    let busy = true;
    render(<AppUpdatePrompt app="pos" holdWhile={() => busy} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    busy = false;
    act(() => vi.advanceTimersByTime(3_000));
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("hides for a while after Nanti", () => {
    vi.useFakeTimers();
    render(<AppUpdatePrompt app="admin" />);
    fireEvent.click(screen.getByRole("button", { name: "Nanti" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(29 * 60_000));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2 * 60_000));
    expect(screen.getByRole("status")).toBeInTheDocument();
  });
});
