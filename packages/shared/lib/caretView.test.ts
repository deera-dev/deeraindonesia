import { afterEach, describe, expect, it, vi } from "vitest";
import { revealCaret } from "./caretView";
import { deleteBack, insertText, moveCaret, replaceAll } from "./textField";

// jsdom lays nothing out: every letter is 10px wide and every line 20px high.
const LETTER = 10;
const LINE = 20;

function field(tag: "input" | "textarea", value: string, size: { width: number; height?: number }) {
  const el = document.createElement(tag) as HTMLInputElement;
  el.value = value;
  document.body.append(el);
  const lines = value.split("\n");
  const sizes = {
    clientWidth: size.width,
    clientHeight: size.height ?? LINE,
    scrollWidth: Math.max(size.width, Math.max(...lines.map((l) => l.length)) * LETTER),
    scrollHeight: Math.max(size.height ?? LINE, lines.length * LINE),
  };
  for (const [name, n] of Object.entries(sizes)) Object.defineProperty(el, name, { value: n });
  return el;
}

function layOutCopies() {
  const before = (mark: HTMLElement) => mark.previousSibling?.textContent ?? "";
  vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return (before(this).split("\n").at(-1)?.length ?? 0) * LETTER;
  });
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return (before(this).split("\n").length - 1) * LINE;
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(LINE);
}

const put = (el: HTMLInputElement, caret: number) => {
  el.setSelectionRange(caret, caret);
  revealCaret(el);
};

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("revealCaret", () => {
  it("scrolls a long text to its last letter", () => {
    const el = field("input", "JETBLACK WOLLFIS", { width: 100 });
    put(el, el.value.length);
    expect(el.scrollLeft).toBe(160);
  });

  it("leaves a text that fits alone", () => {
    const el = field("input", "WOLFIS", { width: 100 });
    put(el, 6);
    expect(el.scrollLeft).toBe(0);
  });

  it("follows a caret in the middle, with some letters on both sides", () => {
    layOutCopies();
    const el = field("input", "a".repeat(40), { width: 100 });
    put(el, 20);
    expect(el.scrollLeft).toBe(200 + 24 - 100);
    put(el, 18);
    expect(el.scrollLeft).toBe(124);
    put(el, 5);
    expect(el.scrollLeft).toBe(50 - 24);
    put(el, 0);
    expect(el.scrollLeft).toBe(0);
  });

  it("follows the caret's line in a longer text", () => {
    layOutCopies();
    const el = field("textarea", "a\nb\nc\nd\ne\nf", { width: 100, height: 40 });
    put(el, el.value.length);
    expect(el.scrollTop).toBe(80);
    put(el, 2);
    expect(el.scrollTop).toBe(20);
    put(el, 4);
    expect(el.scrollTop).toBe(20);
  });

  it("moves the page when the caret's line is behind the keyboard", () => {
    layOutCopies();
    const page = document.createElement("div");
    page.style.overflowY = "auto";
    document.body.append(page);
    Object.defineProperty(page, "clientHeight", { value: 200 });
    Object.defineProperty(page, "scrollHeight", { value: 900 });
    page.getBoundingClientRect = () => ({ top: 0, bottom: 200 }) as DOMRect;
    const el = field("textarea", "a\n".repeat(14), { width: 100, height: 300 });
    page.append(el);
    el.getBoundingClientRect = () => ({ top: 0 }) as DOMRect;
    put(el, 4);
    expect(page.scrollTop).toBe(0);
    put(el, el.value.length);
    expect(page.scrollTop).toBe(14 * LINE + LINE + LINE - 200);
  });

  it("removes the copy it measured with", () => {
    const el = field("input", "a".repeat(40), { width: 100 });
    put(el, 20);
    expect(document.body.children).toHaveLength(1);
  });
});

describe("our text keyboard", () => {
  it("keeps the caret in view while typing, deleting, moving and picking", () => {
    const el = field("input", "a".repeat(40), { width: 100 });
    el.focus();
    const forget = () => {
      el.scrollLeft = 0;
    };
    el.setSelectionRange(40, 40);
    insertText(el, "b");
    expect(el.scrollLeft).toBe(400);
    forget();
    deleteBack(el);
    expect(el.scrollLeft).toBe(400);
    forget();
    el.setSelectionRange(39, 39);
    moveCaret(el, 1);
    expect(el.scrollLeft).toBe(400);
    forget();
    replaceAll(el, "WOLFIS PREMIUM");
    expect(el.scrollLeft).toBe(400);
  });
});
