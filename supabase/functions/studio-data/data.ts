import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

type Input = Record<string, unknown>;

const PUBLISHED_ERROR = "Konten yang sudah diterbitkan tidak bisa diubah atau dihapus.";

const SET_COLUMNS =
  "id, product_kode, product_warna, sampel_nomor, status, total_cost, video_cost, published_at, created_at, lineup_color_refs, lineup_color_order, product_images, ai_generations(id, image_role, status, output_image_url, output_thumb_url, error_message, variant_warna, variant_product_images, video_status, video_url, created_at)";

const POST_COLUMNS =
  "id, product_kode, image_urls, content_type, theme, caption, hashtags, scheduled_at, status, published_at, error_message, created_at";

export function asInput(raw: unknown): Input {
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Input) : {};
}

export function searchTerm(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const cleaned = raw.replace(/[,()%*\\]/g, "").trim();
  return cleaned.slice(0, 100);
}

export function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  if (typeof raw !== "number" || !Number.isInteger(raw)) return fallback;
  return Math.min(max, Math.max(min, raw));
}

export function requiredText(raw: unknown, label: string): string {
  if (typeof raw !== "string" || !raw.trim()) throw new Error(`${label} wajib diisi.`);
  return raw;
}

function nullableText(raw: unknown): string | null {
  return typeof raw === "string" ? raw : null;
}

function textList(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : [];
}

function pageRange(input: Input): { from: number; to: number } {
  const size = clampInt(input.pageSize, 1, 50, 10);
  const from = clampInt(input.page, 0, 10_000, 0) * size;
  return { from, to: from + size - 1 };
}

export async function dashboard(db: SupabaseClient, raw: unknown) {
  const input = asInput(raw);
  const since = requiredText(input.since, "Tanggal awal");
  const limit = clampInt(input.limit, 1, 500, 500);
  const [sets, posts, logs, gens, models] = await Promise.all([
    db
      .from("ai_generation_sets")
      .select(
        "id, product_kode, sampel_nomor, status, total_cost, video_cost, video_status, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(limit),
    db
      .from("content_posts")
      .select("id, product_kode, status, scheduled_at, created_at")
      .order("created_at", { ascending: false })
      .limit(limit),
    db.from("ai_cost_log").select("feature, cost_usd, created_at").gte("created_at", since),
    db.from("ai_generations").select("cost, video_cost, created_at").gte("created_at", since),
    db.from("ai_models").select("id", { count: "exact", head: true }).eq("is_active", true),
  ]);
  for (const res of [sets, posts, logs, gens, models]) {
    if (res.error) throw res.error;
  }
  return {
    sets: sets.data ?? [],
    posts: posts.data ?? [],
    costLogs: logs.data ?? [],
    generations: gens.data ?? [],
    activeModels: models.count ?? 0,
  };
}

export async function generateProducts(db: SupabaseClient, raw: unknown) {
  const input = asInput(raw);
  const term = searchTerm(input.search);
  const base = db.from("products").select("kode, warna, image");
  const query = term
    ? base.or(`kode.ilike.%${term}%,bahan.ilike.%${term}%`).order("kode")
    : base.order("position", { ascending: true });
  const { data, error } = await query.limit(clampInt(input.limit, 1, 100, 30));
  if (error) throw error;
  return data ?? [];
}

export async function contentProducts(db: SupabaseClient, raw: unknown) {
  const input = asInput(raw);
  let query = db
    .from("products")
    .select("kode, image, detail, warna_images")
    .order("created_at", { ascending: false })
    .limit(clampInt(input.limit, 1, 100, 30));
  const term = searchTerm(input.search);
  if (term) query = query.or(`kode.ilike.%${term}%,bahan.ilike.%${term}%`);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function calendarProducts(db: SupabaseClient, raw: unknown) {
  const { data, error } = await db
    .from("products")
    .select("kode, image")
    .not("image", "is", null)
    .order("created_at", { ascending: false })
    .limit(clampInt(asInput(raw).limit, 1, 100, 30));
  if (error) throw error;
  return data ?? [];
}

export async function transferTargets(db: SupabaseClient, raw: unknown) {
  const input = asInput(raw);
  const term = searchTerm(input.search);
  if (!term) return [];
  const { data, error } = await db
    .from("products")
    .select("kode")
    .or(`kode.ilike.%${term}%,bahan.ilike.%${term}%`)
    .order("kode")
    .limit(clampInt(input.limit, 1, 50, 9));
  if (error) throw error;
  return data ?? [];
}

export async function productPhotos(db: SupabaseClient, raw: unknown) {
  const kode = requiredText(asInput(raw).kode, "Kode produk");
  const { data, error } = await db
    .from("products")
    .select("image, detail, seri_warna")
    .eq("kode", kode)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}

export async function ungeneratedProducts(db: SupabaseClient) {
  const [products, sets] = await Promise.all([
    db
      .from("products")
      .select("kode, bahan, image")
      .not("image", "is", null)
      .neq("image", "")
      .order("kode", { ascending: false }),
    db.from("ai_generation_sets").select("product_kode").not("product_kode", "is", null),
  ]);
  if (products.error) throw products.error;
  if (sets.error) throw sets.error;
  const withSet = new Set(
    (sets.data ?? []).map((r: { product_kode: string | null }) => r.product_kode),
  );
  return (products.data ?? []).filter((p: { kode: string }) => !withSet.has(p.kode));
}

export async function generationSets(db: SupabaseClient, raw: unknown) {
  const input = asInput(raw);
  let query = db
    .from("ai_generation_sets")
    .select(SET_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false });
  const term = searchTerm(input.search);
  if (term) query = query.or(`product_kode.ilike.%${term}%,sampel_nomor.ilike.%${term}%`);
  const { from, to } = pageRange(input);
  const { data, error, count } = await query.range(from, to);
  if (error) throw error;
  return { sets: data ?? [], total: count ?? 0 };
}

export async function generationSet(db: SupabaseClient, raw: unknown) {
  const id = requiredText(asInput(raw).id, "Id set");
  const { data, error } = await db
    .from("ai_generation_sets")
    .select(SET_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return { set: data ?? null };
}

export async function ensureProductSet(db: SupabaseClient, raw: unknown) {
  const kode = requiredText(asInput(raw).kode, "Kode produk");
  const { data: existing, error: findError } = await db
    .from("ai_generation_sets")
    .select("id")
    .eq("product_kode", kode)
    .is("model_id", null)
    .is("pose_id", null)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (findError) throw findError;
  if (existing) return { id: existing.id };
  const { data, error } = await db
    .from("ai_generation_sets")
    .insert({ product_kode: kode, product_images: { front: "" }, status: "completed" })
    .select("id")
    .single();
  if (error) throw new Error("Gagal membuka produk. Coba lagi.");
  return { id: data.id };
}

export async function freeformHistory(db: SupabaseClient, raw: unknown) {
  const { data, error } = await db
    .from("freeform_generations")
    .select("id, prompt, status, output_image_url, output_thumb_url, error_message, created_at")
    .order("created_at", { ascending: false })
    .limit(clampInt(asInput(raw).limit, 1, 100, 24));
  if (error) throw error;
  return data ?? [];
}

export async function contentPosts(db: SupabaseClient, raw: unknown) {
  const input = asInput(raw);
  let query = db
    .from("content_posts")
    .select(POST_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false });
  const term = searchTerm(input.search);
  if (term) query = query.ilike("product_kode", `%${term}%`);
  const { from, to } = pageRange(input);
  const { data, error, count } = await query.range(from, to);
  if (error) throw error;
  return { posts: data ?? [], total: count ?? 0 };
}

export function postPatch(raw: unknown): Record<string, unknown> {
  const input = asInput(raw);
  if ("caption" in input) {
    const caption = requiredText(input.caption, "Caption");
    return { caption, hashtags: textList(input.hashtags) };
  }
  if ("scheduledAt" in input) {
    const scheduledAt = nullableText(input.scheduledAt);
    return { scheduled_at: scheduledAt, status: scheduledAt ? "scheduled" : "draft" };
  }
  throw new Error("Tidak ada perubahan yang dikirim.");
}

export async function updatePost(db: SupabaseClient, raw: unknown) {
  const input = asInput(raw);
  const id = requiredText(input.id, "ID konten");
  const { data, error } = await db
    .from("content_posts")
    .update({ ...postPatch(input), updated_at: new Date().toISOString() })
    .eq("id", id)
    .neq("status", "published")
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) throw new Error(PUBLISHED_ERROR);
  return { ok: true };
}

