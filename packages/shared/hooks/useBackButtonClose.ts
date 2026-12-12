import { useEffect, useRef } from "react";

export function useBackButtonClose(isOpen: boolean, onClose?: () => void): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const closedViaBackRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    closedViaBackRef.current = false;
    window.history.pushState({ __modalBackGuard: true }, "");

    function handlePopState() {
      closedViaBackRef.current = true;
      onCloseRef.current?.();
    }

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (!closedViaBackRef.current) {
        window.history.back();
      }
    };
  }, [isOpen]);
}

export default useBackButtonClose;
