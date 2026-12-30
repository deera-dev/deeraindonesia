import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { type CostLogClient, logAiCost, usdToRp } from "../_shared/ai-cost.ts";
import { checkFalQueue, firstImageUrl, submitFalQueue } from "../_shared/fal-queue.ts";
import { type BackgroundPreset, composeBackground } from "./background.ts";
import {
  getBrandPinUrl,
  parseSetBrandPinRequest,
  resetBrandPinCache,
  uploadBrandPin,
} from "./brand-pin.ts";
import { setUsesPin } from "./brand-pin-clauses.ts";
import { acceptsHandOff, keepGoing, parseContinueRequest } from "./keep-going.ts";
import {
  applyCorrection,
  type BackgroundOverride,
  buildPassInput,
  buildSampelNomor,
  type Correction,
  EXPIRED_WAIT,
  type GenState,
  IDENTITY_REFERENCE_COUNT,
  isOverdue,
  isPassRole,
  type PassContext,
  type PassGeneration,
  parseAddSeriRequest,
  parseGenerateSetRequest,
  parseGenerationId,
  parseRegenerateRequest,
  parseSetId,
  planGenerations,
  planPoll,
  planSeriGenerations,
  refineGarment,
  refineTarget,
  regenerateSeed,
  seedFromSetId,
  sortForDisplay,
  summarizeSet,
  withChosenBackground,
} from "./plan.ts";
import {
  listPrevious,
  markPrevious,
  nextFileName,
  type PhotoRow,
  PREVIOUS_COLUMN,
  planRestore,
  restoreUpdate,
} from "./previous-photo.ts";
import {
  buildNanoBananaRequest,
  buildRefineRequest,
  NANO_BANANA_COST_USD,
  NANO_BANANA_ENDPOINT,
  type ProductImagesShape,
} from "./prompt.ts";
import { type CloudinaryConfig, storeGeneratedImage } from "./storage.ts";

const GEN_COLUMNS =
  "id, image_role, status, fal_request_id, cost, created_at, pose_id, variant_warna, variant_product_images, output_image_url, output_thumb_url, error_message";
const COST_PER_IMAGE = usdToRp(NANO_BANANA_COST_USD);

type GenRow = GenState &
  PassGeneration & {
    output_image_url: string | null;
    output_thumb_url: string | null;
    error_message: string | null;
  };

interface SetRow {
  id: string;
  model_id: string;
  pose_id: string;
  product_images: ProductImagesShape;
  product_warna: string | null;
  background_description: string | null;
  background_preset_id: string | null;
  accessory_preset_ids: string[] | null;
  status: string;
  total_cost: number | null;
}

declare const EdgeRuntime: { waitUntil(task: Promise<unknown>): void } | undefined;

const workerStartedAt = Date.now();
const workerAge = () => Date.now() - workerStartedAt;

function authorizationOf(req: Request): string {
  return req.headers.get("Authorization") ?? "";
}

function clientWith(authorization: string): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
  });
}

function getClient(req: Request): SupabaseClient {
  return clientWith(authorizationOf(req));
}

function serviceAuthorization(): string | null {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return key ? `Bearer ${key}` : null;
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

async function requireUser(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sesi login sudah habis. Silakan login ulang.");
}

function toPreset(row: Record<string, unknown>): BackgroundPreset {
  const list = (value: unknown) => (Array.isArray(value) ? (value as string[]) : []);
  return {
    id: row.id as string,
    name: row.name as string,
    prompt_fragment: row.prompt_fragment as string,
    mood_tags: list(row.mood_tags),
    warna_affinity: list(row.warna_affinity),
    cocok_untuk_kategori: list(row.cocok_untuk_kategori),
    last_used_at: (row.last_used_at as string | null) ?? null,
    use_count: (row.use_count as number | null) ?? 0,
    reference_image_url: (row.reference_image_url as string | null) ?? null,
  };
}

async function loadIdentityPool(supabase: SupabaseClient, modelId: string): Promise<string[]> {
  const { data } = await supabase
    .from("ai_poses")
    .select("reference_image_url")
    .eq("model_id", modelId)
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(IDENTITY_REFERENCE_COUNT + 2);
  return (data ?? []).map((p) => p.reference_image_url as string).filter(Boolean);
}

async function loadAccessoryFragments(supabase: SupabaseClient, ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const { data, error } = await supabase
    .from("ai_accessory_presets")
    .select("prompt_fragment")
    .in("id", ids);
  if (error) throw new Error(error.message);
  return (data ?? []).map((a) => a.prompt_fragment as string).filter(Boolean);
}

async function loadPoseUrls(supabase: SupabaseClient, ids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map();
  const { data, error } = await supabase
    .from("ai_poses")
    .select("id, reference_image_url")
    .in("id", unique);
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map((p) => [p.id as string, p.reference_image_url as string]));
}