export async function deletePost(db: SupabaseClient, raw: unknown) {
  const id = requiredText(asInput(raw).id, "ID konten");
  const { data, error } = await db
    .from("content_posts")
    .delete()
    .eq("id", id)
    .neq("status", "published")
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) throw new Error(PUBLISHED_ERROR);
  return { ok: true };
}

export function bearerToken(req: Request): string {
  return (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
}

export function newPostRow(raw: unknown, email: string | null): Record<string, unknown> {
  const input = asInput(raw);
  const caption = typeof input.caption === "string" ? input.caption.trim() : "";
  if (!caption) throw new Error("Caption tidak boleh kosong.");
  const imageUrls = textList(input.imageUrls);
  if (imageUrls.length === 0) throw new Error("Pilih minimal satu foto.");
  const scheduledAt = nullableText(input.scheduledAt);
  const extraNotes = typeof input.extraNotes === "string" ? input.extraNotes.trim() : "";
  return {
    product_kode: nullableText(input.productKode),
    image_urls: imageUrls,
    content_type: input.contentType,
    theme: input.theme,
    caption,
    hashtags: textList(input.hashtags),
    extra_notes: extraNotes || null,
    scheduled_at: scheduledAt,
    video_url: nullableText(input.videoUrl),
    status: scheduledAt ? "scheduled" : "draft",
    created_by_email: email,
  };
}

export async function createPost(db: SupabaseClient, raw: unknown, req: Request) {
  const { data: auth } = await db.auth.getUser(bearerToken(req));
  const row = newPostRow(raw, auth.user?.email ?? null);
  const { error } = await db.from("content_posts").insert(row);
  if (error) throw error;
  return { ok: true };
}
