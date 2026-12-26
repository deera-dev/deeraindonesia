import { fireEvent, render, renderHook } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useBackButtonClose } from "./useBackButtonClose";

// `history.back()` di jsdom bersifat async (popstate-nya tidak langsung
// muncul), itu yang bikin test lama OOM kalau dipanggil sungguhan dlm loop.
// Jadi di semua test, history.back() selalu di-mock (no-op) — kita hanya
// mengecek APAKAH dia dipanggil, bukan menunggu efeknya. pushState/
// replaceState dibiarkan JALAN SUNGGUHAN (tidak di-mock) supaya
// window.history.state benar2 berubah, karena guard logic hook ini
// (lihat useBackButtonClose.js) bergantung pada state itu.
let backSpy;

beforeEach(() => {
  backSpy = vi.spyOn(window.history, "back").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

function firePopState() {
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function pressBack() {
  // Simulasikan browser benar2 sudah pindah ke entry sebelumnya (state
  // bukan milik kita lagi), baru kirim popstate-nya — ini yg membedakan
  // "tombol back beneran" dari "echo" popstate milik entry lain.
  window.history.replaceState({ __notOurGuard: true }, "");
  firePopState();
}

describe("useBackButtonClose", () => {
  it("tidak push history saat isOpen false", () => {
    const pushSpy = vi.spyOn(window.history, "pushState");
    renderHook(() => useBackButtonClose(false, vi.fn()));
    expect(pushSpy).not.toHaveBeenCalled();
    pushSpy.mockRestore();
  });

  it("push history (dgn tanda guard) saat isOpen true", () => {
    renderHook(() => useBackButtonClose(true, vi.fn()));
    expect(window.history.state).toEqual(
      expect.objectContaining({ __modalBackGuard: true, __modalBackGuardId: expect.any(Number) }),
    );
  });

  it("memanggil onClose saat tombol back BENERAN ditekan", () => {
    const onClose = vi.fn();
    renderHook(() => useBackButtonClose(true, onClose));
    pressBack();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("tidak memanggil onClose kalau isOpen false", () => {
    const onClose = vi.fn();
    renderHook(() => useBackButtonClose(false, onClose));
    pressBack();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("saat ditutup BUKAN lewat back (unmount biasa, entry kita masih current), history.back dipanggil sekali supaya back selanjutnya tidak jadi no-op", async () => {
    const { unmount } = renderHook(() => useBackButtonClose(true, vi.fn()));
    unmount();
    // Pengecekan "apakah entry kita masih current" ditunda ke microtask
    // (lihat useBackButtonClose.js) supaya modal lain yg mount di commit
    // React yg sama kebagian push duluan — jadi di sini kita tunggu 1 tick.
    await Promise.resolve();
    expect(backSpy).toHaveBeenCalledTimes(1);
  });

  it("saat ditutup LEWAT back, tidak memanggil history.back lagi saat unmount (menghindari double-pop)", () => {
    const onClose = vi.fn();
    const { rerender, unmount } = renderHook(({ isOpen }) => useBackButtonClose(isOpen, onClose), {
      initialProps: { isOpen: true },
    });
    pressBack();
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender({ isOpen: false });

    backSpy.mockClear();
    unmount();
    expect(backSpy).not.toHaveBeenCalled();
  });

  it("BUG: modal anak (nested) ditutup BUKAN lewat back (mis. onSelect di picker) TIDAK membuat modal induk yang masih terbuka ikut tertutup", async () => {
    const onCloseParent = vi.fn();
    const onCloseChild = vi.fn();

    renderHook(() => useBackButtonClose(true, onCloseParent));
    const parentState = window.history.state;

    const { unmount: unmountChild } = renderHook(() => useBackButtonClose(true, onCloseChild));

    // Anak ditutup via aksi non-back (mis. memilih item) -> unmount biasa.
    unmountChild();
    await Promise.resolve();
    expect(backSpy).toHaveBeenCalledTimes(1);

    // Simulasikan efek asinkron dari history.back() milik si anak itu:
    // browser akhirnya benar2 pindah ke entry induk, lalu fire popstate.
    window.history.replaceState(parentState, "");
    firePopState();

    expect(onCloseParent).not.toHaveBeenCalled();
    expect(onCloseChild).not.toHaveBeenCalled();
  });

  it("picker yang ditutup lewat pilihan tidak menutup form induk walau ada entry lain di antaranya", async () => {
    const onClosePage = vi.fn();
    renderHook(() => useBackButtonClose(true, onClosePage));
    renderHook(() => useBackButtonClose(true, vi.fn()));
    const middleState = window.history.state;
    const { unmount: unmountPicker } = renderHook(() => useBackButtonClose(true, vi.fn()));

    unmountPicker();
    await Promise.resolve();
    window.history.replaceState(middleState, "");
    firePopState();

    expect(onClosePage).not.toHaveBeenCalled();
  });

  it("entry guard dari halaman lama (sebelum reload) tidak menahan tombol back", () => {
    const onClose = vi.fn();
    renderHook(() => useBackButtonClose(true, onClose));
    window.history.replaceState({ __modalBackGuard: true, __modalBackGuardId: 9999 }, "");
    firePopState();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("BUG: kalau penutupan modal JUGA memicu push history lain (mis. navigasi <Link>) sebelum unmount, cleanup TIDAK memanggil history.back (tidak membatalkan navigasi itu)", async () => {
    const onClose = vi.fn();
    const { unmount } = renderHook(() => useBackButtonClose(true, onClose));

    // Sesuatu yg lain (navigasi route) mendorong entry baru DI ATAS entry kita.
    window.history.pushState({ someOtherRoute: true }, "");

    unmount();
    await Promise.resolve();

    expect(backSpy).not.toHaveBeenCalled();
  });

  it("BUG: modal ditutup BARENGAN modal lain dibuka di commit React yang SAMA (mis. tombol Edit yg manggil onClose() lalu onEdit() sekaligus) tidak ikut menutup modal baru itu", async () => {
    const onCloseDetail = vi.fn();
    const onCloseForm = vi.fn();

    function DetailModal() {
      useBackButtonClose(true, onCloseDetail);
      return null;
    }
    function FormModal() {
      useBackButtonClose(true, onCloseForm);
      return null;
    }
    function Harness() {
      const [mode, setMode] = useState("detail");
      return (
        <div>
          {mode === "detail" && <DetailModal />}
          {mode === "form" && <FormModal />}
          <button onClick={() => setMode("form")}>Edit Produk</button>
        </div>
      );
    }

    const { getByText } = render(<Harness />);
    // Tombol "Edit Produk" di ProductDetailModal manggil onClose() lalu
    // onEdit() sekaligus dalam 1 handler -> DetailModal unmount, FormModal
    // mount, dalam commit React yg SAMA.
    fireEvent.click(getByText("Edit Produk"));
    await Promise.resolve();

    expect(onCloseForm).not.toHaveBeenCalled();
    expect(onCloseDetail).not.toHaveBeenCalled();
  });

  it("selalu memanggil versi onClose terbaru (ref), bukan closure lama", () => {
    const onCloseOld = vi.fn();
    const onCloseNew = vi.fn();
    const { rerender } = renderHook(({ cb }) => useBackButtonClose(true, cb), {
      initialProps: { cb: onCloseOld },
    });
    rerender({ cb: onCloseNew });
    pressBack();
    expect(onCloseOld).not.toHaveBeenCalled();
    expect(onCloseNew).toHaveBeenCalledTimes(1);
  });

  it("re-open (isOpen false -> true) memasang listener popstate baru lagi", () => {
    const onClose = vi.fn();
    const { rerender } = renderHook(({ isOpen }) => useBackButtonClose(isOpen, onClose), {
      initialProps: { isOpen: true },
    });
    pressBack();
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender({ isOpen: false });
    rerender({ isOpen: true });
    pressBack();
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
