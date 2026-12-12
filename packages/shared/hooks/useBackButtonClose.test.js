import { describe, it, expect, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useBackButtonClose } from "./useBackButtonClose";

function firePopState() {
  window.dispatchEvent(new PopStateEvent("popstate"));
}

describe("useBackButtonClose", () => {
  it("tidak push history saat isOpen false", () => {
    const pushSpy = vi.spyOn(window.history, "pushState").mockImplementation(() => {});
    renderHook(() => useBackButtonClose(false, vi.fn()));
    expect(pushSpy).not.toHaveBeenCalled();
    pushSpy.mockRestore();
  });

  it("push history saat isOpen true", () => {
    const pushSpy = vi.spyOn(window.history, "pushState").mockImplementation(() => {});
    renderHook(() => useBackButtonClose(true, vi.fn()));
    expect(pushSpy).toHaveBeenCalledWith({ __modalBackGuard: true }, "");
    pushSpy.mockRestore();
  });

  it("memanggil onClose saat tombol back ditekan (popstate)", () => {
    const pushSpy = vi.spyOn(window.history, "pushState").mockImplementation(() => {});
    const onClose = vi.fn();
    renderHook(() => useBackButtonClose(true, onClose));
    firePopState();
    expect(onClose).toHaveBeenCalledTimes(1);
    pushSpy.mockRestore();
  });

  it("tidak memanggil onClose kalau isOpen false", () => {
    const onClose = vi.fn();
    renderHook(() => useBackButtonClose(false, onClose));
    firePopState();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("saat ditutup BUKAN lewat back (unmount biasa), history.back dipanggil sekali supaya back selanjutnya tidak jadi no-op", () => {
    const pushSpy = vi.spyOn(window.history, "pushState").mockImplementation(() => {});
    const backSpy = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const { unmount } = renderHook(() => useBackButtonClose(true, vi.fn()));
    unmount();
    expect(backSpy).toHaveBeenCalledTimes(1);
    pushSpy.mockRestore();
    backSpy.mockRestore();
  });

  it("saat ditutup LEWAT back (popstate), tidak memanggil history.back lagi saat unmount (menghindari double-pop)", () => {
    const pushSpy = vi.spyOn(window.history, "pushState").mockImplementation(() => {});
    const onClose = vi.fn();
    const { rerender, unmount } = renderHook(
      ({ isOpen }) => useBackButtonClose(isOpen, onClose),
      { initialProps: { isOpen: true } },
    );
    firePopState();
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender({ isOpen: false });

    const backSpy = vi.spyOn(window.history, "back").mockImplementation(() => {});
    unmount();
    expect(backSpy).not.toHaveBeenCalled();
    pushSpy.mockRestore();
    backSpy.mockRestore();
  });

  it("selalu memanggil versi onClose terbaru (ref), bukan closure lama", () => {
    const pushSpy = vi.spyOn(window.history, "pushState").mockImplementation(() => {});
    const onCloseOld = vi.fn();
    const onCloseNew = vi.fn();
    const { rerender } = renderHook(
      ({ cb }) => useBackButtonClose(true, cb),
      { initialProps: { cb: onCloseOld } },
    );
    rerender({ cb: onCloseNew });
    firePopState();
    expect(onCloseOld).not.toHaveBeenCalled();
    expect(onCloseNew).toHaveBeenCalledTimes(1);
    pushSpy.mockRestore();
  });

  it("re-open (isOpen false -> true) memasang listener popstate baru lagi", () => {
    const pushSpy = vi.spyOn(window.history, "pushState").mockImplementation(() => {});
    const backSpy = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const onClose = vi.fn();
    const { rerender } = renderHook(
      ({ isOpen }) => useBackButtonClose(isOpen, onClose),
      { initialProps: { isOpen: true } },
    );
    firePopState();
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender({ isOpen: false });
    rerender({ isOpen: true });
    firePopState();
    expect(onClose).toHaveBeenCalledTimes(2);
    pushSpy.mockRestore();
    backSpy.mockRestore();
  });
});
