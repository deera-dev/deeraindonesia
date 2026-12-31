const JT = 1_000_000;

export interface Unit {
  divide: number;
  /** "juta", "ribu", or "" for plain counts. */
  name: string;
  short: string;
  digits: number;
}

/** One unit for a whole chart, so its bars can be read against each other. */
export function moneyUnit(values: number[]): Unit {
  const max = Math.max(0, ...values.map(Math.abs));
  if (max >= 1000 * JT) return { divide: 1000 * JT, name: "miliar", short: "M", digits: 1 };
  if (max >= JT) return { divide: JT, name: "juta", short: "jt", digits: max < 10 * JT ? 1 : 0 };
  return { divide: 1000, name: "ribu", short: "rb", digits: 0 };
}

export const COUNT_UNIT: Unit = { divide: 1, name: "", short: "", digits: 0 };

const local = (n: number, digits: number) =>
  n.toLocaleString("id-ID", { maximumFractionDigits: digits });

/** The number above a bar. Something small never reads as nothing. */
export function inUnit(value: number, unit: Unit): string {
  const smallest = 10 ** -unit.digits;
  const scaled = value / unit.divide;
  if (scaled !== 0 && Math.abs(scaled) < smallest / 2) return `<${local(smallest, unit.digits)}`;
  return local(scaled, unit.digits);
}

/** "72 jt", "1,5 jt", "900 rb", "-3,4 jt" */
export function money(value: number): string {
  const unit = moneyUnit([value]);
  if (Math.round(Math.abs(value)) < 1000) return `Rp ${local(Math.round(value), 0)}`;
  return `${inUnit(value, unit)} ${unit.short}`;
}

/** "72–79 jt", or one number when both ends read the same. */
export function moneyRange(low: number, high: number): string {
  const unit = moneyUnit([low, high]);
  const [a, b] = [inUnit(low, unit), inUnit(high, unit)];
  if (a === b) return `${b} ${unit.short}`;
  return low < 0 ? `${a} sampai ${b} ${unit.short}` : `${a}–${b} ${unit.short}`;
}

export function countRange(low: number, high: number): string {
  const [a, b] = [local(low, 0), local(high, 0)];
  return a === b ? b : `${a}–${b}`;
}

/** Null when there is nothing fair to compare with. */
export function changeText(now: number, before: number | null | undefined): string | null {
  if (!before || before <= 0) return null;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return "sama";
  if (pct >= 1000) return `naik ${local(now / before, 0)}x`;
  return `${pct > 0 ? "naik" : "turun"} ${local(Math.abs(pct), 0)}%`;
}
