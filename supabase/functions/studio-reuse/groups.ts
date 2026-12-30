export interface GenRow {
  id: string;
  image_role: string;
  status: string;
  output_image_url: string | null;
  output_thumb_url: string | null;
  variant_warna: string | null;
  variant_product_images: unknown;
  pose_id: string | null;
  created_at: string;
}

export interface SetRow {
  id: string;
  product_kode: string | null;
  product_warna: string | null;
  status: string;
  published_at: string | null;
  created_at: string;
  lineup_color_refs: unknown;
  lineup_color_order: unknown;
  ai_generations: GenRow[];
}

export interface ProductRow {
  kode: string;
  image: string | null;
  warna: unknown;
  variants: unknown;
}

export interface ProductInfo {
  kode: string;
  image: string | null;
  warna: string[];
  sizes: string[];
}

/** All photos of one colour in a set. */
export interface ColorGroup {
  key: string;
  main: boolean;
  /** Null when the set doesn't say for sure which colour its main photo shows. */
  warna: string | null;
  photo: string;
  gens: GenRow[];
}

export interface PrintInfo {
  id: string;
  kind: "collage" | "lineup";
  photo: string;
  /** Colour names printed under a lineup. Empty for a collage. */
  warna: string[];
}

export const MAIN_KEY = "main";
const MAIN_ROLES = ["utama", "angle", "detail", "kolase_gabungan", "kolase_detail"];
const SERI_ROLES = ["seri", "seri_angle"];

export const sameWarna = (a: string, b: string) =>
  a.trim().toUpperCase() === b.trim().toUpperCase();

function textList(raw: unknown): string[] {
  return (Array.isArray(raw) ? raw : []).filter(
    (v): v is string => typeof v === "string" && v.trim() !== "" && v !== "_",
  );
}

export function productInfo(row: ProductRow): ProductInfo {
  const variants = Array.isArray(row.variants) ? row.variants : [];
  return {
    kode: row.kode,
    image: row.image,
    warna: textList(row.warna),
    sizes: textList(variants.map((v) => (v as { size?: unknown } | null)?.size)),
  };
}

function done(gens: GenRow[]): GenRow[] {
  return gens.filter((g) => g.status === "completed" && !!g.output_image_url);
}

const thumb = (g: GenRow) => g.output_thumb_url ?? (g.output_image_url as string);

function mainWarna(set: SetRow, seri: string[], productColors: string[]): string | null {
  const named = set.product_warna?.trim();
  const taken = (warna: string) => seri.some((s) => sameWarna(s, warna));
  if (named && !taken(named)) return named;
  const left = productColors.filter((w) => !taken(w));
  return left.length === 1 ? (left[0] ?? null) : null;
}

export function colorGroups(set: SetRow, productColors: string[]): ColorGroup[] {
  const gens = done(set.ai_generations);
  const seri: ColorGroup[] = [];
  for (const g of gens.filter((x) => SERI_ROLES.includes(x.image_role))) {
    const warna = g.variant_warna?.trim();
    if (!warna) continue;
    const key = `seri:${warna.toUpperCase()}`;
    const group = seri.find((x) => x.key === key);
    if (group) group.gens.push(g);
    else seri.push({ key, main: false, warna, photo: "", gens: [g] });
  }
  const groups: ColorGroup[] = [];
  const main = gens.filter((g) => MAIN_ROLES.includes(g.image_role));
  const allSeri = set.ai_generations
    .filter((g) => SERI_ROLES.includes(g.image_role) && g.variant_warna)
    .map((g) => g.variant_warna as string);
  groups.push({
    key: MAIN_KEY,
    main: true,
    warna: mainWarna(set, allSeri, productColors),
    photo: "",
    gens: main,
  });
  return [...groups, ...seri].flatMap((group) => {
    const front = group.gens.find((g) => g.image_role === (group.main ? "utama" : "seri"));
    return front ? [{ ...group, photo: thumb(front) }] : [];
  });
}

export function lineupNames(set: Pick<SetRow, "lineup_color_refs">): string[] {
  const refs = Array.isArray(set.lineup_color_refs) ? set.lineup_color_refs : [];
  return textList(refs.map((r) => (r as { warna?: unknown } | null)?.warna));
}

/** Pictures with the code printed on them. They are made again, never copied. */
export function prints(set: SetRow): PrintInfo[] {
  return done(set.ai_generations).flatMap((g) => {
    if (g.image_role === "kolase_pilihan") {
      return [{ id: g.id, kind: "collage" as const, photo: thumb(g), warna: [] }];
    }
    if (g.image_role === "kolase_warna") {
      return [{ id: g.id, kind: "lineup" as const, photo: thumb(g), warna: lineupNames(set) }];
    }
    return [];
  });
}

const fabric = (kode: string) => /-([A-Z]+)$/i.exec(kode)?.[1]?.toUpperCase() ?? null;
const codeNumber = (kode: string) => Number(/\d+/.exec(kode)?.[0] ?? Number.NaN);

export function fabricOf(kode: string): string | null {
  return fabric(kode);
}

/** Same fabric, other sizes, colours in common: worth showing first. The person decides by the photo. */
export function looksLikeTwin(a: ProductInfo, b: ProductInfo): boolean {
  if (a.kode === b.kode || !fabric(a.kode) || fabric(a.kode) !== fabric(b.kode)) return false;
  if (!a.sizes.length || !b.sizes.length) return false;
  if (a.sizes.some((s) => b.sizes.some((t) => sameWarna(s, t)))) return false;
  return a.warna.some((w) => b.warna.some((v) => sameWarna(w, v)));
}

export function byCodeDistance(kode: string) {
  const at = codeNumber(kode);
  return (a: { kode: string }, b: { kode: string }) =>
    Math.abs(codeNumber(a.kode) - at) - Math.abs(codeNumber(b.kode) - at);
}
