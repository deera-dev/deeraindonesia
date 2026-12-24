import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { type CostLogClient, logAiCost, usdToRp } from "../_shared/ai-cost.ts";
import { checkFalQueue, firstImageUrl, submitFalQueue } from "../_shared/fal-queue.ts";
import { type CloudinaryConfig, storeGeneratedImage } from "../studio-ai-image/storage.ts";
import { fetchAsset, loadTemplateAssets, type TemplateAssets, toBase64 } from "./assets.ts";
import {
  buildCollage,
  COLLAGE_WIDTH,
  type CollageSide,
  collageGenerationIds,
  collageHeight,
  parseCollageRequest,
} from "./collage.ts";
import { sizedForTemplate } from "./images.ts";
import {
  buildLineupCaption,
  buildLineupInput,
  finishedLineup,
  LINEUP_COST_USD,
  LINEUP_ENDPOINT,
  LINEUP_WIDTH,
  type LineupRow,
  lineupHeight,
  orderedLabels,
  parseLineupFinishRequest,
  parseLineupStartRequest,
} from "./lineup.ts";
import { buildPoster, POSTER_HEIGHT, POSTER_WIDTH, parsePosterRequest } from "./poster.ts";
import { renderPng } from "./render.ts";

let assetsCache: Promise<TemplateAssets> | null = null;

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

function getAdminClient(): CostLogClient {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  ) as unknown as CostLogClient;
}

function cloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = Deno.env.get("CLOUDINARY_CLOUD_NAME");
  const apiKey = Deno.env.get("CLOUDINARY_API_KEY");
  const apiSecret = Deno.env.get("CLOUDINARY_API_SECRET");
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

function templateAssets(): Promise<TemplateAssets> {
  if (!assetsCache) {
    assetsCache = loadTemplateAssets(fetchAsset()).catch((err) => {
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

  const ids = collageGenerationIds(request);
  let gens: { id: string; status: string; output_image_url: string | null }[] = [];
  if (ids.length > 0) {
    const { data, error: gensError } = await supabase
      .from("ai_generations")
      .select("id, status, output_image_url")
      .eq("generation_set_id", request.setId)
      .in("id", ids);
    if (gensError) throw new Error(gensError.message);
    gens = data ?? [];
  }
  const urlOf = (side: CollageSide) => {
    if ("imageUrl" in side) return side.imageUrl;
    const gen = gens.find((g) => g.id === side.generationId);
    if (!gen || gen.status !== "completed" || !gen.output_image_url) {
      throw new Error("Foto yang dipilih belum selesai dibuat. Pilih foto lain.");
    }
    return gen.output_image_url;
  };
  const input = {
    leftUrl: sizedForTemplate(urlOf(request.left), 800),
    rightUrl: sizedForTemplate(urlOf(request.right), 800),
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

async function lineupStart(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const request = parseLineupStartRequest(raw);
  const { data: updated, error } = await supabase
    .from("ai_generation_sets")
    .update({
      lineup_color_refs: request.colors,
      lineup_color_order: request.colors.map((c) => c.warna),
    })
    .eq("id", request.setId)
    .select("id");
  if (error) throw new Error(`Warna lineup gagal disimpan: ${error.message}`);
  if (!updated?.length) throw new Error("Set foto tidak ditemukan.");

  const requestId = await submitFalQueue(
    LINEUP_ENDPOINT,
    buildLineupInput(request, Math.floor(Math.random() * 1_000_000_000)),
    Deno.env.get("FAL_KEY"),
  );
  return { requestId };
}

async function lineupFinish(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const request = parseLineupFinishRequest(raw);
  const { data: set, error: setError } = await supabase
    .from("ai_generation_sets")
    .select("id, product_kode, sampel_nomor, lineup_color_refs, lineup_color_order")
    .eq("id", request.setId)
    .maybeSingle();
  if (setError) throw new Error(setError.message);
  if (!set) throw new Error("Set foto tidak ditemukan.");

  const { data: existingRow } = await supabase
    .from("ai_generations")
    .select("id, status, output_image_url, variant_product_images")
    .eq("generation_set_id", request.setId)
    .eq("image_role", "kolase_warna")
    .limit(1)
    .maybeSingle();
  const existing = (existingRow as LineupRow | null) ?? null;
  const done = finishedLineup(existing, request.requestId);
  if (done) return { status: "completed", generationId: done.id, imageUrl: done.output_image_url };

  const state = await checkFalQueue(LINEUP_ENDPOINT, request.requestId, Deno.env.get("FAL_KEY"));
  if (state.state === "pending") return { status: "processing" };
  const falUrl = state.state === "completed" ? firstImageUrl(state.data) : null;
  if (!falUrl) {
    return {
      status: "failed",
      error: state.state === "failed" ? state.error : "fal.ai selesai tapi tidak mengirim gambar.",
    };
  }

  await logAiCost(getAdminClient(), {
    feature: "image_gen_color_lineup",
    model: LINEUP_ENDPOINT,
    costUsd: LINEUP_COST_USD,
    refType: "generation_set",
    refId: request.setId,
  });

  const generationId = existing?.id ?? crypto.randomUUID();
  const hero = await storeGeneratedImage(
    falUrl,
    request.setId,
    `${generationId}-hero`,
    cloudinaryConfig(),
  );
  const assets = await templateAssets();
  let png: Uint8Array;
  try {
    png = await renderPng(
      buildLineupCaption({
        heroUrl: sizedForTemplate(hero.imageUrl, LINEUP_WIDTH),
        productKode: (set.product_kode ?? set.sampel_nomor ?? "") as string,
        labels: orderedLabels(set.lineup_color_refs, set.lineup_color_order),
        style: request.style,
      }),
      LINEUP_WIDTH,
      lineupHeight(request.style),
      assets.fonts,
    );
  } catch {
    throw new Error("Lineup warna gagal disusun. Coba lagi.");
  }
  const dataUri = `data:image/png;base64,${toBase64(png)}`;
  const stored = await storeGeneratedImage(
    dataUri,
    request.setId,
    generationId,
    cloudinaryConfig(),
  );
  if (stored.imageUrl === dataUri) throw new Error("Lineup warna gagal disimpan. Coba lagi.");

  const row = {
    output_image_url: stored.imageUrl,
    output_thumb_url: stored.thumbUrl,
    status: "completed",
    error_message: null,
    cost: usdToRp(LINEUP_COST_USD),
    has_stage2: true,
    variant_product_images: { requestId: request.requestId, style: request.style },
  };
  const { error: saveError } = existing
    ? await supabase.from("ai_generations").update(row).eq("id", existing.id)
    : await supabase.from("ai_generations").insert({
        id: generationId,
        generation_set_id: request.setId,
        image_role: "kolase_warna",
        ...row,
      });
  if (saveError) throw new Error(`Lineup warna gagal disimpan: ${saveError.message}`);

  return { status: "completed", generationId, imageUrl: stored.imageUrl };
}

Deno.serve(
  createActionHandler(
    {
      collage: (input, { supabase }) => collage(supabase, input),
      poster: (input, { supabase }) => poster(supabase, input),
      lineupStart: (input, { supabase }) => lineupStart(supabase, input),
      lineupFinish: (input, { supabase }) => lineupFinish(supabase, input),
    },
    getClient,
  ),
);
