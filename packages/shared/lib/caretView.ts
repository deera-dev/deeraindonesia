/**
 * Browsers only follow the caret for real key presses. Our keyboards edit from script,
 * so they call this, or a long text stays cut off at its first letters.
 */
type Field = HTMLInputElement | HTMLTextAreaElement;

/** Text kept in view beside a caret in the middle, so the next letters can be read. */
const CONTEXT = 24;
const COPIED = [
  "font",
  "letterSpacing",
  "wordSpacing",
  "lineHeight",
  "textTransform",
  "textIndent",
  "tabSize",
  "overflowWrap",
  "wordBreak",
] as const;

const px = (size: string) => Number.parseFloat(size) || 0;

/** Where the caret stands inside the text, measured on a hidden copy. */
function measure(field: Field, caret: number, style: CSSStyleDeclaration, textWidth: number) {
  const copy = document.createElement("div");
  for (const name of COPIED) copy.style[name] = style[name];
  const wraps = field instanceof HTMLTextAreaElement;
  Object.assign(copy.style, {
    position: "fixed",
    top: "0",
    left: "0",
    visibility: "hidden",
    pointerEvents: "none",
    whiteSpace: wraps ? "pre-wrap" : "pre",
    width: wraps ? `${textWidth}px` : "max-content",
  });
  const mark = document.createElement("span");
  mark.textContent = "\u200b";
  copy.setAttribute("aria-hidden", "true");
  copy.append(field.value.slice(0, caret), mark, field.value.slice(caret));
  document.body.append(copy);
  const at = { x: mark.offsetLeft, y: mark.offsetTop, line: mark.offsetHeight };
  copy.remove();
  return at;
}

/** The scroll position closest to `now` that shows `from` to `to`. */
const nearest = (now: number, from: number, to: number, size: number) =>
  Math.max(0, from < now ? from : to > now + size ? to - size : now);

/** The page or dialog body that scrolls around the field. */
function scrollerOf(field: Field): Element | null {
  for (let el = field.parentElement; el && el !== document.body; el = el.parentElement) {
    const scrolls = /auto|scroll/.test(getComputedStyle(el).overflowY);
    if (scrolls && el.scrollHeight > el.clientHeight) return el;
  }
  return document.scrollingElement;
}

/** A tall text can hold the caret behind the keyboard while the field itself shows. */
function revealLine(field: Field, top: number, height: number) {
  const scroller = scrollerOf(field);
  if (!scroller) return;
  const isPage = scroller === document.scrollingElement;
  const box = scroller.getBoundingClientRect();
  const from = isPage ? 0 : box.top;
  const to =
    (isPage ? window.innerHeight : box.bottom) - px(getComputedStyle(scroller).scrollPaddingBottom);
  const room = Math.max(0, Math.min(height, (to - from - height) / 2));
  if (top + height + room > to) scroller.scrollTop += top + height + room - to;
  else if (top - room < from) scroller.scrollTop += top - room - from;
}

/** Scrolls inside the field, and the page around a longer text, until the caret shows. */
export function revealCaret(field: Field) {
  const caret = field.selectionEnd ?? field.value.length;
  const isLong = field instanceof HTMLTextAreaElement;
  if (!isLong && field.scrollWidth <= field.clientWidth) return;
  if (!isLong && caret === field.value.length) {
    field.scrollLeft = field.scrollWidth;
    return;
  }
  const style = getComputedStyle(field);
  const width = field.clientWidth - px(style.paddingLeft) - px(style.paddingRight);
  const at = measure(field, caret, style, width);
  if (!isLong) {
    const beside = Math.min(CONTEXT, width / 4);
    field.scrollLeft = nearest(field.scrollLeft, at.x - beside, at.x + beside, width);
    return;
  }
  const y = at.y + px(style.paddingTop);
  if (caret === field.value.length) field.scrollTop = field.scrollHeight - field.clientHeight;
  else field.scrollTop = nearest(field.scrollTop, y, y + at.line, field.clientHeight);
  const top = field.getBoundingClientRect().top + px(style.borderTopWidth) + y - field.scrollTop;
  revealLine(field, top, at.line);
}