async function submitPass(
  supabase: SupabaseClient,
  setId: string,
  gen: PassGeneration & { id: string },
  ctx: PassContext,
  correction?: Correction,
): Promise<void> {
  try {
    const base = buildPassInput(gen, ctx);
    const request = correction
      ? buildNanoBananaRequest(applyCorrection(base, correction), regenerateSeed())
      : buildNanoBananaRequest(base, seedFromSetId(setId));
    const requestId = await submitFalQueue(NANO_BANANA_ENDPOINT, request, Deno.env.get("FAL_KEY"));
    await supabase.from("ai_generations").update({ fal_request_id: requestId }).eq("id", gen.id);
  } catch (err) {
    await supabase
      .from("ai_generations")
      .update({ status: "failed", error_message: (err as Error).message })
      .eq("id", gen.id);
  }
}

async function submitRefine(
  supabase: SupabaseClient,
  genId: string,
  request: ReturnType<typeof buildRefineRequest>,
): Promise<void> {
  try {
    const requestId = await submitFalQueue(NANO_BANANA_ENDPOINT, request, Deno.env.get("FAL_KEY"));
    await supabase.from("ai_generations").update({ fal_request_id: requestId }).eq("id", genId);
  } catch (err) {
    await supabase
      .from("ai_generations")
      .update({ status: "failed", error_message: (err as Error).message })
      .eq("id", genId);
  }
}

async function requireBackPose(supabase: SupabaseClient, modelId: string) {
  const { data } = await supabase
    .from("ai_poses")
    .select("id, reference_image_url")
    .eq("model_id", modelId)
    .eq("is_back_view", true)
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1);
  const backPose = data?.[0];
  if (!backPose) {
    throw new Error(
      'Model ini belum punya pose "Pose Belakang". Tandai satu pose sebagai Pose Belakang di halaman Pose dulu, karena dipakai untuk foto tampak belakang.',
    );
  }
  return backPose;
}

