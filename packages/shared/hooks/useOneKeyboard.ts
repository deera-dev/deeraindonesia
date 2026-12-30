import { useEffect, useRef } from "react";
import { phoneKeyboardIsOpen } from "../lib/keyboardInset";

/** Longer than any phone takes to slide its keyboard away. */
const PATIENCE = 800;

/**
 * Two keyboards never stay open together: if the phone's comes up beside ours it is
 * closed, and `onStuck` runs when it won't go, so ours can step aside.
 */
export function useOneKeyboard(field: HTMLInputElement | HTMLTextAreaElement, onStuck: () => void) {
  const stuck = useRef(onStuck);
  stuck.current = onStuck;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    function finish() {
      clearTimeout(timer);
      timer = undefined;
      field.readOnly = false;
      delete field.dataset.closingPhone;
    }
    function check() {
      if (!phoneKeyboardIsOpen()) {
        if (timer) finish();
        return;
      }
      if (timer) return;
      // Android closes its keyboard on a read-only field, and the focus stays.
      field.dataset.closingPhone = "";
      field.readOnly = true;
      timer = setTimeout(() => {
        finish();
        if (phoneKeyboardIsOpen()) stuck.current();
      }, PATIENCE);
    }
    check();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", check);
    window.addEventListener("resize", check);
    return () => {
      vv?.removeEventListener("resize", check);
      window.removeEventListener("resize", check);
      if (timer) finish();
    };
  }, [field]);
}
