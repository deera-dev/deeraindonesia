import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { type CloudinaryConfig, storeGeneratedImage } from "../studio-ai-image/storage.ts";
import { loadTemplateAssets, type TemplateAssets, toBase64 } from "./assets.ts";
import { buildCollage, COLLAGE_WIDTH, collageHeight, parseCollageRequest } from "./collage.ts";
import { sizedForTemplate } from "./images.ts";
import { buildPoster, POSTER_HEIGHT, POSTER_WIDTH, parsePosterRequest } from "./poster.ts";
import { renderPng } from "./render.ts";

let assetsCache: Promise<TemplateAssets> | null = null;

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

function cloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = Deno.env.get("CLOUDINARY_CLOUD_NAME");
  const apiKey = Deno.env.get("CLOUDINARY_API_KEY");
  const apiSecret = Deno.env.get("CLOUDINARY_API_SECRET");
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

function templateAssets(): Promise<TemplateAssets> {
  if (!assetsCache) {
    assetsCache = loadTemplateAssets((file) =>
      Deno.readFile(new URL(`./assets/${file}`, import.meta.url)),
    ).catch((err) => {
      assetsCache = null;
      throw err;
    });
  }
  return assetsCache;
}

async function requireUser(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sesi login sudah habis. Silakan login ulang.");
}

async function collage(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const request = parseCollageRequest(raw);

  const { data: set, error: setError } = await supabase
    .from("ai_generation_sets")
    .select("id")
    .eq("id", request.setId)
    .maybeSingle();
  if (setError) throw new Error(setError.message);
  if (!set) throw new Error("Set foto tidak ditemukan.");

  const { data: gens, error: gensError } = await supabase
    .from("ai_generations")
    .select("id, status, output_image_url")
    .eq("generation_set_id", request.setId)
    .in("id", [request.leftGenerationId, request.rightGenerationId]);
  if (gensError) throw new Error(gensError.message);
  const urlOf = (id: string) => {
    const gen = (gens ?? []).find((g) => g.id === id);
    if (!gen || gen.status !== "completed" || !gen.output_image_url) {
      throw new Error("Foto yang dipilih belum selesai dibuat. Pilih foto lain.");
    }
    return gen.output_image_url as string;
  };
  const input = {
    leftUrl: sizedForTemplate(urlOf(request.leftGenerationId), 800),
    rightUrl: sizedForTemplate(urlOf(request.rightGenerationId), 800),
    kode: request.kode,
    size: request.size,
    showInfo: request.showInfo,
  };

  const assets = await templateAssets();
  let png: Uint8Array;
  try {
    png = await renderPng(
      buildCollage(input, assets.topBadgeDataUri),
      COLLAGE_WIDTH,
      collageHeight(input),
      assets.fonts,
    );
  } catch {
    throw new Error(
      "Kolase gagal dibuat. Cek foto yang dipilih masih bisa dibuka, lalu coba lagi.",
    );
  }

  const generationId = crypto.randomUUID();
  const dataUri = `data:image/png;base64,${toBase64(png)}`;
  const stored = await storeGeneratedImage(
    dataUri,
    request.setId,
    generationId,
    cloudinaryConfig(),
  );
  if (stored.imageUrl === dataUri) throw new Error("Kolase gagal disimpan. Coba lagi.");

  const { error: insertError } = await supabase.from("ai_generations").insert({
    id: generationId,
    generation_set_id: request.setId,
    image_role: "kolase_pilihan",
    status: "completed",
    output_image_url: stored.imageUrl,
    output_thumb_url: stored.thumbUrl,
    has_stage2: true,
    cost: 0,
    generation_time_ms: 0,
  });
  if (insertError) throw new Error(`Kolase gagal disimpan: ${insertError.message}`);

  return { generationId, imageUrl: stored.imageUrl };
}

async function poster(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const request = parsePosterRequest(raw);
  const assets = await templateAssets();
  let png: Uint8Array;
  try {
    png = await renderPng(
      buildPoster(
        { ...request, photoUrl: sizedForTemplate(request.photoUrl, POSTER_WIDTH) },
        assets.logoDataUri,
      ),
      POSTER_WIDTH,
      POSTER_HEIGHT,
      assets.fonts,
    );
  } catch {
    throw new Error(
      "Poster gagal dibuat. Cek foto yang dipilih masih bisa dibuka, lalu coba lagi.",
    );
  }
  const dataUri = `data:image/png;base64,${toBase64(png)}`;
  const stored = await storeGeneratedImage(
    dataUri,
    "posters",
    crypto.randomUUID(),
    cloudinaryConfig(),
  );
  if (stored.imageUrl === dataUri) throw new Error("Poster gagal disimpan. Coba lagi.");
  return { url: stored.imageUrl };
}

Deno.serve(
  createActionHandler(
    {
      collage: (input, { supabase }) => collage(supabase, input),
      poster: (input, { supabase }) => poster(supabase, input),
    },
    getClient,
  ),
);
