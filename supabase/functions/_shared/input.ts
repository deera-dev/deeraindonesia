export type Raw = Record<string, unknown>;

export function asRaw(raw: unknown): Raw {
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Raw) : {};
}

export function text(value: unknown, message: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(message);
  return value.trim();
}

export function optionalText(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") throw new Error("Isian teks tidak valid.");
  return value;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function optionalDate(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string" || !DATE.test(value)) throw new Error("Tanggal tidak valid.");
  return value;
}

export function date(value: unknown): string {
  const d = optionalDate(value);
  if (!d) throw new Error("Tanggal wajib diisi.");
  return d;
}

export function wholeNumber(value: unknown, message: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) throw new Error(message);
  return value;
}
