import { useEffect, useRef } from "react";

let guardSeq = 0;

export function useBackButtonClose(isOpen, onClose) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const closedViaBackRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    closedViaBackRef.current = false;
    const guardId = ++guardSeq;
    window.history.pushState({ __modalBackGuard: true, __modalBackGuardId: guardId }, "");

    function handlePopState() {
      // Kalau state SAAT INI masih punya id kita, yang baru saja ke-pop
      // bukan entry kita — melainkan entry anak/nested yang dipush setelah
      // kita (mis. picker di dalam form ini ditutup lewat seleksi, bukan
      // tombol back). Abaikan supaya kita (induk) tidak ikut tertutup.
      if (window.history.state?.__modalBackGuardId === guardId) return;
      closedViaBackRef.current = true;
      onCloseRef.current?.();
    }

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      // Hanya "bersihkan" entry kita sendiri lewat history.back() kalau
      // entry itu masih yang teratas (current). Kalau sesuatu yang lain
      // sudah mendorong entry baru di atas kita sejak kita buka (mis. modal
      // ini ditutup lewat <Link> yang sekaligus pindah route), history.back()
      // di sini akan membatalkan navigasi itu — jadi dilewati saja.
      if (!closedViaBackRef.current && window.history.state?.__modalBackGuardId === guardId) {
        window.history.back();
      }
    };
  }, [isOpen]);
}

export default useBackButtonClose;
