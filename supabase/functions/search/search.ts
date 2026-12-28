import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { asRaw } from "../_shared/input.ts";
import { readAllPages } from "../_shared/paged.ts";
import { ADMIN_SOURCES, type Found, LIMIT, POS_SOURCES, type Row, type Source } from "./sources.ts";
import { isTypoOf, phoneDigits, searchWords } from "./words.ts";

interface Ask {
  words: string[];
  phone: string | null;
  kodes: string[];
}

export interface SearchAnswer {
  records: Found[];
  failed: string[];
  isGuess: boolean;
}

const MAX_KODES = 5;
const KODE = /^[\p{L}\p{N} ._/-]+$/u;

function readAsk(raw: unknown): Ask {
  const r = asRaw(raw);
  const query =
    typeof r.query === "string"
      ? r.query.slice(0, 80).replace(/surat\s+jalan/gi, "suratjalan")
      : "";
  const kodes = Array.isArray(r.kodes) ? r.kodes : [];
  return {
    words: searchWords(query).slice(0, 6),
    phone: phoneDigits(query),
    kodes: kodes
      .filter((k): k is string => typeof k === "string" && KODE.test(k))
      .slice(0, MAX_KODES),
  };
}

function start(db: SupabaseClient, source: Source) {
  const query = db.from(source.table).select(source.columns);
  return source.only ? (source.only(query as never) as unknown as typeof query) : query;
}

async function run(source: Source, query: ReturnType<typeof start>): Promise<Row[]> {
  const { data, error } = await query
    .order(source.order, { ascending: false })
    .limit(source.rows ?? LIMIT);
  if (error) throw error;
  return (data ?? []) as unknown as Row[];
}

function byWords(db: SupabaseClient, source: Source, words: string[]) {
  let query = start(db, source);
  for (const word of words) {
    query = query.or(source.texts.map((column) => `${column}.ilike.*${word}*`).join(","));
  }
  return run(source, query);
}

function byKodes(db: SupabaseClient, source: Source, kodes: string[]) {
  const { column, isItems } = source.kode!;
  if (!isItems) return run(source, start(db, source).in(column, kodes));
  const holds = (kode: string) => {
    const json = JSON.stringify([{ kode }]).replace(/[\\"]/g, "\\$&");
    return `${column}.cs."${json}"`;
  };
  return run(source, start(db, source).or(kodes.map(holds).join(",")));
}

async function readSource(db: SupabaseClient, source: Source, ask: Ask): Promise<Found[]> {
  const rest = ask.words.filter((w) => !source.words.includes(w));
  const reads: Promise<Row[]>[] = [];
  if (source.kode && ask.kodes.length > 0) reads.push(byKodes(db, source, ask.kodes));
  if (ask.phone && source.phone)
    reads.push(byWords(db, { ...source, texts: [source.phone] }, [ask.phone]));
  else if (rest.length > 0) reads.push(byWords(db, source, rest));
  const rows = new Map((await Promise.all(reads)).flat().map((row) => [String(row.id), row]));
  return source.toFound([...rows.values()]).slice(0, LIMIT);
}

function chooseSources(sources: Source[], words: string[]) {
  const named = sources.filter((s) => words.some((w) => s.words.includes(w)));
  const onlyNames = words.every((w) => named.some((s) => s.words.includes(w)));
  return named.length > 0 && !onlyNames ? named : sources;
}

const NAMED_TABLES = ["pelanggan", "toko"];

async function guessNames(db: SupabaseClient, sources: Source[], asked: string[]) {
  const named = sources.filter((s) => NAMED_TABLES.includes(s.table));
  const words = asked.filter((w) => !named.some((s) => s.words.includes(w)));
  if (words.length === 0) return [];
  const found = await Promise.all(
    named.map(async (source) => {
      const rows = await readAllPages<Row>(
        (from, to) =>
          db
            .from(source.table)
            .select(source.columns)
            .order("id")
            .range(from, to) as unknown as PromiseLike<{ data: Row[] | null; error: unknown }>,
      );
      const close = rows.filter((row) => {
        const names = searchWords(String(row.nama ?? ""));
        return words.every((w) => names.some((n) => n.startsWith(w) || isTypoOf(w, n)));
      });
      return source.toFound(close).slice(0, LIMIT);
    }),
  );
  return found.flat();
}

async function readAll(db: SupabaseClient, sources: Source[], ask: Ask) {
  const settled = await Promise.allSettled(sources.map((s) => readSource(db, s, ask)));
  const records: Found[] = [];
  const failed: string[] = [];
  settled.forEach((result, i) => {
    if (result.status === "fulfilled") records.push(...result.value);
    else {
      console.error("[search]", sources[i]!.kind, result.reason);
      failed.push(sources[i]!.kind);
    }
  });
  return { records, failed };
}

async function search(db: SupabaseClient, all: Source[], raw: unknown): Promise<SearchAnswer> {
  const ask = readAsk(raw);
  if (ask.words.length === 0) return { records: [], failed: [], isGuess: false };
  const chosen = chooseSources(all, ask.words);
  let found = await readAll(db, chosen, ask);
  const others = all.filter((s) => !chosen.includes(s));
  if (found.records.length === 0 && others.length > 0) found = await readAll(db, others, ask);
  if (found.records.length > 0 || found.failed.length > 0) return { ...found, isGuess: false };
  const guesses = await guessNames(db, chosen, ask.words);
  return { records: guesses, failed: [], isGuess: guesses.length > 0 };
}

export const searchAdmin = (db: SupabaseClient, raw: unknown) => search(db, ADMIN_SOURCES, raw);
export const searchPos = (db: SupabaseClient, raw: unknown) => search(db, POS_SOURCES, raw);