async function generateSet(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const request = parseGenerateSetRequest(raw);

  const { data: mainPose } = await supabase
    .from("ai_poses")
    .select("id, reference_image_url")
    .eq("id", request.poseId)
    .eq("model_id", request.modelId)
    .maybeSingle();
  if (!mainPose) throw new Error("Pose utama tidak ditemukan untuk model ini.");

  const backPose = await requireBackPose(supabase, request.modelId);

  const [identityPool, accessoryPromptFragments, presetsResult, brandPinUrl] = await Promise.all([
    loadIdentityPool(supabase, request.modelId),
    loadAccessoryFragments(supabase, request.accessoryPresetIds),
    supabase.from("ai_background_presets").select("*").eq("is_active", true),
    request.usePin ? getBrandPinUrl(cloudinaryConfig()) : Promise.resolve(null),
  ]);
  const presets = (presetsResult.data ?? []).map(toPreset);
  const background = composeBackground({
    mode: request.backgroundMode,
    productWarna: request.productWarna,
    presets,
    forcedPresetId: request.backgroundPresetId,
  });
  if (background.presetId) {
    await supabase
      .from("ai_background_presets")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", background.presetId);
  }

  const { data: set, error: setError } = await supabase
    .from("ai_generation_sets")
    .insert({
      product_kode: request.productKode ?? null,
      sampel_nomor: request.productKode ? null : buildSampelNomor(),
      model_id: request.modelId,
      pose_id: request.poseId,
      background_mode: request.backgroundMode,
      background_preset_id: background.presetId ?? null,
      background_description: background.description,
      accessory_preset_ids: request.accessoryPresetIds,
      product_images: { ...request.productImages, usePin: request.usePin },
      product_warna: request.productWarna ?? null,
      status: "processing",
    })
    .select("id")
    .single();
  if (setError || !set)
    throw new Error(`Gagal membuat set foto: ${setError?.message ?? "tidak ada data"}`);

  const planned = planGenerations(request, backPose.id as string).map((g) => ({
    ...g,
    generation_set_id: set.id,
  }));
  const { data: gens, error: gensError } = await supabase
    .from("ai_generations")
    .insert(planned)
    .select("id, image_role, pose_id, variant_warna, variant_product_images");
  if (gensError || !gens) {
    await supabase.from("ai_generation_sets").update({ status: "failed" }).eq("id", set.id);
    throw new Error(`Gagal menyiapkan daftar foto: ${gensError?.message ?? "tidak ada data"}`);
  }

  const utama = gens.find((g) => g.image_role === "utama");
  if (utama) {
    await submitPass(supabase, set.id as string, utama as PassGeneration & { id: string }, {
      productImages: request.productImages,
      productWarna: request.productWarna,
      backgroundDescription: background.description,
      backgroundReferenceImageUrl: background.referenceImageUrl,
      accessoryPromptFragments,
      utamaPoseUrl: mainPose.reference_image_url as string,
      posesById: new Map([[backPose.id as string, backPose.reference_image_url as string]]),
      identityPool,
      brandPinUrl: brandPinUrl ?? undefined,
    });
  }

  return { generationSetId: set.id as string };
}

async function addSeri(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const request = parseAddSeriRequest(raw);
  const { data: set, error } = await supabase
    .from("ai_generation_sets")
    .select("id, model_id, product_images, status")
    .eq("id", request.setId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!set) throw new Error("Set foto tidak ditemukan.");
  if (set.status === "queued" || set.status === "processing") {
    throw new Error("Set ini masih diproses. Tunggu sampai selesai, lalu tambah warna seri.");
  }
  const images = (set.product_images ?? {}) as ProductImagesShape;
  if (!images.front) {
    throw new Error(
      "Set ini tidak punya foto produk tersimpan, jadi warna seri tidak bisa ditambah.",
    );
  }
  await saveUsePin(supabase, request.setId, images, request.usePin);
  const backPose = await requireBackPose(supabase, set.model_id as string);

  const planned = planSeriGenerations(request.seriEntries, backPose.id as string).map((g) => ({
    ...g,
    generation_set_id: request.setId,
  }));
  const { error: insertError } = await supabase.from("ai_generations").insert(planned);
  if (insertError) throw new Error(`Gagal menyiapkan warna seri: ${insertError.message}`);
  await supabase
    .from("ai_generation_sets")
    .update({ status: "processing" })
    .eq("id", request.setId);
  return { generationSetId: request.setId };
}

