import { act, fireEvent, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { highlightRecord, useDebouncedValue, useSearchShortcut, useSearchTarget } from "./hooks";
import { useSearchStore } from "./store";

beforeEach(() => useSearchStore.setState({ isOpen: false, isReady: true, target: null }));
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("useSearchTarget", () => {
  it("applies a target of its own page once", () => {
    const apply = vi.fn();
    const target = { page: "/stok/produk", open: "D-007" };
    const { rerender } = renderHook(() => useSearchTarget("/stok/produk", apply));
    act(() => useSearchStore.getState().setTarget(target));
    rerender();
    expect(apply).toHaveBeenCalledTimes(1);
    expect(apply).toHaveBeenCalledWith(target);
    expect(useSearchStore.getState().target).toBeNull();
  });

  it("leaves a target of another page alone", () => {
    const apply = vi.fn();
    renderHook(() => useSearchTarget("/stok/produk", apply));
    act(() => useSearchStore.getState().setTarget({ page: "/stok/transfer" }));
    expect(apply).not.toHaveBeenCalled();
    expect(useSearchStore.getState().target).toEqual({ page: "/stok/transfer" });
  });

  it("waits until the page has its data", () => {
    const apply = vi.fn();
    useSearchStore.setState({ target: { page: "/pelanggan" } });
    const { rerender } = renderHook(
      ({ isReady }) => useSearchTarget("/pelanggan", apply, isReady),
      { initialProps: { isReady: false } },
    );
    expect(apply).not.toHaveBeenCalled();
    rerender({ isReady: true });
    expect(apply).toHaveBeenCalledTimes(1);
  });
});

describe("highlightRecord", () => {
  it("marks the record once it shows, then lets go", () => {
    vi.useFakeTimers();
    highlightRecord("tr-1");
    vi.advanceTimersByTime(500);
    const el = document.createElement("div");
    el.dataset.record = "tr-1";
    el.scrollIntoView = vi.fn();
    document.body.append(el);
    vi.advanceTimersByTime(200);
    expect(el).toHaveClass("aurum-found");
    expect(el.scrollIntoView).toHaveBeenCalled();
    vi.advanceTimersByTime(4000);
    expect(el).not.toHaveClass("aurum-found");
  });

  it("gives up when the record never shows", () => {
    vi.useFakeTimers();
    highlightRecord("gone");
    vi.advanceTimersByTime(11_000);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("useDebouncedValue", () => {
  it("settles after the pause", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v), {
      initialProps: { v: "a" },
    });
    rerender({ v: "ab" });
    expect(result.current).toBe("a");
    act(() => vi.advanceTimersByTime(250));
    expect(result.current).toBe("ab");
  });
});

describe("useSearchShortcut", () => {
  const isOpen = () => useSearchStore.getState().isOpen;

  it("opens and closes with Ctrl K, and opens with /", () => {
    renderHook(() => useSearchShortcut());
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(isOpen()).toBe(true);
    fireEvent.keyDown(window, { key: "k", metaKey: true });
    expect(isOpen()).toBe(false);
    fireEvent.keyDown(document.body, { key: "/" });
    expect(isOpen()).toBe(true);
  });

  it("lets people type / in a field", () => {
    renderHook(() => useSearchShortcut());
    const { container } = render(<input />);
    fireEvent.keyDown(container.querySelector("input")!, { key: "/" });
    expect(isOpen()).toBe(false);
  });

  it.each([<div key="modal" role="dialog" />, <div key="form" className="fixed inset-0" />])(
    "stays closed over an open form",
    (layer) => {
      renderHook(() => useSearchShortcut());
      render(layer);
      fireEvent.keyDown(window, { key: "k", ctrlKey: true });
      expect(isOpen()).toBe(false);
    },
  );
});
