import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  preloadWhenIdle,
  RoutePending,
  RouteProgressBar,
  routerDefaults,
  useScrollTopOnPageChange,
} from "./RouteProgress";

describe("RouteProgressBar", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("tidak tampil saat tidak memuat", () => {
    render(<RouteProgressBar active={false} />);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("tampil setelah jeda singkat saat memuat, supaya pindah halaman cepat tidak berkedip", () => {
    render(<RouteProgressBar active />);
    expect(screen.queryByRole("progressbar")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(screen.getByRole("progressbar")).toBeTruthy();
  });

  it("hilang lagi saat halaman selesai dimuat", () => {
    const { rerender } = render(<RouteProgressBar active />);
    act(() => {
      vi.advanceTimersByTime(150);
    });
    rerender(<RouteProgressBar active={false} />);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("tidak tampil kalau selesai sebelum jeda habis", () => {
    const { rerender } = render(<RouteProgressBar active />);
    act(() => {
      vi.advanceTimersByTime(50);
    });
    rerender(<RouteProgressBar active={false} />);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});

describe("RoutePending", () => {
  it("memakai latar tema, bukan layar kosong", () => {
    const { container } = render(<RoutePending />);
    expect(container.firstElementChild?.className).toContain("aurum-route-pending");
  });
});

describe("routerDefaults", () => {
  it("memuat halaman saat jari menyentuh menu dan menahan halaman lama dulu", () => {
    expect(routerDefaults.defaultPreload).toBe("intent");
    expect(routerDefaults.defaultPendingMs).toBeGreaterThanOrEqual(1000);
    expect(routerDefaults.defaultPendingComponent).toBe(RoutePending);
  });
});

describe("preloadWhenIdle", () => {
  afterEach(() => {
    vi.useRealTimers();
    delete (window as { requestIdleCallback?: unknown }).requestIdleCallback;
  });

  it("memuat halaman saat browser senggang", () => {
    const ric = vi.fn((cb: () => void) => {
      cb();
      return 1;
    });
    (window as { requestIdleCallback?: unknown }).requestIdleCallback = ric;
    const a = vi.fn(() => Promise.resolve());
    const b = vi.fn(() => Promise.resolve());
    preloadWhenIdle([a, b]);
    expect(ric).toHaveBeenCalled();
    expect(a).toHaveBeenCalled();
    expect(b).toHaveBeenCalled();
  });

  it("memakai setTimeout kalau requestIdleCallback tidak ada, dan mengabaikan kegagalan muat", async () => {
    vi.useFakeTimers();
    const fail = vi.fn(() => Promise.reject(new Error("offline")));
    preloadWhenIdle([fail]);
    expect(fail).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(1600);
    });
    expect(fail).toHaveBeenCalled();
  });
});

describe("useScrollTopOnPageChange", () => {
  it("naik ke atas saat pindah halaman, tidak saat hanya tab/filter yang berubah", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const { rerender } = renderHook(({ path }) => useScrollTopOnPageChange(path), {
      initialProps: { path: "/stok/produk" },
    });
    expect(scrollTo).not.toHaveBeenCalled();
    rerender({ path: "/stok/produk" });
    expect(scrollTo).not.toHaveBeenCalled();
    rerender({ path: "/stok/hitung" });
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    scrollTo.mockRestore();
  });
});
