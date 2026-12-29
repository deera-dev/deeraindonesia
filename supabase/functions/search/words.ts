const FILLERS = new Set(
  "ada aku apa bagaimana bisa cara cari carikan di dimana dong gimana ingin ke lihat mana mau mencari saya tolong untuk yang".split(
    " ",
  ),
);

export function splitWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

export function searchWords(query: string): string[] {
  const words = splitWords(query);
  const kept = words.filter((w) => !FILLERS.has(w));
  return kept.length > 0 ? kept : words;
}

function countMistakes(typed: string, meant: string): number {
  let previous: number[] = [];
  let row = Array.from({ length: meant.length + 1 }, (_, i) => i);
  for (let i = 1; i <= typed.length; i++) {
    const next = [i];
    for (let j = 1; j <= meant.length; j++) {
      const same = typed[i - 1] === meant[j - 1];
      let cost = Math.min(row[j - 1]! + (same ? 0 : 1), row[j]! + 1, next[j - 1]! + 1);
      const swapped =
        i > 1 && j > 1 && typed[i - 1] === meant[j - 2] && typed[i - 2] === meant[j - 1];
      if (swapped) cost = Math.min(cost, previous[j - 2]! + 1);
      next.push(cost);
    }
    previous = row;
    row = next;
  }
  return row[meant.length]!;
}

export function isTypoOf(typed: string, meant: string): boolean {
  if (typed.length < 4 || /\d/.test(typed)) return false;
  const allowed = typed.length >= 7 ? 2 : 1;
  return [typed.length - 1, typed.length, typed.length + 1].some(
    (length) => countMistakes(typed, meant.slice(0, length)) <= allowed,
  );
}

export function phoneDigits(query: string): string | null {
  if (!/^[\d\s+().-]+$/.test(query.trim())) return null;
  const digits = query.replace(/\D/g, "").replace(/^(62|0)/, "");
  return digits.length >= 4 ? digits : null;
}
