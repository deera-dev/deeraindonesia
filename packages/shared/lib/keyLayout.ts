export type Shift = "off" | "once" | "lock";

export interface KeySpec {
  /** The character it types, or an action name. */
  key: string;
  /** Width in tenths of the keyboard; 1 is a letter. */
  width?: number;
}

const chars = (text: string): KeySpec[] => Array.from(text, (key) => ({ key }));

const DIGITS = chars("1234567890");
const bottom = (page: string): KeySpec[] => [
  { key: page, width: 1.5 },
  { key: "," },
  { key: "space", width: 3.7 },
  { key: "-" },
  { key: "." },
  { key: "enter", width: 1.8 },
];

/** Digits and the hyphen stay beside the letters, for codes such as D-137-ZUR. */
export const LETTERS: KeySpec[][] = [
  DIGITS,
  chars("qwertyuiop"),
  chars("asdfghjkl"),
  [{ key: "shift", width: 1.5 }, ...chars("zxcvbnm"), { key: "delete", width: 1.5 }],
  bottom("symbols"),
];

export const SYMBOLS: KeySpec[][] = [
  DIGITS,
  chars("@#%&*+=/\\|"),
  chars("()\"':;!?_"),
  [{ key: "$", width: 1.5 }, ...chars("[]{}<>~"), { key: "delete", width: 1.5 }],
  bottom("letters"),
];

export const isChar = (key: string) => key.length === 1;
