import type { SearchPlace } from "./schema";
import { isTypoOf, phoneDigits, searchWords, splitWords } from "./words";

type Fits = (typed: string, word: string) => boolean;

const startsWord: Fits = (typed, word) => word.startsWith(typed);
const almostStartsWord: Fits = (typed, word) => startsWord(typed, word) || isTypoOf(typed, word);

function wordDistance(place: SearchPlace, typed: string, fits: Fits): number | null {
  const fields = [splitWords(place.title), splitWords(place.words)];
  for (const [field, words] of fields.entries()) {
    const at = words.findIndex((w) => fits(typed, w));
    if (at !== -1) return field + at / 100 + (words[at] === typed ? 0 : 0.005);
  }
  return null;
}

function rankPlaces(places: SearchPlace[], typed: string[], fits: Fits) {
  return places
    .map((place) => {
      const distances = typed
        .map((word) => wordDistance(place, word, fits))
        .filter((d): d is number => d !== null);
      return {
        place,
        hits: distances.length,
        distance: distances.reduce((sum, d) => sum + d, 0) + splitWords(place.title).length / 1000,
      };
    })
    .filter((r) => r.hits > 0)
    .sort((a, b) => b.hits - a.hits || a.distance - b.distance);
}

export function findPlaces(
  places: SearchPlace[],
  query: string,
): { places: SearchPlace[]; exact: boolean } {
  const typed = searchWords(query);
  if (typed.length === 0) return { places: [], exact: false };
  for (const fits of [startsWord, almostStartsWord]) {
    const all = rankPlaces(places, typed, fits).filter((r) => r.hits === typed.length);
    if (all.length > 0) return { places: all.map((r) => r.place), exact: fits === startsWord };
  }
  const some = rankPlaces(places, typed, startsWord);
  const most = some[0]?.hits;
  return { places: some.filter((r) => r.hits === most).map((r) => r.place), exact: false };
}

export function codeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/(^|[a-z])0+(?=\d)/g, "$1");
}

export interface SearchableProduct {
  kode: string;
  bahan?: string | null;
  warna?: string[] | null;
}

function codeDistance(kode: string, query: string): number | null {
  const typed = codeKey(query);
  if (!typed || !/\d/.test(typed)) return null;
  const key = codeKey(kode);
  if (key === typed) return 0;
  if (/^\d+$/.test(typed)) {
    const number = key.match(/\d+/)?.[0] ?? "";
    if (number === typed) return 1;
    return number.startsWith(typed) ? 3 : null;
  }
  const at = key.indexOf(typed);
  if (at === -1) return null;
  const cutsNumber = /\d$/.test(typed) && /^\d/.test(key.slice(at + typed.length));
  if (cutsNumber) return 3;
  return at === 0 ? 1 : 2;
}

function fieldDistance(product: SearchableProduct, typed: string[], fits: Fits): number | null {
  const words = splitWords(
    `${product.kode} ${product.bahan ?? ""} ${(product.warna ?? []).join(" ")}`,
  );
  const fitsAll = typed.every(
    (word) => codeDistance(product.kode, word) !== null || words.some((w) => fits(word, w)),
  );
  return fitsAll ? 5 : null;
}

export function findProducts<P extends SearchableProduct>(
  products: P[],
  query: string,
): { products: P[]; kodes: string[] } {
  const typed = searchWords(query);
  if (typed.length === 0) return { products: [], kodes: [] };
  for (const fits of [startsWord, almostStartsWord]) {
    const found = products
      .map((product) => ({
        product,
        distance: codeDistance(product.kode, query) ?? fieldDistance(product, typed, fits),
      }))
      .filter((r): r is { product: P; distance: number } => r.distance !== null)
      .sort((a, b) => a.distance - b.distance);
    if (found.length > 0) {
      return {
        products: found.map((r) => r.product),
        kodes: found
          .filter((r) => r.distance <= 2)
          .slice(0, 5)
          .map((r) => r.product.kode),
      };
    }
  }
  return { products: [], kodes: [] };
}

function holdsWord(text: string, typed: string) {
  if (/^\d{1,2}$/.test(typed)) return splitWords(text).some((w) => w.startsWith(typed));
  return text.includes(typed);
}

type Field = string | number | null | undefined;

export function filterByText<R>(rows: R[], query: string, fieldsOf: (row: R) => Field[]): R[] {
  const typed = searchWords(query);
  if (typed.length === 0) return [];
  const phone = phoneDigits(query);
  const texts = rows.map((row) => fieldsOf(row).filter(Boolean).join(" ").toLowerCase());
  const holds = rows.filter(
    (_, i) =>
      typed.every((word) => holdsWord(texts[i]!, word)) ||
      (phone !== null && texts[i]!.includes(phone)),
  );
  if (holds.length > 0) return holds;
  return rows.filter((_, i) => {
    const words = splitWords(texts[i]!);
    return typed.every((word) => words.some((w) => almostStartsWord(word, w)));
  });
}

export const CREATE_WORDS = "buat bikin tambah baru input catat";
