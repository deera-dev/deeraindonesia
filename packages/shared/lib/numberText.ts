export type NumberKind = "integer" | "money" | "decimal" | "digits";

const MAX_LENGTH = 15;

/** Stored text ("1500", "2.5") from what the field shows ("1.500", "2,5"). */
export function parseNumberText(
  text: string,
  kind: NumberKind,
  keepFraction = false,
  allowNegative = false,
): string {
  if (allowNegative && /^\s*[-−]/.test(text)) {
    return `-${parseNumberText(text.replace(/^\s*[-−]/, ""), kind, keepFraction)}`;
  }
  if (kind === "digits") return text.replace(/\D/g, "").slice(0, MAX_LENGTH);
  const fraction = kind === "decimal" || keepFraction;
  const normal = kind === "decimal" ? text.replace(/\./g, ",") : text.replace(/\./g, "");
  const at = fraction ? normal.indexOf(",") : -1;
  const whole = (at < 0 ? normal : normal.slice(0, at)).replace(/\D/g, "").slice(0, MAX_LENGTH);
  const trimmed = whole.replace(/^0+(?=\d)/, "");
  if (at < 0) return trimmed;
  return `${trimmed || "0"}.${normal.slice(at).replace(/\D/g, "").slice(0, 6)}`;
}

export function hasFraction(value: string): boolean {
  return /\.\d*[1-9]/.test(value);
}

/** What the field shows for a stored value. Money gets thousands separators. */
export function formatNumberText(
  value: string | number | null | undefined,
  kind: NumberKind,
): string {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  if (kind === "digits") return raw;
  if (raw.startsWith("-")) return `-${formatNumberText(raw.slice(1), kind)}`;
  if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return "";
  const [whole = "", part] = raw.split(".");
  const shown = kind === "money" ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : whole;
  if (part === undefined || (kind !== "decimal" && !hasFraction(raw))) return shown;
  return `${shown || "0"},${part}`;
}

const significant = (text: string) => text.replace(/[^\d,]/g, "").length;

/** Caret position that keeps the same number of digits on its right. */
export function caretFor(display: string, digitsRight: number): number {
  for (let i = display.startsWith("-") ? 1 : 0; i <= display.length; i++) {
    if (significant(display.slice(i)) <= digitsRight) return i;
  }
  return display.length;
}

export interface TextEdit {
  text: string;
  digitsRight: number;
}

/** Result of a pad key: inserted text, or null to delete one digit. */
export function editNumberText(
  display: string,
  start: number,
  end: number,
  insert: string | null,
): TextEdit {
  const after = display.slice(end);
  let before = display.slice(0, start);
  if (insert !== null) before += insert;
  else if (start === end) before = before.replace(/[\d,]\D*$/, "");
  return { text: before + after, digitsRight: significant(after) };
}

export function digitsRightOf(display: string, caret: number | null): number {
  return caret === null ? 0 : significant(display.slice(caret));
}