async function loadGens(supabase: SupabaseClient, setId: string): Promise<GenRow[]> {
  const { data, error } = await supabase
    .from("ai_generations")
    .select(GEN_COLUMNS)
    .eq("generation_set_id", setId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as GenRow[];
}

/** Tied to the fal request, so a late answer can't end a photo that is being made again. */
async function failPhoto(
  supabase: SupabaseClient,
  genId: string,
  requestId: string,
  message: string,
): Promise<void> {
  await supabase
    .from("ai_generations")
    .update({ status: "failed", error_message: message })
    .eq("id", genId)
    .eq("status", "processing")
    .eq("fal_request_id", requestId);
}

async function settleCheck(supabase: SupabaseClient, setId: string, gen: GenRow): Promise<void> {
  const requestId = gen.fal_request_id!;
  const state = await checkFalQueue(NANO_BANANA_ENDPOINT, requestId, Deno.env.get("FAL_KEY"));
  if (state.state === "pending") {
    if (state.unreachable || !isOverdue(gen)) return;
    await failPhoto(supabase, gen.id, requestId, EXPIRED_WAIT);
    return;
  }

  const falUrl = state.state === "completed" ? firstImageUrl(state.data) : null;
  if (!falUrl) {
    const message =
      state.state === "failed" ? state.error : "fal.ai selesai tapi tidak mengirim gambar.";
    await failPhoto(supabase, gen.id, requestId, message);
    return;
  }

  const before = gen.output_image_url;
  const { data: claimed } = await supabase
    .from("ai_generations")
    .update({
      status: "completed",
      output_image_url: falUrl,
      ...(before ? { [PREVIOUS_COLUMN]: markPrevious(before) } : {}),
      // The old thumbnail would keep showing the previous version of a photo that was made again.
      output_thumb_url: null,
      has_stage2: true,
      cost: (gen.cost ?? 0) + COST_PER_IMAGE,
      generation_time_ms: Date.now() - new Date(gen.created_at).getTime(),
    })
    .eq("id", gen.id)
    .eq("status", "processing")
    .eq("fal_request_id", requestId)
    .select("id");
  if (!claimed?.length) return;

  await logAiCost(getAdminClient(), {
    feature: "image_gen_nano_banana",
    model: NANO_BANANA_ENDPOINT,
    costUsd: NANO_BANANA_COST_USD,
    refType: "generation",
    refId: gen.id,
    note: gen.image_role,
  });

  const fileName = nextFileName(gen.id, before);
  const stored = await storeGeneratedImage(falUrl, setId, fileName, cloudinaryConfig());
  if (stored.imageUrl === falUrl) return;
  const { data: updated } = await supabase
    .from("ai_generations")
    .update({ output_image_url: stored.imageUrl, output_thumb_url: stored.thumbUrl })
    .eq("id", gen.id)
    .eq("output_image_url", falUrl)
    .select("id");
  if (updated?.length) return;
  // Someone brought the earlier picture back in the meantime, so this one is now the other one.
  await supabase
    .from("ai_generations")
    .update({ [PREVIOUS_COLUMN]: markPrevious(stored.imageUrl) })
    .eq("id", gen.id)
    .eq(PREVIOUS_COLUMN, markPrevious(falUrl));
}

const SET_COLUMNS =
  "id, model_id, pose_id, product_images, product_warna, background_description, background_preset_id, accessory_preset_ids, status, total_cost";

async function loadPassContext(
  supabase: SupabaseClient,
  set: SetRow,
  gens: GenRow[],
  poseIds: string[],
): Promise<PassContext | null> {
  const utama = gens.find((g) => g.image_role === "utama");
  const [poseUrls, identityPool, accessoryPromptFragments, presetResult, brandPinUrl] =
    await Promise.all([
      loadPoseUrls(supabase, [set.pose_id, ...poseIds]),
      loadIdentityPool(supabase, set.model_id),
      loadAccessoryFragments(supabase, set.accessory_preset_ids ?? []),
      set.background_preset_id
        ? supabase
            .from("ai_background_presets")
            .select("reference_image_url")
            .eq("id", set.background_preset_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      setUsesPin(set.product_images) ? getBrandPinUrl(cloudinaryConfig()) : Promise.resolve(null),
    ]);
  const utamaPoseUrl = poseUrls.get(set.pose_id);
  if (!utamaPoseUrl) return null;
  return {
    productImages: set.product_images,
    productWarna: set.product_warna ?? undefined,
    backgroundDescription: set.background_description ?? "",
    backgroundReferenceImageUrl:
      (presetResult.data?.reference_image_url as string | null) ?? undefined,
    accessoryPromptFragments,
    utamaPoseUrl,
    posesById: poseUrls,
    identityPool,
    utamaResultUrl:
      utama?.status === "completed" ? (utama.output_image_url ?? undefined) : undefined,
    brandPinUrl: brandPinUrl ?? undefined,
  };
}

async function withBackgroundOverride(
  supabase: SupabaseClient,
  ctx: PassContext,
  set: SetRow,
  override: BackgroundOverride,
): Promise<PassContext> {
  const { data, error } = await supabase
    .from("ai_background_presets")
    .select("*")
    .eq("is_active", true);
  if (error) throw new Error(error.message);
  const presets = (data ?? []).map(toPreset);
  if (override.mode === "preset" && !presets.some((p) => p.id === override.presetId)) {
    throw new Error("Preset background tidak ditemukan atau sudah tidak aktif.");
  }
  const background = composeBackground({
    mode: override.mode,
    productWarna: set.product_warna ?? undefined,
    presets,
    forcedPresetId: override.mode === "preset" ? override.presetId : undefined,
  });
  return withChosenBackground(ctx, background);
}

async function saveUsePin(
  supabase: SupabaseClient,
  setId: string,
  images: ProductImagesShape,
  usePin: boolean | undefined,
): Promise<ProductImagesShape> {
  if (usePin === undefined || usePin === setUsesPin(images)) return images;
  const next = { ...images, usePin };
  const { error } = await supabase
    .from("ai_generation_sets")
    .update({ product_images: next })
    .eq("id", setId);
  if (error) throw new Error(`Pilihan pin gagal disimpan: ${error.message}`);
  return next;
}

async function loadSet(supabase: SupabaseClient, setId: string): Promise<SetRow> {
  const { data, error } = await supabase
    .from("ai_generation_sets")
    .select(SET_COLUMNS)
    .eq("id", setId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Set foto tidak ditemukan.");
  return data as SetRow;
}

async function regenerate(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const request = parseRegenerateRequest(raw);
  const { data: genData, error: genError } = await supabase
    .from("ai_generations")
    .select(`${GEN_COLUMNS}, generation_set_id`)
    .eq("id", request.generationId)
    .maybeSingle();
  if (genError) throw new Error(genError.message);
  if (!genData) throw new Error("Foto tidak ditemukan.");
  const gen = genData as GenRow & { generation_set_id: string };
  if (!isPassRole(gen.image_role)) {
    throw new Error("Foto jenis ini belum bisa digenerate ulang dari sini.");
  }

  const setId = gen.generation_set_id;
  const loadedSet = await loadSet(supabase, setId);
  if (loadedSet.status === "queued" || loadedSet.status === "processing") {
    throw new Error("Set ini masih diproses. Tunggu sampai selesai, lalu generate ulang fotonya.");
  }
  const set: SetRow = {
    ...loadedSet,
    product_images: await saveUsePin(supabase, setId, loadedSet.product_images, request.usePin),
  };

  const previousResultUrl = gen.output_image_url;
  const refine = refineTarget(request, previousResultUrl);
  const gens = await loadGens(supabase, setId);
  const loaded = refine ? null : await loadPassContext(supabase, set, gens, [gen.pose_id ?? ""]);
  if (!refine && !loaded) throw new Error("Foto pose utama sudah tidak ada.");
  const ctx =
    loaded && request.background
      ? await withBackgroundOverride(supabase, loaded, set, request.background)
      : loaded && { ...loaded, currentPhotoUrl: previousResultUrl ?? undefined };

  const { data: claimed } = await supabase
    .from("ai_generations")
    .update({
      status: "processing",
      fal_request_id: null,
      error_message: null,
      created_at: new Date().toISOString(),
    })
    .eq("id", gen.id)
    .in("status", ["completed", "failed"])
    .select("id");
  if (!claimed?.length) throw new Error("Foto ini sedang diproses. Tunggu sampai selesai.");

  await supabase.from("ai_generation_sets").update({ status: "processing" }).eq("id", setId);
  if (refine) {
    const brandPinUrl = setUsesPin(set.product_images)
      ? await getBrandPinUrl(cloudinaryConfig())
      : null;
    await submitRefine(
      supabase,
      gen.id,
      buildRefineRequest(
        {
          ...refine,
          ...refineGarment(gen, set.product_images),
          referenceImageUrls: request.referenceImageUrls,
          brandPinUrl: brandPinUrl ?? undefined,
        },
        regenerateSeed(),
      ),
    );
  } else if (ctx) {
    await submitPass(supabase, setId, gen, ctx, {
      note: request.note,
      referenceImageUrls: request.referenceImageUrls,
      previousResultUrl: previousResultUrl ?? undefined,
    });
  }
  return { generationSetId: setId };
}

/**
 * One step: saves what fal finished and sends the photos that waited for the main one. Pages and
 * background runs may do this at the same time. Every photo is claimed with a conditional update
 * first, so only one of them sends it, pays for it or logs its cost.
 */
async function advanceSet(supabase: SupabaseClient, setId: string) {
  const set = await loadSet(supabase, setId);

  let gens = await loadGens(supabase, setId);
  const first = planPoll(gens);
  for (const { gen, reason } of first.expire) {
    await supabase
      .from("ai_generations")
      .update({ status: "failed", error_message: reason })
      .eq("id", gen.id)
      .in("status", ["queued", "processing"]);
  }
  await Promise.all(first.check.map((gen) => settleCheck(supabase, setId, gen as GenRow)));

  gens = await loadGens(supabase, setId);
  const toSubmit = planPoll(gens).submit as GenRow[];
  if (toSubmit.length) {
    const ctx = await loadPassContext(
      supabase,
      set,
      gens,
      toSubmit.map((g) => g.pose_id ?? ""),
    );

    for (const gen of toSubmit) {
      const { data: claimed } = await supabase
        .from("ai_generations")
        .update({ status: "processing" })
        .eq("id", gen.id)
        .eq("status", "queued")
        .select("id");
      if (!claimed?.length) continue;
      if (!ctx) {
        await supabase
          .from("ai_generations")
          .update({ status: "failed", error_message: "Foto pose utama sudah tidak ada." })
          .eq("id", gen.id);
        continue;
      }
      await submitPass(supabase, setId, gen, ctx);
    }
    gens = await loadGens(supabase, setId);
  }

  const summary = summarizeSet(gens);
  if (
    summary.status !== "processing" &&
    (set.status !== summary.status || set.total_cost !== summary.totalCost)
  ) {
    await supabase
      .from("ai_generation_sets")
      .update({ status: summary.status, total_cost: summary.totalCost })
      .eq("id", setId);
  }

  return {
    status: summary.status,
    totalCost: summary.totalCost,
    generations: sortForDisplay(gens).map((g) => ({
      id: g.id,
      image_role: g.image_role,
      status: g.status,
      variant_warna: g.variant_warna,
      output_image_url: g.output_image_url,
      output_thumb_url: g.output_thumb_url,
      error_message: g.error_message,
    })),
  };
}

async function poll(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  return advanceSet(supabase, parseSetId(raw));
}

/** A user's login can run out halfway through a set, so the server's own access goes first. */
async function backgroundAuthorization(setId: string, fallback: string): Promise<string> {
  const service = serviceAuthorization();
  if (!service || service === fallback) return fallback;
  try {
    await loadSet(clientWith(service), setId);
    return service;
  } catch {
    return fallback;
  }
}

async function handOffTo(authorization: string, setId: string, handOffs: number): Promise<boolean> {
  try {
    const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/studio-ai-image`, {
      method: "POST",
      headers: {
        Authorization: authorization,
        apikey: Deno.env.get("SUPABASE_ANON_KEY")!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action: "continue", input: { setId, handOffs } }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = res.ok ? ((await res.json()) as { data?: { accepted?: boolean } }) : null;
    return body?.data?.accepted === true;
  } catch {
    return false;
  }
}

async function runSet(setId: string, userAuthorization: string, handOffs: number): Promise<void> {
  const authorization = await backgroundAuthorization(setId, userAuthorization);
  const supabase = clientWith(authorization);
  const end = await keepGoing({
    advance: async () => (await advanceSet(supabase, setId)).status !== "processing",
    handOff: async () =>
      (await handOffTo(authorization, setId, handOffs + 1)) ||
      (authorization !== userAuthorization &&
        (await handOffTo(userAuthorization, setId, handOffs + 1))),
    workerAge,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  });
  if (end === "stopped" || end === "failing") {
    console.error(`[studio-ai-image] set ${setId} needs an open page to go on: ${end}`);
  }
}

function runInBackground(req: Request, setId: string, handOffs = 0): void {
  if (typeof EdgeRuntime === "undefined") return;
  EdgeRuntime.waitUntil(
    runSet(setId, authorizationOf(req), handOffs).catch((err) =>
      console.error("[studio-ai-image] background run failed:", (err as Error).message),
    ),
  );
}

/** Starts the work, then lets the server finish it whether or not a page is watching. */
async function startAndKeepGoing(
  start: Promise<{ generationSetId: string }>,
  req: Request,
): Promise<{ generationSetId: string }> {
  const started = await start;
  runInBackground(req, started.generationSetId);
  return started;
}

async function continueSet(supabase: SupabaseClient, req: Request, raw: unknown) {
  if (authorizationOf(req) !== serviceAuthorization()) await requireUser(supabase);
  const request = parseContinueRequest(raw);
  const setId = parseSetId(request);
  const accepted = acceptsHandOff(workerAge(), request.handOffs);
  if (accepted) runInBackground(req, setId, request.handOffs);
  return { accepted };
}

const PHOTO_COLUMNS = `id, image_role, status, output_image_url, ${PREVIOUS_COLUMN}`;

async function previousPhotos(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { data, error } = await supabase
    .from("ai_generations")
    .select(PHOTO_COLUMNS)
    .eq("generation_set_id", parseSetId(raw));
  if (error) throw new Error(error.message);
  return { photos: listPrevious((data ?? []) as unknown as PhotoRow[]) };
}

/** Swaps a photo with its earlier picture. Free: nothing is generated or uploaded. */
async function restorePhoto(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const generationId = parseGenerationId(raw);
  const { data, error } = await supabase
    .from("ai_generations")
    .select(`${PHOTO_COLUMNS}, generation_set_id`)
    .eq("id", generationId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Foto tidak ditemukan.");
  const gen = data as unknown as PhotoRow & { generation_set_id: string };
  const set = await loadSet(supabase, gen.generation_set_id);
  if (set.status === "queued" || set.status === "processing") {
    throw new Error("Set ini masih diproses. Tunggu sampai selesai, lalu balikin fotonya.");
  }
  const step = planRestore(gen);
  if (!step) throw new Error("Foto ini nggak punya versi sebelumnya.");

  const { data: updated, error: updateError } = await supabase
    .from("ai_generations")
    .update(restoreUpdate(gen, step))
    .eq("id", gen.id)
    .eq("status", gen.status)
    .eq("output_image_url", gen.output_image_url)
    .select("id");
  if (updateError) throw new Error(updateError.message);
  if (!updated?.length) throw new Error("Foto ini baru aja berubah. Muat ulang halamannya.");

  const summary = summarizeSet(await loadGens(supabase, set.id));
  if (summary.status !== "processing" && summary.status !== set.status) {
    await supabase
      .from("ai_generation_sets")
      .update({ status: summary.status })
      .eq("id", set.id)
      .eq("status", set.status);
  }
  return { generationId: gen.id, imageUrl: step.url };
}

async function brandPin(supabase: SupabaseClient) {
  await requireUser(supabase);
  resetBrandPinCache();
  return { url: await getBrandPinUrl(cloudinaryConfig()) };
}

async function setBrandPin(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { imageUrl } = parseSetBrandPinRequest(raw);
  return { url: await uploadBrandPin(imageUrl, cloudinaryConfig()) };
}

Deno.serve(
  createActionHandler(
    {
      generateSet: (input, { supabase, req }) =>
        startAndKeepGoing(generateSet(supabase, input), req),
      poll: (input, { supabase }) => poll(supabase, input),
      continue: (input, { supabase, req }) => continueSet(supabase, req, input),
      addSeri: (input, { supabase, req }) => startAndKeepGoing(addSeri(supabase, input), req),
      regenerate: (input, { supabase, req }) => startAndKeepGoing(regenerate(supabase, input), req),
      previousPhotos: (input, { supabase }) => previousPhotos(supabase, input),
      restorePhoto: (input, { supabase }) => restorePhoto(supabase, input),
      brandPin: (_input, { supabase }) => brandPin(supabase),
      setBrandPin: (input, { supabase }) => setBrandPin(supabase, input),
    },
    getClient,
  ),
);
