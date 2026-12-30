const clean = (text: string) => text.trim().toLowerCase();

/** Unique values, the most used first; equal counts keep their order. */
export function byUse(values: (string | null | undefined)[]): string[] {
  const count = new Map<string, number>();
  for (const value of values) {
    const word = value?.trim();
    if (word) count.set(word, (count.get(word) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1]).map(([word]) => word);
}

/**
 * Known words that fit what is typed: the ones with a part starting with it come first.
 * An empty or finished field gets the first words, so put the most useful ones in front.
 */
export function matchWords(words: (string | null | undefined)[], typed: string, max = 12) {
  const q = clean(typed);
  const known = new Map<string, string>();
  for (const word of words) {
    if (word?.trim() && !known.has(clean(word))) known.set(clean(word), word.trim());
  }
  const isFinished = known.delete(q);
  if (!q || isFinished) return [...known.values()].slice(0, max);
  const found = [...known].filter(([key]) => key.includes(q));
  const starts = (key: string) => key.split(/[^\p{L}\p{N}]+/u).some((part) => part.startsWith(q));
  return [
    ...found.filter(([key]) => key.startsWith(q) || starts(key)),
    ...found.filter(([key]) => !key.startsWith(q) && !starts(key)),
  ]
    .slice(0, max)
    .map(([, word]) => word);
}
