import { isTextField, type TextField } from "./textField";

/**
 * Reports which text field our keyboard should type into, and keeps the phone's
 * own keyboard closed there. `null` means no field, or one using the phone's keyboard.
 */
export interface TextFieldWatcher {
  /** Hands the current field to the phone's keyboard until it loses focus. */
  switchToPhone: () => void;
  stop: () => void;
}

export function watchTextFields(onField: (field: TextField | null) => void): TextFieldWatcher {
  let current: TextField | null = null;
  let onPhone: TextField | null = null;
  let swapping = false;
  let removal: MutationObserver | undefined;

  function claim(field: TextField) {
    if (field.dataset.inputmode !== undefined) return;
    field.dataset.inputmode = field.getAttribute("inputmode") ?? "";
    field.setAttribute("inputmode", "none");
  }
  function release(field: TextField) {
    const before = field.dataset.inputmode;
    if (before === undefined) return;
    delete field.dataset.inputmode;
    if (before) field.setAttribute("inputmode", before);
    else field.removeAttribute("inputmode");
  }
  function show(field: TextField | null) {
    if (field === current) return;
    current = field;
    removal?.disconnect();
    if (field) {
      // Removing a focused field sends no blur.
      removal = new MutationObserver(() => {
        if (!field.isConnected) show(null);
      });
      removal.observe(document, { childList: true, subtree: true });
    }
    onField(field);
  }

  // Before the focus, or the phone's keyboard flashes open.
  function onPointerDown(e: Event) {
    const target = e.target instanceof Element ? e.target : null;
    const field = target?.closest("label")?.control ?? target;
    if (!isTextField(field) || field === onPhone) return;
    claim(field);
    if (field === document.activeElement) show(field);
  }
  function onFocusIn(e: FocusEvent) {
    if (swapping) return e.stopImmediatePropagation();
    const field = e.target;
    if (!isTextField(field)) return show(null);
    if (field === onPhone) return;
    claim(field);
    show(field);
  }
  function onFocusOut(e: FocusEvent) {
    if (swapping) return e.stopImmediatePropagation();
    // Voice typing or another app takes the focus from the whole page; the field stays active.
    if (e.target !== document.activeElement) {
      onPhone = null;
      if (isTextField(e.target)) release(e.target);
    }
    if (!isTextField(e.relatedTarget)) show(null);
  }
  const hideFocus = (e: Event) => {
    if (swapping) e.stopImmediatePropagation();
  };
  // Someone types on an attached keyboard or uses a scanner.
  function onKeyDown(e: KeyboardEvent) {
    if (e.key.length === 1 || /^(Backspace|Arrow)/.test(e.key)) show(null);
  }

  window.addEventListener("pointerdown", onPointerDown, true);
  window.addEventListener("focusin", onFocusIn, true);
  window.addEventListener("focusout", onFocusOut, true);
  window.addEventListener("focus", hideFocus, true);
  window.addEventListener("blur", hideFocus, true);
  window.addEventListener("keydown", onKeyDown, true);
  if (isTextField(document.activeElement)) {
    claim(document.activeElement);
    show(document.activeElement);
  }

  return {
    switchToPhone() {
      const field = current;
      if (!field) return;
      onPhone = field;
      release(field);
      show(null);
      // Phones pick their keyboard on focus, so focus again without telling the page.
      swapping = true;
      field.blur();
      field.focus();
      swapping = false;
    },
    stop() {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("focusin", onFocusIn, true);
      window.removeEventListener("focusout", onFocusOut, true);
      window.removeEventListener("focus", hideFocus, true);
      window.removeEventListener("blur", hideFocus, true);
      window.removeEventListener("keydown", onKeyDown, true);
      removal?.disconnect();
      if (current) release(current);
    },
  };
}
