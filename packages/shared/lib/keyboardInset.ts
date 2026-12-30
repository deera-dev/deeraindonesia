/**
 * Tells the page how much of its bottom edge a keyboard covers.
 * `data-keyboard` on <html> is "pad" (our number pad, "pad-quick" with
 * a row of choices on top), "letters" (our text keyboard)
 * or "text" (the phone's own),
 * and `--aurum-kb-h` holds the covered height. Styles live in aurum-components.css.
 */
const VAR = "--aurum-kb-h";
const MIN_KEYBOARD = 120;

let padUsers = 0;
let tallest = 0;
let width = 0;

const root = () => document.documentElement;

/** `beside` is shown too where both fit, e.g. the save button under the last field. */
export function revealField(el: Element | null, beside?: Element | null) {
  requestAnimationFrame(() => {
    beside?.scrollIntoView?.({ block: "nearest" });
    el?.scrollIntoView?.({ block: "nearest" });
  });
}

/** Call when one of our keyboards appears; run the result when it goes away. */
export function holdPadInset(kind: "pad" | "pad-quick" | "letters" = "pad"): () => void {
  padUsers += 1;
  root().dataset.keyboard = kind;
  root().style.removeProperty(VAR);
  return () => {
    padUsers -= 1;
    // Waits a tick so moving to the next field doesn't move the page.
    setTimeout(() => {
      if (padUsers === 0 && root().dataset.keyboard !== "text") delete root().dataset.keyboard;
    });
  };
}

function usesPhoneKeyboard(el: Element | null): boolean {
  if (el instanceof HTMLTextAreaElement) return true;
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  return (
    el instanceof HTMLInputElement &&
    el.getAttribute("inputmode") !== "none" &&
    !["checkbox", "radio", "range", "button", "submit", "file", "color"].includes(el.type)
  );
}

/** The page is much shorter than it has been, so the phone's keyboard is open. */
export function phoneKeyboardIsOpen(): boolean {
  const vv = window.visualViewport;
  if (!vv || vv.scale > 1.05 || vv.width !== width) return false;
  return tallest - vv.height > MIN_KEYBOARD;
}

export function installKeyboardInset(): () => void {
  const vv = window.visualViewport;
  if (!vv) return () => {};
  tallest = vv.height;
  width = vv.width;

  function update() {
    if (!vv) return;
    if (vv.width !== width) {
      width = vv.width;
      tallest = vv.height;
    }
    tallest = Math.max(tallest, vv.height);
    if (padUsers > 0) return;
    const active = document.activeElement;
    const open = usesPhoneKeyboard(active) && phoneKeyboardIsOpen();
    const html = root();
    if (!open) {
      if (html.dataset.keyboard === "text") delete html.dataset.keyboard;
      html.style.removeProperty(VAR);
      return;
    }
    // Chrome shrinks the page itself (interactive-widget); Safari only covers it.
    const covered = Math.max(0, Math.round(html.clientHeight - vv.height - vv.offsetTop));
    const opening = html.dataset.keyboard !== "text";
    html.dataset.keyboard = "text";
    html.style.setProperty(VAR, `${covered}px`);
    if (opening) revealField(active);
  }
  const later = () => setTimeout(update);

  vv.addEventListener("resize", update);
  // Inside an iframe only the window reports it.
  window.addEventListener("resize", update);
  vv.addEventListener("scroll", update);
  document.addEventListener("focusin", later);
  document.addEventListener("focusout", later);
  return () => {
    vv.removeEventListener("resize", update);
    window.removeEventListener("resize", update);
    vv.removeEventListener("scroll", update);
    document.removeEventListener("focusin", later);
    document.removeEventListener("focusout", later);
  };
}
