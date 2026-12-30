import type { Picks, ProductInfo, SourceColor, SourcePrint, SourceSet } from "./schema";

export const MAX_SIZE_TEXT = 40;

const same = (a: string, b: string) => a.trim().toUpperCase() === b.trim().toUpperCase();

/** Matches by colour name only. Everything else waits for the person. */
export function matchByName(source: Pick<SourceSet, "colors">, target: ProductInfo): Picks {
  return Object.fromEntries(
    source.colors.map((c) => [
      c.key,
      target.warna.find((w) => c.warna !== null && same(w, c.warna)) ?? null,
    ]),
  );
}

/** One colour belongs to one photo, so the photo that had it gives it up. */
export function withPick(picks: Picks, key: string, warna: string | null): Picks {
  const next: Picks = {};
  for (const [k, w] of Object.entries(picks)) next[k] = w !== null && w === warna ? null : w;
  return { ...next, [key]: warna };
}

export function pickList(picks: Picks): { key: string; warna: string }[] {
  return Object.entries(picks).flatMap(([key, warna]) => (warna ? [{ key, warna }] : []));
}

/** The photo that becomes the main one, by the same rule as the server. */
export function mainKey(source: SourceSet, target: ProductInfo, picks: Picks): string | null {
  const main = source.colors.find((c) => c.main);
  if (main && (target.warna.length === 0 || picks[main.key])) return main.key;
  const warna = target.warna.find((w) => Object.values(picks).includes(w));
  return Object.keys(picks).find((k) => warna && picks[k] === warna) ?? null;
}

export function colorsWithoutPhoto(target: ProductInfo, picks: Picks): string[] {
  const used = Object.values(picks);
  return target.warna.filter((w) => !used.includes(w));
}

export type PrintState = "ok" | "check" | "no";

/** A lineup names its colours, so it can be judged. A collage can't: "check" asks the person. */
export function printState(
  print: SourcePrint,
  source: SourceSet,
  target: ProductInfo,
  picks: Picks,
): PrintState {
  const unused = source.colors.some((c) => !picks[c.key]);
  if (print.kind === "collage") return unused ? "check" : "ok";
  const known = (name: string) => {
    const color = source.colors.find((c) => c.warna !== null && same(c.warna, name));
    return color ? !!picks[color.key] : target.warna.some((w) => same(w, name));
  };
  return print.warna.length > 0 && print.warna.every(known) ? "ok" : "no";
}

export function sizeText(sizes: string[]): string {
  return sizes.join(" · ");
}

export function photoCount(source: SourceSet, target: ProductInfo, picks: Picks): number {
  const taken = (c: SourceColor) => (target.warna.length === 0 ? c.main : !!picks[c.key]);
  return source.colors.filter(taken).reduce((sum, c) => sum + c.photos, 0);
}
