import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { type CloudinaryConfig, storeGeneratedImage } from "../studio-ai-image/storage.ts";
import type { SetRow } from "./groups.ts";
import { parseCopyRequest, planCopy, type SetExtras } from "./plan.ts";
import { loadProduct, SET_COLUMNS } from "./sources.ts";

const COPY_COLUMNS = `${SET_COLUMNS}, model_id, pose_id, background_mode, background_preset_id, background_description, accessory_preset_ids, product_images`;

/**
 * Gives another code its own files. Regenerating a photo overwrites its file, so two sets
 * may never share one.
 */
export async function copy(
  db: SupabaseClient,
  raw: unknown,
  config: CloudinaryConfig | null,
  store: typeof storeGeneratedImage = storeGeneratedImage,
) {
  const request = parseCopyRequest(raw);
  const { data, error } = await db
    .from("ai_generation_sets")
    .select(COPY_COLUMNS)
    .eq("id", request.sourceId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const source = data as unknown as (SetRow & SetExtras) | null;
  if (!source?.product_kode) throw new Error("Hasil foto asalnya nggak ketemu.");
  if (source.product_kode === request.kode) throw new Error("Kodenya sama. Pilih kode lain.");
  if (source.status === "queued" || source.status === "processing") {
    throw new Error(`Foto ${source.product_kode} masih diproses. Tunggu selesai dulu.`);
  }
  const [own, target] = await Promise.all([
    loadProduct(db, source.product_kode),
    loadProduct(db, request.kode),
  ]);
  const plan = planCopy(source, own.warna, target, request.picks);

  const setId = crypto.randomUUID();
  const now = Date.now();
  const rows = await Promise.all(
    plan.photos.map(async (photo, i) => {
      const id = crypto.randomUUID();
      const url = photo.source.output_image_url as string;
      const stored = await store(url, setId, id, config);
      if (stored.imageUrl === url) throw new Error("Fotonya gagal disalin. Coba lagi.");
      return {
        id,
        generation_set_id: setId,
        image_role: photo.image_role,
        pose_id: photo.source.pose_id,
        variant_warna: photo.variant_warna,
        variant_product_images: photo.variant_product_images,
        output_image_url: stored.imageUrl,
        output_thumb_url: stored.thumbUrl,
        has_stage2: true,
        status: "completed",
        cost: 0,
        generation_time_ms: 0,
        created_at: new Date(now + i).toISOString(),
      };
    }),
  );

  const { error: setError } = await db
    .from("ai_generation_sets")
    .insert({ id: setId, ...plan.set });
  if (setError) throw new Error("Fotonya gagal disimpan. Coba lagi.");
  const { error: rowsError } = await db.from("ai_generations").insert(rows);
  if (rowsError) {
    await db.from("ai_generation_sets").delete().eq("id", setId);
    throw new Error("Fotonya gagal disimpan. Coba lagi.");
  }
  return { setId, photos: rows.length };
}
