import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import {
  byCodeDistance,
  colorGroups,
  fabricOf,
  looksLikeTwin,
  type ProductInfo,
  type ProductRow,
  prints,
  productInfo,
  type SetRow,
} from "./groups.ts";
import { requireId, requireKode } from "./plan.ts";

export const SET_COLUMNS =
  "id, product_kode, product_warna, status, published_at, created_at, lineup_color_refs, lineup_color_order, ai_generations(id, image_role, status, output_image_url, output_thumb_url, variant_warna, variant_product_images, pose_id, created_at)";
export const PRODUCT_COLUMNS = "kode, image, warna, variants";
const FINISHED = ["completed", "partial"];
const FOUND_LIMIT = 24;

export interface SourceSet {
  id: string;
  kode: string;
  sizes: string[];
  image: string;
  published: boolean;
  createdAt: string;
  twin: boolean;
  colors: { key: string; main: boolean; warna: string | null; photo: string; photos: number }[];
  prints: { id: string; kind: string; photo: string; warna: string[] }[];
}

export function searchTerm(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[,()%*\\]/g, "")
    .trim()
    .slice(0, 100);
}

export async function loadProduct(db: SupabaseClient, kode: string): Promise<ProductInfo> {
  const { data, error } = await db
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("kode", kode)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error(`Kode ${kode} nggak ketemu.`);
  return productInfo(data as ProductRow);
}

export function sourceSet(set: SetRow, product: ProductInfo, twin: boolean): SourceSet | null {
  const groups = colorGroups(set, product.warna);
  const [first] = groups;
  if (!first) return null;
  return {
    id: set.id,
    kode: product.kode,
    sizes: product.sizes,
    image: first.photo,
    published: !!set.published_at,
    createdAt: set.created_at,
    twin,
    colors: groups.map((g) => ({
      key: g.key,
      main: g.main,
      warna: g.warna,
      photo: g.photo,
      photos: g.gens.length,
    })),
    prints: prints(set),
  };
}

async function sameFabric(db: SupabaseClient, kode: string): Promise<ProductInfo[]> {
  const fabric = fabricOf(kode);
  if (!fabric) return [];
  const { data, error } = await db
    .from("products")
    .select(PRODUCT_COLUMNS)
    .ilike("kode", `%-${fabric}`);
  if (error) throw new Error(error.message);
  return ((data ?? []) as ProductRow[]).map(productInfo);
}

/** Finished photos another code can use, the likely twins first. */
export async function sources(db: SupabaseClient, raw: unknown) {
  const input = (raw ?? {}) as Record<string, unknown>;
  const kode = requireKode(input.kode);
  const term = searchTerm(input.search);
  const target = await loadProduct(db, kode);
  const twins = (await sameFabric(db, kode)).filter((p) => looksLikeTwin(target, p));

  const finished = () =>
    db
      .from("ai_generation_sets")
      .select(SET_COLUMNS)
      .in("status", FINISHED)
      .neq("product_kode", kode)
      .order("created_at", { ascending: false })
      .limit(FOUND_LIMIT);
  const [near, found] = await Promise.all([
    twins.length
      ? finished().in(
          "product_kode",
          twins.map((p) => p.kode),
        )
      : { data: [], error: null },
    term ? finished().ilike("product_kode", `%${term}%`) : finished(),
  ]);
  if (near.error) throw new Error(near.error.message);
  if (found.error) throw new Error(found.error.message);

  const nearSets = (near.data ?? []) as unknown as SetRow[];
  const foundSets = ((found.data ?? []) as unknown as SetRow[]).filter(
    (s) => !nearSets.some((n) => n.id === s.id),
  );
  const kodes = [...new Set(foundSets.map((s) => s.product_kode as string))];
  const others = kodes.length
    ? await db.from("products").select(PRODUCT_COLUMNS).in("kode", kodes)
    : { data: [], error: null };
  if (others.error) throw new Error(others.error.message);

  const products = [...twins, ...((others.data ?? []) as ProductRow[]).map(productInfo)];
  const build = (sets: SetRow[], twin: boolean) =>
    sets.flatMap((set) => {
      const product = products.find((p) => p.kode === set.product_kode);
      return (product && sourceSet(set, product, twin)) ?? [];
    });
  return {
    target,
    sources: [...build(nearSets, true).sort(byCodeDistance(kode)), ...build(foundSets, false)],
  };
}

/** Codes that can use the photos of one set, the likely twins first. */
export async function targets(db: SupabaseClient, raw: unknown) {
  const input = (raw ?? {}) as Record<string, unknown>;
  const setId = requireId(input.setId, "Hasil fotonya nggak ketemu.");
  const term = searchTerm(input.search);
  const { data, error } = await db
    .from("ai_generation_sets")
    .select(SET_COLUMNS)
    .eq("id", setId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const set = data as unknown as SetRow | null;
  if (!set?.product_kode) return { source: null, products: [] };
  const own = await loadProduct(db, set.product_kode);
  const source = FINISHED.includes(set.status) ? sourceSet(set, own, false) : null;
  if (!source) return { source: null, products: [] };

  const near = (await sameFabric(db, own.kode))
    .filter((p) => looksLikeTwin(own, p))
    .sort(byCodeDistance(own.kode));
  let found: ProductInfo[] = [];
  if (term) {
    const res = await db
      .from("products")
      .select(PRODUCT_COLUMNS)
      .or(`kode.ilike.%${term}%,bahan.ilike.%${term}%`)
      .neq("kode", own.kode)
      .order("kode", { ascending: false })
      .limit(FOUND_LIMIT);
    if (res.error) throw new Error(res.error.message);
    found = ((res.data ?? []) as ProductRow[])
      .map(productInfo)
      .filter((p) => !near.some((n) => n.kode === p.kode));
  }
  const all = [
    ...near.map((p) => ({ ...p, twin: true })),
    ...found.map((p) => ({ ...p, twin: false })),
  ];
  if (all.length === 0) return { source, products: [] };
  const withPhotos = await db
    .from("ai_generation_sets")
    .select("product_kode, ai_generations!inner(id)")
    .eq("ai_generations.image_role", "utama")
    .eq("ai_generations.status", "completed")
    .in(
      "product_kode",
      all.map((p) => p.kode),
    );
  if (withPhotos.error) throw new Error(withPhotos.error.message);
  const have = new Set((withPhotos.data ?? []).map((r) => r.product_kode));
  return { source, products: all.map((p) => ({ ...p, hasPhotos: have.has(p.kode) })) };
}
