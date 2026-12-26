import { useEffect, useRef } from "react";

let guardSeq = 0;
const PAGE_KEY = Math.random().toString(36).slice(2);

function guardIdOf(state: unknown): number | null {
  const s = state as { __modalBackGuardId?: unknown; __modalBackGuardPage?: unknown } | null;
  if (!s || s.__modalBackGuardPage !== PAGE_KEY) return null;
  return typeof s.__modalBackGuardId === "number" ? s.__modalBackGuardId : null;
}

export function useBackButtonClose(isOpen: boolean, onClose?: () => void): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const closedViaBackRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    closedViaBackRef.current = false;
    const guardId = ++guardSeq;
    window.history.pushState(
      { __modalBackGuard: true, __modalBackGuardId: guardId, __modalBackGuardPage: PAGE_KEY },
      "",
    );

    function handlePopState() {
      // Kalau state SAAT INI masih punya id kita, yang baru saja ke-pop
      // bukan entry kita — melainkan entry anak/nested yang dipush setelah
      // kita (mis. picker di dalam form ini ditutup lewat seleksi, bukan
      // tombol back). Abaikan supaya kita (induk) tidak ikut tertutup.
      const current = guardIdOf(window.history.state);
      if (current !== null && current >= guardId) return;
      closedViaBackRef.current = true;
      onCloseRef.current?.();
    }

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (closedViaBackRef.current) return;
      // Ditunda ke microtask: kalau modal ini ditutup BARENGAN modal lain
      // dibuka dalam commit React yang sama (mis. tombol "Edit" yang
      // manggil onClose() lalu onEdit() sekaligus), effect modal baru itu
      // ikut jalan sinkron SEBELUM microtask ini — jadi push history-nya
      // sudah kejadian duluan saat kita cek di sini. Kalau tidak ditunda,
      // kita masih kelihatan "current" padahal sesaat lagi bakal ketiban,
      // lalu history.back() (yang asinkron) malah nge-pop entry modal BARU
      // itu, bukan punya kita sendiri.
      queueMicrotask(() => {
        // Hanya "bersihkan" entry kita sendiri lewat history.back() kalau
        // entry itu masih yang teratas (current). Kalau sesuatu yang lain
        // sudah mendorong entry baru di atas kita sejak kita buka (mis. modal
        // ini ditutup lewat <Link> yang sekaligus pindah route, atau modal
        // lain yang dibuka bersamaan), history.back() di sini akan
        // membatalkan itu — jadi dilewati saja.
        if (guardIdOf(window.history.state) === guardId) {
          window.history.back();
        }
      });
    };
  }, [isOpen]);
}

export default useBackButtonClose;
