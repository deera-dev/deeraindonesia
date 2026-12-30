import { revealCaret } from "./caretView";

/** Finds and edits the text fields that our own text keyboard types into. */
export type TextField = HTMLInputElement | HTMLTextAreaElement;

// Chrome ignores inputmode on tel, email and url, so the phone's keyboard would open too.
// Phone numbers use type="text" inputMode="tel".
const TEXT_TYPES = ["text", "search"];
const SECRET = /username|password|one-time-code/;

const isField = (el: unknown): el is TextField =>
  el instanceof HTMLTextAreaElement ||
  (el instanceof HTMLInputElement && TEXT_TYPES.includes(el.type));

/** Logins, passwords and number fields keep the keyboard they have. */
export function isTextField(el: unknown): el is TextField {
  return (
    isField(el) &&
    !el.disabled &&
    // Read-only for a moment while the phone's keyboard closes (useOneKeyboard).
    (!el.readOnly || el.dataset.closingPhone !== undefined) &&
    !el.hasAttribute("data-number-field") &&
    !SECRET.test(el.getAttribute("autocomplete") ?? "")
  );
}

export function isPhoneNumberField(el: TextField): el is HTMLInputElement {
  return el instanceof HTMLInputElement && el.dataset.inputmode === "tel";
}

export function isSearchField(el: TextField): boolean {
  if (el instanceof HTMLTextAreaElement) return false;
  if (el.type === "search" || /^(search|go|send)$/.test(el.enterKeyHint ?? "")) return true;
  return /^cari\b/i.test(el.getAttribute("aria-label") || el.placeholder);
}

const isShown = (el: HTMLElement) => el.checkVisibility?.() ?? true;

/** The text or number field before or after this one in the same dialog, form or page. */
export function neighbourField(field: HTMLElement, step: 1 | -1): HTMLElement | null {
  const scope = field.closest('[role="dialog"], form, main') ?? document.body;
  const all = Array.from(scope.querySelectorAll<HTMLElement>("input, textarea")).filter(
    (el) =>
      el === field ||
      (isShown(el) && (isTextField(el) || el.matches("[data-number-field]:enabled"))),
  );
  return all[all.indexOf(field) + step] ?? null;
}

function selection(field: TextField): [number, number] {
  const end = field.value.length;
  return [field.selectionStart ?? end, field.selectionEnd ?? end];
}

function select(field: TextField, start: number, end = start) {
  try {
    field.setSelectionRange(start, end);
  } catch {
    // Email fields have no selection to set.
  }
}

/** Same steps as execCommand, for browsers without it. */
function replace(field: TextField, start: number, end: number, text: string, inputType: string) {
  const room = field.maxLength < 0 ? Infinity : field.maxLength - field.value.length + end - start;
  const added = text.slice(0, Math.max(0, room));
  if (start === end && !added) return;
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  const next = field.value.slice(0, start) + added + field.value.slice(end);
  Object.getOwnPropertyDescriptor(proto.prototype, "value")?.set?.call(field, next);
  select(field, start + added.length);
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType, data: added || null }));
}

/** Runs a native edit; true when the browser did it and told the page. */
function nativeEdit(command: "insertText" | "delete", text?: string): boolean {
  let done = false;
  const seen = () => {
    done = true;
  };
  window.addEventListener("input", seen, true);
  try {
    document.execCommand?.(command, false, text);
  } catch {
    done = false;
  }
  window.removeEventListener("input", seen, true);
  return done;
}

export function insertText(field: TextField, text: string) {
  if (!isTextField(field)) return;
  const [start, end] = selection(field);
  const length = field.value.length - (end - start) + text.length;
  if (!nativeEdit("insertText", text)) replace(field, start, end, text, "insertText");
  // A page that rewrites the value (capitals) sends the caret to the end.
  const caret = start + text.length;
  if (field.value.length === length && selection(field)[0] !== caret) select(field, caret);
  revealCaret(field);
}

function deleteRange(field: TextField, start: number, end: number) {
  const length = field.value.length - (end - start);
  if (!nativeEdit("delete")) replace(field, start, end, "", "deleteContentBackward");
  if (field.value.length === length && selection(field)[0] !== start) select(field, start);
  revealCaret(field);
}

/** Removes the selection, or the character (or word) before the caret. */
export function deleteBack(field: TextField, wholeWord = false) {
  if (!isTextField(field)) return;
  const [start, end] = selection(field);
  if (start !== end) return deleteRange(field, start, end);
  if (start === 0) return;
  const before = field.value.slice(0, start);
  const last = Array.from(before).at(-1) ?? "";
  const size = wholeWord ? (/\S*\s*$/.exec(before)?.[0].length ?? 1) : last.length;
  if (wholeWord) select(field, start - size, start);
  deleteRange(field, start - size, start);
}

export function replaceAll(field: TextField, text: string) {
  field.select();
  if (text) insertText(field, text);
  else deleteBack(field);
}

export function moveCaret(field: TextField, by: number) {
  const [start, end] = selection(field);
  const from = by < 0 ? start : end;
  select(field, Math.min(field.value.length, Math.max(0, from + by)));
  revealCaret(field);
}

/** True where a phone keyboard would start with a capital by itself. */
export function startsSentence(field: TextField): boolean {
  if (isSearchField(field)) return false;
  if (/^(none|off)$/.test(field.getAttribute("autocapitalize") ?? "")) return false;
  return /(^|[.!?]\s+|\n)$/.test(field.value.slice(0, selection(field)[0]));
}

export function typesCapitals(field: TextField): boolean {
  return (
    field.getAttribute("autocapitalize") === "characters" ||
    getComputedStyle(field).textTransform === "uppercase"
  );
}

/** Choices of a <datalist>, which phones only show on their own keyboard. */
export function listMatches(field: TextField, max = 12): string[] {
  const list = field instanceof HTMLInputElement ? field.list : null;
  if (!list) return [];
  const typed = field.value.trim().toLowerCase();
  const values = Array.from(list.querySelectorAll("option"), (o) => o.value);
  return values
    .filter((v) => v && v.toLowerCase() !== typed && v.toLowerCase().includes(typed))
    .slice(0, max);
}

const isOnlyField = (field: TextField) =>
  field.form !== null &&
  Array.from(field.form.elements).filter(
    (el) => isField(el) || el.matches("[type=password], [type=tel], [type=email], [type=url]"),
  ).length === 1;

export type EnterAction = "newline" | "search" | "next" | "submit" | "close";

export function enterAction(field: TextField): EnterAction {
  if (field instanceof HTMLTextAreaElement) return "newline";
  if (isSearchField(field)) return "search";
  if (neighbourField(field, 1)) return "next";
  return isOnlyField(field) ? "submit" : "close";
}

export function submitButton(form: HTMLFormElement) {
  return Array.from(form.elements).find(
    (el): el is HTMLButtonElement | HTMLInputElement =>
      (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) && el.type === "submit",
  );
}

function submit(form: HTMLFormElement) {
  const button = submitButton(form);
  if (button) button.click();
  else form.requestSubmit();
}

/** Lets the field's own Enter handler go first, like a real Enter key. */
export function pressEnter(field: TextField) {
  const action = enterAction(field);
  const { value } = field;
  const untouched = field.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Enter",
      code: "Enter",
      keyCode: 13,
      bubbles: true,
      cancelable: true,
    } as KeyboardEventInit),
  );
  if (!untouched) return;
  if (action === "newline") {
    insertText(field, "\n");
    return;
  }
  // After the page has drawn what its handler changed.
  setTimeout(() => {
    if (!field.isConnected || document.activeElement !== field || field.value !== value) return;
    // A search box inside a bigger form must not save that form.
    const form = isOnlyField(field) ? field.form : null;
    if (action === "next") neighbourField(field, 1)?.focus();
    else field.blur();
    if (form && (action === "submit" || action === "search")) submit(form);
  });
}
